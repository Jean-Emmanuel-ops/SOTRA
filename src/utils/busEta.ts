import { BUS_LINES } from '../data/sotraData';
import { getStopById, haversineKm } from '../services/routingEngine';
import type { BusLine, BusStop, RouteOption, SimulatedBus } from '../types/sotra';
import { getLineTariffInfo } from './sotraTariffs';

const LINES_BY_CODE = new Map<string, BusLine>(BUS_LINES.map((l) => [l.code, l]));

export interface BusJourneyEta {
  boardingStop: BusStop | null;
  destinationStop: BusStop | null;
  stopsAwayFromUser: number | null;
  etaToUserMin: number;
  rideDurationMin: number;
  etaToDestinationMin: number;
  isOnSelectedRoute: boolean;
  isApproachingUser: boolean;
  isHeadingTowardUser: boolean;
  fareFcfa: number;
  studentCardAccepted: boolean;
  liberteCardAccepted: boolean;
  paymentMethodsText: string;
}

export interface NearestRouteStopResult {
  stop: BusStop;
  distanceKm: number;
  walkMinutes: number;
  lineCode?: string;
  isFirstOnRoute: boolean;
}

/**
 * Retourne la séquence d'arrêts réellement parcourue par le bus selon son sens.
 */
function getActiveStopSequence(line: BusLine, direction: 1 | -1): string[] {
  if (direction === -1) {
    return line.returnStopIds && line.returnStopIds.length >= 2
      ? line.returnStopIds
      : [...line.stopIds].reverse();
  }
  return line.stopIds;
}

/**
 * Calcule le temps estimé (simulé) pour qu'un bus atteigne la position / l'arrêt
 * de montée de l'usager, ainsi que le temps restant jusqu'à sa destination.
 */
export function computeBusJourneyEta(
  bus: SimulatedBus,
  selectedRoute: RouteOption | undefined,
  originId: string,
  destinationId: string,
  userCoords?: [number, number] | null
): BusJourneyEta {
  const line = LINES_BY_CODE.get(bus.lineCode);
  const tariff = getLineTariffInfo(bus.lineCode, bus.mode);

  const paymentParts = [`Espèces (${tariff.fareFcfa} FCFA)`];
  if (tariff.liberteCardAccepted) paymentParts.push('Carte Liberté');
  if (tariff.studentCardAccepted) paymentParts.push('Carte Étudiant');

  // Identify matching route segment if this bus belongs to the user's selected route
  const routeSeg = selectedRoute?.segments.find((s) => s.line.code === bus.lineCode);
  const isOnSelectedRoute = Boolean(routeSeg);

  const defaultBoardingStop = getStopById(routeSeg?.fromStopId || originId) || null;
  const destinationStop = getStopById(routeSeg?.toStopId || destinationId) || null;

  if (!line || line.stopIds.length < 2) {
    return {
      boardingStop: defaultBoardingStop,
      destinationStop,
      stopsAwayFromUser: null,
      etaToUserMin: bus.etaMinutes,
      rideDurationMin: routeSeg?.durationMin ?? 15,
      etaToDestinationMin: bus.etaMinutes + (routeSeg?.durationMin ?? 15),
      isOnSelectedRoute,
      isApproachingUser: bus.etaMinutes <= 2,
      isHeadingTowardUser: true,
      fareFcfa: tariff.fareFcfa,
      studentCardAccepted: tariff.studentCardAccepted,
      liberteCardAccepted: tariff.liberteCardAccepted,
      paymentMethodsText: paymentParts.join(' · '),
    };
  }

  const seq = getActiveStopSequence(line, bus.direction);
  const maxIdx = Math.max(1, seq.length - 1);

  // Target stop to measure ETA to user:
  // If bus is on the selected route, measure to the segment's boarding stop.
  // Otherwise, if we have user GPS coords, measure to the closest stop on this line.
  let boardingStop = defaultBoardingStop;
  if (!isOnSelectedRoute && userCoords) {
    let bestStop: BusStop | null = null;
    let bestDist = Infinity;
    for (const sid of seq) {
      const s = getStopById(sid);
      if (!s) continue;
      const d = haversineKm(userCoords, s.coords);
      if (d < bestDist) {
        bestDist = d;
        bestStop = s;
      }
    }
    if (bestStop) boardingStop = bestStop;
  }

  // Fallback to closest stop along seq if boardingStop is not directly on this line
  let targetIdx = boardingStop ? seq.indexOf(boardingStop.id) : -1;
  if (targetIdx === -1 && boardingStop) {
    let bestDist = Infinity;
    seq.forEach((sid, idx) => {
      const s = getStopById(sid);
      if (!s) return;
      const d = haversineKm(boardingStop!.coords, s.coords);
      if (d < bestDist) {
        bestDist = d;
        targetIdx = idx;
      }
    });
  }

  const fallbackMinPerStop =
    line.mode === 'lagunaire' ? 4.8 : line.mode === 'express' ? 2.4 : 1.9;
  const avgMinPerStop =
    routeSeg && routeSeg.stopIds.length > 1
      ? Math.max(1.2, Math.min(4.5, routeSeg.durationMin / (routeSeg.stopIds.length - 1)))
      : fallbackMinPerStop;
  const curProgress = Math.max(0, Math.min(maxIdx - 0.001, bus.progressIndex));

  let stopsAway: number | null = null;
  let etaToUserMin = bus.etaMinutes;
  let isHeadingTowardUser = true;

  if (targetIdx >= 0) {
    const rawGap = targetIdx - curProgress;
    if (rawGap >= -0.15) {
      const clampedGap = Math.max(0, rawGap);
      stopsAway = Math.ceil(clampedGap);
      etaToUserMin = Math.max(1, Math.round(clampedGap * avgMinPerStop + (clampedGap < 0.25 ? 0 : 0.4)));
      if (clampedGap < 0.2) etaToUserMin = 1;
      isHeadingTowardUser = true;
    } else {
      // Bus has passed the stop on this leg; estimate turnaround until next pass
      const remainingToTerminus = maxIdx - curProgress;
      const returnStops = maxIdx - targetIdx;
      const totalGap = remainingToTerminus + returnStops + 1.5;
      stopsAway = Math.round(totalGap);
      etaToUserMin = Math.max(3, Math.round(totalGap * avgMinPerStop * 0.85));
      isHeadingTowardUser = false;
    }
  }

  // Ride duration from boarding stop to destination stop
  let rideDurationMin = routeSeg?.durationMin ?? 0;
  if (rideDurationMin <= 0 && boardingStop && destinationStop) {
    const destIdx = seq.indexOf(destinationStop.id);
    if (destIdx >= 0 && targetIdx >= 0 && destIdx > targetIdx) {
      rideDurationMin = Math.max(3, Math.round((destIdx - targetIdx) * avgMinPerStop));
    } else {
      const distKm = haversineKm(boardingStop.coords, destinationStop.coords);
      rideDurationMin = Math.max(4, Math.round(distKm * 3.8));
    }
  }

  // Total ETA to reach final destination from right now
  const remainingTripAfterSeg =
    selectedRoute && routeSeg
      ? Math.max(0, selectedRoute.totalDurationMin - routeSeg.durationMin)
      : 0;
  const etaToDestinationMin = Math.max(1, etaToUserMin + rideDurationMin + remainingTripAfterSeg);

  const isApproachingUser = isHeadingTowardUser && (etaToUserMin <= 2 || (stopsAway !== null && stopsAway <= 1));

  return {
    boardingStop,
    destinationStop,
    stopsAwayFromUser: stopsAway,
    etaToUserMin,
    rideDurationMin,
    etaToDestinationMin,
    isOnSelectedRoute,
    isApproachingUser,
    isHeadingTowardUser,
    fareFcfa: tariff.fareFcfa,
    studentCardAccepted: tariff.studentCardAccepted,
    liberteCardAccepted: tariff.liberteCardAccepted,
    paymentMethodsText: paymentParts.join(' · '),
  };
}

/**
 * Trouve l'arrêt le plus proche de l'usager où le bus de son itinéraire passe effectivement.
 */
export function findNearestStopOnRoute(
  userCoords: [number, number] | null,
  selectedRoute: RouteOption | undefined
): NearestRouteStopResult | null {
  if (!userCoords || !selectedRoute || selectedRoute.segments.length === 0) return null;

  const firstSeg = selectedRoute.segments[0];
  let bestStop: BusStop | null = null;
  let bestDist = Infinity;
  let bestLineCode = firstSeg.line.code;
  let isFirstOnRoute = false;

  // Prefer stops on the first segment where the user boards the bus
  firstSeg.stopIds.forEach((sid, idx) => {
    const stop = getStopById(sid);
    if (!stop) return;
    const d = haversineKm(userCoords, stop.coords);
    if (d < bestDist) {
      bestDist = d;
      bestStop = stop;
      bestLineCode = firstSeg.line.code;
      isFirstOnRoute = idx === 0;
    }
  });

  if (!bestStop) return null;
  const walkMinutes = Math.max(1, Math.round((bestDist / 4.5) * 60));

  return {
    stop: bestStop,
    distanceKm: bestDist,
    walkMinutes,
    lineCode: bestLineCode,
    isFirstOnRoute,
  };
}
