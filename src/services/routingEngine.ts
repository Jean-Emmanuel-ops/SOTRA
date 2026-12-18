import { BUS_LINES, BUS_STOPS } from '../data/sotraData';
import type { BusLine, BusStop, RouteCategory, RouteOption, RouteSegment } from '../types/sotra';

const STOP_BY_ID = new Map(BUS_STOPS.map((s) => [s.id, s]));

export function getStopById(id: string): BusStop | undefined {
  return STOP_BY_ID.get(id);
}

export function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const lat1 = (a[0] * Math.PI) / 180;
  const lat2 = (b[0] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

interface SlicedLeg {
  stopIds: string[];
  directionLabel: string;
}

function getAllLineStopIds(line: BusLine): string[] {
  if (!line.returnStopIds || line.returnStopIds.length === 0) return line.stopIds;
  return Array.from(new Set([...line.stopIds, ...line.returnStopIds]));
}

function formatDirection(stopIds: string[], kind: 'Aller' | 'Retour'): string {
  const start = getStopById(stopIds[0])?.name;
  const end = getStopById(stopIds[stopIds.length - 1])?.name;
  if (start && end) return `${kind} : ${start} → ${end}`;
  return kind;
}

function sliceLineStops(line: BusLine, fromId: string, toId: string): SlicedLeg | null {
  // Check Aller sequence (forward)
  const i1 = line.stopIds.indexOf(fromId);
  const i2 = line.stopIds.indexOf(toId);
  if (i1 !== -1 && i2 !== -1 && i1 < i2) {
    return {
      stopIds: line.stopIds.slice(i1, i2 + 1),
      directionLabel: formatDirection(line.stopIds, 'Aller'),
    };
  }

  // If line has an explicit asymmetric Retour sequence, check it strictly forward
  if (line.returnStopIds && line.returnStopIds.length >= 2) {
    const r1 = line.returnStopIds.indexOf(fromId);
    const r2 = line.returnStopIds.indexOf(toId);
    if (r1 !== -1 && r2 !== -1 && r1 < r2) {
      return {
        stopIds: line.returnStopIds.slice(r1, r2 + 1),
        directionLabel: formatDirection(line.returnStopIds, 'Retour'),
      };
    }
    return null;
  }

  // Symmetric line: Retour is the exact reverse of Aller
  if (i1 !== -1 && i2 !== -1 && i1 > i2) {
    const rev = [...line.stopIds].reverse();
    return {
      stopIds: line.stopIds.slice(i2, i1 + 1).reverse(),
      directionLabel: formatDirection(rev, 'Retour'),
    };
  }

  return null;
}

function estimateSegmentMinutes(line: BusLine, stopIds: string[]): number {
  let km = 0;
  for (let i = 0; i < stopIds.length - 1; i++) {
    const s1 = getStopById(stopIds[i]);
    const s2 = getStopById(stopIds[i + 1]);
    if (s1 && s2) km += haversineKm(s1.coords, s2.coords);
  }
  const speedKmh =
    line.mode === 'express'
      ? 28
      : line.mode === 'lagunaire'
      ? 25
      : line.mode === 'navette'
      ? 22
      : 17.5;
  const dwellMin = (stopIds.length - 1) * 1.4;
  return Math.max(5, Math.round((km / speedKmh) * 60 + dwellMin));
}

function buildOption(
  id: string,
  category: RouteCategory,
  label: string,
  segments: RouteSegment[],
  summary: string
): RouteOption {
  const allStopIds: string[] = [];
  segments.forEach((seg, idx) => {
    seg.stopIds.forEach((sid, sIdx) => {
      if (idx > 0 && sIdx === 0) return;
      allStopIds.push(sid);
    });
  });

  const transfersCount = Math.max(0, segments.length - 1);
  const transferPenalty = transfersCount * 7;
  const totalDurationMin =
    segments.reduce((acc, s) => acc + s.durationMin, 0) + transferPenalty;
  const totalFareFcfa = segments.reduce((acc, s) => acc + s.fareFcfa, 0);

  const advisories = segments
    .map((s) => s.line.advisory)
    .filter((a): a is string => Boolean(a));

  return {
    id,
    category,
    label,
    segments,
    allStopIds,
    totalDurationMin,
    totalFareFcfa,
    fareStatus: 'unverified',
    transfersCount,
    difficultyNote: advisories[0],
    summary,
  };
}

export function computeRoutes(originId: string, destinationId: string): RouteOption[] {
  if (!originId || !destinationId || originId === destinationId) return [];

  const candidates: Array<{ segments: RouteSegment[]; scoreDuration: number; scoreFare: number; transfers: number }> = [];

  // 1. Direct routes
  for (const line of BUS_LINES) {
    const sliced = sliceLineStops(line, originId, destinationId);
    if (sliced) {
      const seg: RouteSegment = {
        line,
        fromStopId: originId,
        toStopId: destinationId,
        stopIds: sliced.stopIds,
        directionLabel: sliced.directionLabel,
        durationMin: estimateSegmentMinutes(line, sliced.stopIds),
        fareFcfa: line.indicativeFareFcfa,
      };
      candidates.push({
        segments: [seg],
        scoreDuration: seg.durationMin,
        scoreFare: seg.fareFcfa,
        transfers: 0,
      });
    }
  }

  // 2. Single-transfer routes
  for (const l1 of BUS_LINES) {
    const l1All = getAllLineStopIds(l1);
    if (!l1All.includes(originId)) continue;
    for (const l2 of BUS_LINES) {
      if (l1.code === l2.code) continue;
      const l2All = getAllLineStopIds(l2);
      if (!l2All.includes(destinationId)) continue;
      const shared = l1All.filter(
        (sid) => sid !== originId && sid !== destinationId && l2All.includes(sid)
      );
      for (const hubId of shared) {
        const s1 = sliceLineStops(l1, originId, hubId);
        const s2 = sliceLineStops(l2, hubId, destinationId);
        if (!s1 || !s2) continue;
        const seg1: RouteSegment = {
          line: l1,
          fromStopId: originId,
          toStopId: hubId,
          stopIds: s1.stopIds,
          directionLabel: s1.directionLabel,
          durationMin: estimateSegmentMinutes(l1, s1.stopIds),
          fareFcfa: l1.indicativeFareFcfa,
        };
        const seg2: RouteSegment = {
          line: l2,
          fromStopId: hubId,
          toStopId: destinationId,
          stopIds: s2.stopIds,
          directionLabel: s2.directionLabel,
          durationMin: estimateSegmentMinutes(l2, s2.stopIds),
          fareFcfa: l2.indicativeFareFcfa,
        };
        candidates.push({
          segments: [seg1, seg2],
          scoreDuration: seg1.durationMin + seg2.durationMin + 7,
          scoreFare: seg1.fareFcfa + seg2.fareFcfa,
          transfers: 1,
        });
      }
    }
  }

  // 3. Multi-transfer BFS fallback (up to 3 transfers) so any two stops across Abidjan connect
  if (candidates.length === 0) {
    interface BfsNode {
      stopId: string;
      segments: RouteSegment[];
      usedLines: Set<string>;
    }
    const queue: BfsNode[] = [{ stopId: originId, segments: [], usedLines: new Set() }];
    const visitedBestTransfers = new Map<string, number>([[originId, 0]]);

    while (queue.length > 0 && candidates.length < 12) {
      const current = queue.shift()!;
      if (current.segments.length >= 4) continue;

      for (const line of BUS_LINES) {
        if (current.usedLines.has(line.code)) continue;
        const allStops = getAllLineStopIds(line);
        if (!allStops.includes(current.stopId)) continue;
        for (const nextStopId of allStops) {
          if (nextStopId === current.stopId) continue;
          const sliced = sliceLineStops(line, current.stopId, nextStopId);
          if (!sliced) continue;
          const seg: RouteSegment = {
            line,
            fromStopId: current.stopId,
            toStopId: nextStopId,
            stopIds: sliced.stopIds,
            directionLabel: sliced.directionLabel,
            durationMin: estimateSegmentMinutes(line, sliced.stopIds),
            fareFcfa: line.indicativeFareFcfa,
          };
          const nextSegs = [...current.segments, seg];
          if (nextStopId === destinationId) {
            const totalDur = nextSegs.reduce((a, s) => a + s.durationMin, 0) + (nextSegs.length - 1) * 7;
            const totalFare = nextSegs.reduce((a, s) => a + s.fareFcfa, 0);
            candidates.push({
              segments: nextSegs,
              scoreDuration: totalDur,
              scoreFare: totalFare,
              transfers: nextSegs.length - 1,
            });
          } else {
            const prevBest = visitedBestTransfers.get(nextStopId);
            if (prevBest === undefined || nextSegs.length <= prevBest) {
              visitedBestTransfers.set(nextStopId, nextSegs.length);
              const nextUsed = new Set(current.usedLines);
              nextUsed.add(line.code);
              queue.push({ stopId: nextStopId, segments: nextSegs, usedLines: nextUsed });
            }
          }
        }
      }
    }
  }

  if (candidates.length === 0) return [];

  const sortedBySpeed = [...candidates].sort((a, b) => a.scoreDuration - b.scoreDuration);
  const sortedByFare = [...candidates].sort((a, b) => a.scoreFare - b.scoreFare || a.scoreDuration - b.scoreDuration);
  const directCandidates = candidates.filter((c) => c.transfers === 0).sort((a, b) => a.scoreDuration - b.scoreDuration);
  const sortedByTransfers = [...candidates].sort((a, b) => a.transfers - b.transfers || a.scoreDuration - b.scoreDuration);

  const output: RouteOption[] = [];
  const usedSignatures = new Set<string>();

  const sig = (segs: RouteSegment[]) => segs.map((s) => `${s.line.code}:${s.fromStopId}->${s.toStopId}`).join('|');

  const fastest = sortedBySpeed[0];
  usedSignatures.add(sig(fastest.segments));
  output.push(
    buildOption(
      'route-fastest',
      'fastest',
      'Itinéraire le plus rapide',
      fastest.segments,
      `Temps estimé le plus court (${fastest.scoreDuration} min) via ${fastest.segments.map((s) => `Ligne ${s.line.code}`).join(' puis ')}.`
    )
  );

  const cheapest = sortedByFare.find((c) => !usedSignatures.has(sig(c.segments))) || sortedByFare[0];
  usedSignatures.add(sig(cheapest.segments));
  output.push(
    buildOption(
      'route-cheapest',
      'cheapest',
      'Itinéraire le moins coûteux',
      cheapest.segments,
      `Coût total le plus bas (${cheapest.scoreFare} FCFA) selon la grille tarifaire SOTRA.`
    )
  );

  if (directCandidates.length > 0) {
    const direct = directCandidates[0];
    output.push(
      buildOption(
        'route-direct',
        'direct',
        'Itinéraire direct',
        direct.segments,
        `Trajet sans changement de véhicule sur la ligne ${direct.segments[0].line.code}.`
      )
    );
  }

  const fewest = sortedByTransfers.find((c) => !usedSignatures.has(sig(c.segments))) || sortedByTransfers[0];
  if (output.length < 4) {
    output.push(
      buildOption(
        'route-fewest',
        'fewest_transfers',
        'Moins de correspondances',
        fewest.segments,
        fewest.transfers === 0
          ? 'Aucune correspondance requise.'
          : `${fewest.transfers} correspondance${fewest.transfers > 1 ? 's' : ''} seulement sur ce corridor.`
      )
    );
  }

  return output;
}

export function getNeighborStops(stopId: string, lineCode?: string): { prev?: BusStop; next?: BusStop; line?: BusLine } {
  const lineHasStop = (l: BusLine) =>
    l.stopIds.includes(stopId) || (l.returnStopIds?.includes(stopId) ?? false);

  const line =
    (lineCode ? BUS_LINES.find((l) => l.code === lineCode && lineHasStop(l)) : undefined) ||
    BUS_LINES.find((l) => lineHasStop(l));

  if (!line) return {};
  const seq = line.stopIds.includes(stopId) ? line.stopIds : line.returnStopIds || line.stopIds;
  const idx = seq.indexOf(stopId);
  const prev = idx > 0 ? getStopById(seq[idx - 1]) : undefined;
  const next = idx < seq.length - 1 ? getStopById(seq[idx + 1]) : undefined;
  return { prev, next, line };
}

export interface AlightingGuidance {
  targetStop: BusStop;
  segment: RouteSegment;
  segmentIndex: number;
  stopsBeforeCount: number;
  previousStop?: BusStop;
  nextStopAfter?: BusStop;
  isFinalDestination: boolean;
  isTransferPoint: boolean;
  nextLineCode?: string;
  instructionText: string;
}

export function getAlightingGuidance(
  route: RouteOption,
  targetStopId?: string
): AlightingGuidance | null {
  const fallbackId = route.allStopIds[route.allStopIds.length - 1];
  const resolvedId = targetStopId && route.allStopIds.includes(targetStopId) ? targetStopId : fallbackId;
  if (!resolvedId) return null;

  for (let segIdx = 0; segIdx < route.segments.length; segIdx++) {
    const seg = route.segments[segIdx];
    const stopIdx = seg.stopIds.indexOf(resolvedId);
    if (stopIdx === -1) continue;
    // Skip duplicate transfer hub on segIdx > 0 when user meant to alight at end of previous leg
    if (stopIdx === 0 && segIdx > 0) continue;

    const targetStop = getStopById(resolvedId);
    if (!targetStop) return null;

    const previousStop = stopIdx > 0 ? getStopById(seg.stopIds[stopIdx - 1]) : undefined;
    const nextStopAfter = stopIdx < seg.stopIds.length - 1 ? getStopById(seg.stopIds[stopIdx + 1]) : undefined;
    const isLastLeg = segIdx === route.segments.length - 1;
    const isEndOfLeg = stopIdx === seg.stopIds.length - 1;
    const isTransferPoint = !isLastLeg && isEndOfLeg;
    const isFinalDestination = isLastLeg && isEndOfLeg;
    const nextLineCode = isTransferPoint ? route.segments[segIdx + 1]?.line.code : undefined;

    const stopsBeforeCount =
      route.segments
        .slice(0, segIdx)
        .reduce((acc, s) => acc + Math.max(0, s.stopIds.length - 1), 0) + stopIdx;

    const cueSummary = targetStop.landmarks.length > 0
      ? `Repères visuels : ${targetStop.landmarks.slice(0, 3).join(', ')}.`
      : targetStop.visualCues;

    const prevText = previousStop
      ? `Préparez-vous à descendre juste après « ${previousStop.name} ».`
      : `Il s’agit du point de départ de cette portion.`;

    const transferText = isTransferPoint && nextLineCode
      ? ` Effectuez ensuite votre correspondance vers la ligne ${nextLineCode}.`
      : '';

    const instructionText = `Descendez à « ${targetStop.name} » (${targetStop.commune}) sur la ligne ${seg.line.code}. ${prevText} ${cueSummary}${transferText}`;

    return {
      targetStop,
      segment: seg,
      segmentIndex: segIdx,
      stopsBeforeCount,
      previousStop,
      nextStopAfter,
      isFinalDestination,
      isTransferPoint,
      nextLineCode,
      instructionText,
    };
  }

  return null;
}

export interface NearbyStopResult {
  stop: BusStop;
  distanceKm: number;
}

export function findNearestStops(coords: [number, number], limit = 3): NearbyStopResult[] {
  return BUS_STOPS.map((stop) => ({
    stop,
    distanceKm: haversineKm(coords, stop.coords),
  }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

export function formatDistanceKm(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.max(10, Math.round(distanceKm * 1000))} m`;
  }
  return `${distanceKm.toFixed(1).replace('.', ',')} km`;
}

