import { BUS_LINES } from '../data/sotraData';
import { getSegmentPath, interpolateAlongPath } from '../data/routeGeometries';
import type { OccupancyLevel, SimulatedBus, TransitTelemetryProvider } from '../types/sotra';
import { getStopById } from './routingEngine';

const BUS_LINES_BY_CODE = new Map(BUS_LINES.map((l) => [l.code, l]));

interface InternalBusState {
  id: string;
  lineCode: string;
  progress: number; // floating index along line.stopIds
  direction: 1 | -1;
  speedStopsPerSec: number;
  occupancy: OccupancyLevel;
}

/**
 * Légère décélération à l'approche des arrêts tout en conservant
 * une vitesse régulière le long des voies.
 */
function smoothSegmentFraction(rawFrac: number): number {
  const cosine = 0.5 - 0.5 * Math.cos(Math.PI * rawFrac);
  return rawFrac * 0.85 + cosine * 0.15;
}

export class SimulatedTelemetryProvider implements TransitTelemetryProvider {
  readonly providerName = 'Moteur de simulation MySotra';
  readonly isSimulated = true;
  private buses: InternalBusState[] = [];
  private frameListeners = new Set<(buses: SimulatedBus[]) => void>();
  private summaryListeners = new Set<(buses: SimulatedBus[]) => void>();
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private lastSummaryEmit = 0;

  constructor() {
    const occupancies: OccupancyLevel[] = ['Faible', 'Modéré', 'Chargé'];
    BUS_LINES.forEach((line, idx) => {
      if (line.stopIds.length < 2) return;
      const speedA =
        line.mode === 'express'
          ? 0.036
          : line.mode === 'navette'
          ? 0.03
          : line.mode === 'lagunaire'
          ? 0.028
          : 0.024;
      const speedB =
        line.mode === 'express'
          ? 0.034
          : line.mode === 'navette'
          ? 0.028
          : line.mode === 'lagunaire'
          ? 0.026
          : 0.022;
      this.buses.push({
        id: `SIM-${line.code}-A`,
        lineCode: line.code,
        progress: (idx * 0.43) % (line.stopIds.length - 1),
        direction: 1,
        speedStopsPerSec: speedA,
        occupancy: occupancies[idx % occupancies.length],
      });
      this.buses.push({
        id: `SIM-${line.code}-B`,
        lineCode: line.code,
        progress: Math.max(0.2, line.stopIds.length - 1 - ((idx * 0.51) % (line.stopIds.length - 1))),
        direction: -1,
        speedStopsPerSec: speedB,
        occupancy: occupancies[(idx + 1) % occupancies.length],
      });
    });
  }

  private advance(dtSeconds: number) {
    // Clamp dt to avoid jumps when tab returns from background
    const safeDt = Math.min(0.1, Math.max(0, dtSeconds));
    for (const b of this.buses) {
      const line = BUS_LINES_BY_CODE.get(b.lineCode);
      if (!line) continue;
      const activeSeq =
        b.direction === -1 && line.returnStopIds && line.returnStopIds.length >= 2
          ? line.returnStopIds
          : line.stopIds;
      const maxIdx = activeSeq.length - 1;
      b.progress += b.speedStopsPerSec * safeDt;
      if (b.progress >= maxIdx) {
        b.progress = 0.002;
        b.direction = b.direction === 1 ? -1 : 1;
      }
    }
  }

  private ensureLoopRunning() {
    if (this.rafId !== null || typeof window === 'undefined') return;
    this.lastTimestamp = performance.now();
    this.lastSummaryEmit = this.lastTimestamp;

    const tick = (now: number) => {
      const dtSec = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      this.advance(dtSec);

      const snapshot = this.toSnapshot();
      this.frameListeners.forEach((cb) => cb(snapshot));

      if (now - this.lastSummaryEmit >= 1000) {
        this.lastSummaryEmit = now;
        this.summaryListeners.forEach((cb) => cb(snapshot));
      }

      if (this.frameListeners.size > 0 || this.summaryListeners.size > 0) {
        this.rafId = window.requestAnimationFrame(tick);
      } else {
        this.rafId = null;
      }
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopIfIdle() {
    if (this.frameListeners.size === 0 && this.summaryListeners.size === 0 && this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  toSnapshot(): SimulatedBus[] {
    const out: SimulatedBus[] = [];
    for (const state of this.buses) {
      const line = BUS_LINES_BY_CODE.get(state.lineCode);
      if (!line || line.stopIds.length < 2) continue;
      const activeSeq =
        state.direction === -1
          ? line.returnStopIds && line.returnStopIds.length >= 2
            ? line.returnStopIds
            : [...line.stopIds].reverse()
          : line.stopIds;
      const maxIdx = activeSeq.length - 1;
      const clamped = Math.max(0, Math.min(maxIdx - 0.0001, state.progress));
      const baseIdx = Math.floor(clamped);
      const rawFrac = clamped - baseIdx;
      const frac = smoothSegmentFraction(rawFrac);

      const sA = getStopById(activeSeq[baseIdx]);
      const sB = getStopById(activeSeq[Math.min(maxIdx, baseIdx + 1)]);
      if (!sA || !sB) continue;

      const roadPath = getSegmentPath(line.code, sA.id, sB.id, sA.coords, sB.coords);
      const { coords, headingDeg } = interpolateAlongPath(roadPath, frac, true);

      const nextStopIdx = Math.min(maxIdx, baseIdx + 1);
      const nextStop = getStopById(activeSeq[nextStopIdx]) || sB;
      const destStopId = activeSeq[maxIdx];
      const destStop = getStopById(destStopId);

      const distFrac = 1 - rawFrac;
      const etaMinutes = Math.max(1, Math.round(distFrac * 5 + 1));

      out.push({
        id: state.id,
        lineCode: line.code,
        lineColor: line.color,
        mode: line.mode,
        destinationName: destStop ? destStop.name : line.name,
        coords,
        headingDeg,
        nextStopId: nextStop.id,
        nextStopName: nextStop.name,
        etaMinutes,
        occupancy: state.occupancy,
        progressIndex: state.progress,
        direction: state.direction,
        isSimulated: true,
        dataSourceLabel: 'Simulation démonstration (pas un suivi GPS réel)',
      });
    }
    return out;
  }

  /**
   * Abonnement léger (~1 Hz) pour les listes et compteurs UI React.
   */
  subscribe(onUpdate: (buses: SimulatedBus[]) => void): () => void {
    this.summaryListeners.add(onUpdate);
    onUpdate(this.toSnapshot());
    this.ensureLoopRunning();
    return () => {
      this.summaryListeners.delete(onUpdate);
      this.stopIfIdle();
    };
  }

  /**
   * Abonnement 60fps via requestAnimationFrame pour animer les marqueurs sur la carte sans saccade.
   */
  subscribeSmooth(onFrame: (buses: SimulatedBus[]) => void): () => void {
    this.frameListeners.add(onFrame);
    onFrame(this.toSnapshot());
    this.ensureLoopRunning();
    return () => {
      this.frameListeners.delete(onFrame);
      this.stopIfIdle();
    };
  }
}

/**
 * Adaptateur prévu pour le raccordement ultérieur aux données GPS officielles
 * (flux GTFS-RT / API partenaire SOTRA avec clé d'autorisation serveur).
 */
export class OfficialSotraGpsAdapter implements TransitTelemetryProvider {
  readonly providerName = 'Flux GPS Officiel SOTRA (En attente d’habilitation)';
  readonly isSimulated = false;

  constructor(private readonly endpointUrl?: string) {}

  subscribe(_onUpdate: (buses: SimulatedBus[]) => void): () => void {
    if (!this.endpointUrl) {
      return () => {};
    }
    return () => {};
  }
}
