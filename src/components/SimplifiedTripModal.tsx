import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  Flag,
  MapPin,
  Navigation,
  Play,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import { formatDistanceKm, getAlightingGuidance, getStopById } from '../services/routingEngine';
import type { BusStop, RouteOption, SimulatedBus, UserLocationState } from '../types/sotra';
import { computeBusJourneyEta, findNearestStopOnRoute } from '../utils/busEta';
import { ResilientPhoto } from './ResilientPhoto';

interface SimplifiedTripModalProps {
  isOpen: boolean;
  onClose: () => void;
  route?: RouteOption;
  originStop?: BusStop;
  destinationStop?: BusStop;
  alightingStop?: BusStop;
  nextBus: SimulatedBus | null;
  userLocation: UserLocationState;
  onSpeak: (text: string) => void;
  onOpenMap: () => void;
  onSelectStop: (stop: BusStop) => void;
}

export const SimplifiedTripModal: React.FC<SimplifiedTripModalProps> = ({
  isOpen,
  onClose,
  route,
  originStop,
  destinationStop,
  alightingStop,
  nextBus,
  userLocation,
  onSpeak,
  onOpenMap,
  onSelectStop,
}) => {
  // Demo journey progress simulation (0..100%) so the user can also watch the vertical bar fill smoothly
  const [simRunning, setSimRunning] = useState(false);
  const [simProgress, setSimProgress] = useState<number | null>(null);
  const [expandedStopsSeg, setExpandedStopsSeg] = useState<number | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setSimRunning(false);
      setSimProgress(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!simRunning) return;
    const timer = window.setInterval(() => {
      setSimProgress((prev) => {
        const cur = prev ?? 12;
        if (cur >= 100) {
          setSimRunning(false);
          return 100;
        }
        return Math.min(100, cur + 1.8);
      });
    }, 180);
    return () => window.clearInterval(timer);
  }, [simRunning]);

  const eta = useMemo(() => {
    if (!nextBus) return null;
    return computeBusJourneyEta(
      nextBus,
      route,
      originStop?.id || '',
      destinationStop?.id || '',
      userLocation.coords
    );
  }, [destinationStop?.id, nextBus, originStop?.id, route, userLocation.coords]);

  const nearestOnRoute = useMemo(
    () => findNearestStopOnRoute(userLocation.coords, route),
    [route, userLocation.coords]
  );

  const guidance = useMemo(
    () => (route && alightingStop ? getAlightingGuidance(route, alightingStop.id) : null),
    [alightingStop, route]
  );

  // Compute live vertical progress bar fill (0..100%) from either manual simulation or live bus ETA
  const liveProgressPct = useMemo(() => {
    if (simProgress !== null) return Math.round(simProgress);
    if (!eta) return 15;
    if (!eta.isHeadingTowardUser) return 12;
    if (eta.etaToUserMin <= 1) return 42;
    if (eta.etaToUserMin <= 2) return 34;
    if (eta.etaToUserMin <= 4) return 26;
    if (eta.etaToUserMin <= 7) return 18;
    return 10;
  }, [eta, simProgress]);

  if (!isOpen) return null;

  const firstSeg = route?.segments[0];
  const lastSeg = route?.segments[route.segments.length - 1];
  const boardingStop = nearestOnRoute?.stop || originStop || (firstSeg ? getStopById(firstSeg.fromStopId) : undefined);
  const finalStop = destinationStop || alightingStop || (lastSeg ? getStopById(lastSeg.toStopId) : undefined);

  const phaseIndex =
    liveProgressPct >= 95 ? 4 : liveProgressPct >= 72 ? 3 : liveProgressPct >= 46 ? 2 : liveProgressPct >= 28 ? 1 : 0;

  const statusHeadline =
    phaseIndex === 4
      ? `Vous êtes arrivé à ${finalStop?.name || 'destination'} !`
      : phaseIndex === 3
      ? `Préparez-vous à descendre à ${alightingStop?.name || finalStop?.name || 'votre arrêt'} !`
      : phaseIndex === 2
      ? `En route avec la ligne ${firstSeg?.line.code || ''}...`
      : phaseIndex === 1
      ? `Le bus ${firstSeg?.line.code || ''} est presque arrivé ! Préparez votre carte.`
      : `Attendez à l’arrêt ${boardingStop?.name || 'de départ'}`;

  const summaryText = `Trajet simplifié. ${statusHeadline}. ${
    eta ? `Temps estimé vers vous : ${eta.etaToUserMin} minutes. Arrivée finale estimée dans environ ${eta.etaToDestinationMin} minutes. Paiement : ${eta.paymentMethodsText}.` : ''
  }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1b1033]/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="simplified-trip-title"
    >
      <div className="sotra-step-fade flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border-2 border-[#e5dcf5] bg-white shadow-2xl sm:rounded-3xl dark:border-[#2f2247] dark:bg-[#171024]">
        {/* Header */}
        <div className="border-b-4 border-[#32bd28] bg-[#4b1c8c] px-4 py-3.5 text-white sm:px-6 sm:py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#49e33b]">
                Mode sans carte · Suivi pas à pas
              </p>
              <h2 id="simplified-trip-title" className="mt-0.5 font-display text-lg font-extrabold sm:text-xl">
                Trajet simplifié
              </h2>
              {route && (
                <p className="mt-0.5 truncate text-xs text-white/85">
                  {boardingStop?.name || 'Départ'} → {finalStop?.name || 'Arrivée'} · ~{route.totalDurationMin} min · {route.totalFareFcfa} FCFA
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le trajet simplifié"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Live Status Banner + Progress % */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/12 px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`size-2.5 shrink-0 rounded-full ${
                  phaseIndex >= 1 ? 'bg-[#49e33b] sotra-pulse-ring' : 'bg-[#fde047]'
                }`}
              />
              <p className="truncate text-xs font-bold sm:text-sm">{statusHeadline}</p>
            </div>
            <span className="shrink-0 rounded-full bg-[#49e33b] px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#141416]">
              {liveProgressPct}%
            </span>
          </div>
        </div>

        {/* Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5dcf5] bg-[#f7f4fc] px-4 py-2.5 sm:px-6 dark:border-[#2f2247] dark:bg-[#1f1630]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (simProgress !== null && simProgress >= 100) {
                  setSimProgress(5);
                  setSimRunning(true);
                } else {
                  setSimRunning((r) => !r);
                  if (simProgress === null) setSimProgress(15);
                }
              }}
              className="sotra-transition inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#158a1c] px-3 py-1 text-xs font-bold text-white hover:bg-[#117317]"
            >
              <Play className="h-3.5 w-3.5" />
              <span>
                {simRunning ? 'Pause' : simProgress !== null && simProgress >= 100 ? 'Rejouer' : 'Simuler l’avancée'}
              </span>
            </button>
            {simProgress !== null && (
              <button
                type="button"
                onClick={() => {
                  setSimRunning(false);
                  setSimProgress(null);
                }}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#d6bcfa] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4b1c8c] dark:border-[#4b1c8c] dark:bg-[#171024] dark:text-[#d6bcfa]"
              >
                <RotateCcw className="h-3 w-3" />
                En direct
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSpeak(summaryText)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#4b1c8c]/30 bg-white px-3 py-1 text-xs font-bold text-[#4b1c8c] hover:bg-[#f1ecfa] dark:border-[#7c3aed]/50 dark:bg-[#171024] dark:text-[#d6bcfa]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Écouter</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMap();
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#e5dcf5] bg-white px-3 py-1 text-xs font-semibold text-[#1b1033] hover:border-[#4b1c8c] dark:border-[#2f2247] dark:bg-[#171024] dark:text-[#f4f1fa]"
            >
              <Navigation className="h-3.5 w-3.5 text-[#158a1c]" />
              <span>Carte</span>
            </button>
          </div>
        </div>

        {/* Scrollable Vertical Animated Timeline Body */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {!route ? (
            <div className="rounded-2xl border-2 border-[#e5dcf5] bg-[#f7f4fc] p-6 text-center text-sm text-[#544b66] dark:border-[#2f2247] dark:bg-[#211636] dark:text-[#b9b0cb]">
              Sélectionnez d’abord un point de départ et une destination pour afficher votre trajet simplifié étape par étape.
            </div>
          ) : (
            <div className="relative pl-9 sm:pl-10">
              {/* Background Vertical Track */}
              <div
                className="absolute bottom-4 left-[13px] top-4 w-2 rounded-full bg-[#e5dcf5] sm:left-[15px] dark:bg-[#2f2247]"
                aria-hidden="true"
              />
              {/* Animated Filling Vertical Progress Bar */}
              <div
                className="sotra-flow-stripe absolute left-[13px] top-4 w-2 rounded-full bg-gradient-to-b from-[#4b1c8c] via-[#158a1c] to-[#49e33b] transition-[height] duration-300 ease-out sm:left-[15px]"
                style={{ height: `calc((100% - 2rem) * ${liveProgressPct / 100})` }}
                aria-hidden="true"
              />

              <div className="space-y-5">
                {/* STEP 1: Wait at Boarding Stop + Photo */}
                <div className="relative">
                  <span
                    className={`absolute -left-9 top-1 flex size-7 items-center justify-center rounded-full border-2 border-white text-xs font-extrabold text-white shadow-md sm:-left-10 sm:size-8 ${
                      phaseIndex >= 0 ? 'bg-[#4b1c8c]' : 'bg-[#94a3b8]'
                    } ${phaseIndex === 0 ? 'sotra-pulse-ring' : ''}`}
                  >
                    1
                  </span>

                  <div
                    className={`rounded-2xl border-2 p-3.5 transition-all ${
                      phaseIndex === 0
                        ? 'border-[#4b1c8c] bg-[#f7f4fc] shadow-sm dark:border-[#7c3aed] dark:bg-[#211636]'
                        : 'border-[#e5dcf5] bg-white dark:border-[#2f2247] dark:bg-[#1c142c]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#4b1c8c] dark:text-[#d6bcfa]">
                          Attendez à l’arrêt de départ
                        </p>
                        <h3 className="font-display text-sm font-extrabold text-[#1b1033] sm:text-base dark:text-[#f4f1fa]">
                          {boardingStop?.name || 'Votre arrêt'}
                        </h3>
                        {nearestOnRoute && (
                          <p className="mt-0.5 text-[11px] font-semibold text-[#158a1c] dark:text-[#49e33b]">
                            À {formatDistanceKm(nearestOnRoute.distanceKm)} (~{nearestOnRoute.walkMinutes} min à pied de votre position)
                          </p>
                        )}
                      </div>
                      {eta && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#4b1c8c] px-2.5 py-1 font-mono text-xs font-bold text-white">
                          <Clock className="h-3.5 w-3.5" />
                          ~{eta.etaToUserMin} min
                        </span>
                      )}
                    </div>

                    {boardingStop && (
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-5 sm:items-center">
                        <div className="sm:col-span-2">
                          <ResilientPhoto
                            photo={boardingStop.photos[0]}
                            stopName={boardingStop.name}
                            commune={boardingStop.commune}
                            aspectClass="aspect-[16/10]"
                            showCredit={false}
                            onExpand={() => onSelectStop(boardingStop)}
                          />
                        </div>
                        <div className="space-y-1.5 sm:col-span-3">
                          <p className="text-xs leading-relaxed text-[#382d4d] dark:text-[#dcd3ec]">
                            {boardingStop.visualCues}
                          </p>
                          <p className="text-[11px] text-[#544b66] dark:text-[#b9b0cb]">
                            <strong>Repères :</strong> {boardingStop.landmarks.slice(0, 2).join(' · ')}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* STEP 2: Bus Arriving / Prepare Card & Board */}
                <div className="relative">
                  <span
                    className={`absolute -left-9 top-1 flex size-7 items-center justify-center rounded-full border-2 border-white text-xs font-extrabold text-white shadow-md sm:-left-10 sm:size-8 ${
                      phaseIndex >= 1 ? 'bg-[#158a1c]' : 'bg-[#94a3b8]'
                    } ${phaseIndex === 1 ? 'sotra-pulse-ring' : ''}`}
                  >
                    {phaseIndex > 1 ? <CheckCircle2 className="h-4 w-4" /> : '2'}
                  </span>

                  <div
                    className={`rounded-2xl border-2 p-3.5 transition-all ${
                      phaseIndex === 1
                        ? 'border-[#158a1c] bg-[#eaf8e8] shadow-sm dark:border-[#49e33b] dark:bg-[#162916]'
                        : 'border-[#e5dcf5] bg-white dark:border-[#2f2247] dark:bg-[#1c142c]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Bell className={`h-4 w-4 ${phaseIndex === 1 ? 'text-[#158a1c]' : 'text-[#544b66]'}`} />
                        <p className="text-xs font-extrabold text-[#1b1033] sm:text-sm dark:text-[#f4f1fa]">
                          {phaseIndex === 1
                            ? 'Bus presque arrivé ! Préparez votre carte'
                            : `Montez dans le bus ${firstSeg?.line.code || ''}`}
                        </p>
                      </div>
                      {firstSeg && (
                        <span
                          className="rounded-lg px-2 py-0.5 font-mono text-xs font-extrabold text-white"
                          style={{ backgroundColor: firstSeg.line.color }}
                        >
                          {firstSeg.line.code}
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#382d4d] dark:text-[#dcd3ec]">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#f1ecfa] px-2.5 py-1 font-semibold text-[#4b1c8c] dark:bg-[#2a1d42] dark:text-[#d6bcfa]">
                        <CreditCard className="h-3.5 w-3.5" />
                        {eta?.fareFcfa ?? route.totalFareFcfa} FCFA
                      </span>
                      <span className="text-[11px] font-medium">
                        {eta?.paymentMethodsText || 'Espèces · Carte Liberté'}
                      </span>
                    </div>

                    {firstSeg?.directionLabel && (
                      <p className="mt-2 text-[11px] font-medium text-[#544b66] dark:text-[#b9b0cb]">
                        Direction : <strong>{firstSeg.directionLabel}</strong>
                      </p>
                    )}
                  </div>
                </div>

                {/* STEP 3+: Segments & Transfers */}
                {route.segments.map((seg, idx) => {
                  const isTransfer = idx > 0;
                  const fromStop = getStopById(seg.fromStopId);
                  const toStop = getStopById(seg.toStopId);
                  const isExpanded = expandedStopsSeg === idx;

                  return (
                    <div key={`${seg.line.code}-${idx}`} className="relative">
                      <span
                        className={`absolute -left-9 top-1 flex size-7 items-center justify-center rounded-full border-2 border-white text-xs font-extrabold text-white shadow-md sm:-left-10 sm:size-8 ${
                          phaseIndex >= 2 ? 'bg-[#158a1c]' : 'bg-[#94a3b8]'
                        } ${phaseIndex === 2 && idx === 0 ? 'sotra-pulse-ring' : ''}`}
                      >
                        {isTransfer ? `C${idx}` : '3'}
                      </span>

                      <div className="rounded-2xl border-2 border-[#e5dcf5] bg-white p-3.5 dark:border-[#2f2247] dark:bg-[#1c142c]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#4b1c8c] dark:text-[#d6bcfa]">
                              {isTransfer ? `Correspondance ${idx} à ${fromStop?.name || ''}` : 'Trajet en cours'}
                            </p>
                            <p className="font-display text-sm font-extrabold text-[#1b1033] dark:text-[#f4f1fa]">
                              Ligne {seg.line.code} · {seg.stopIds.length} arrêts (~{seg.durationMin} min)
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setExpandedStopsSeg(isExpanded ? null : idx)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#e5dcf5] px-2.5 py-1 text-[11px] font-semibold text-[#4b1c8c] hover:bg-[#f7f4fc] dark:border-[#2f2247] dark:text-[#d6bcfa]"
                          >
                            <span>{isExpanded ? 'Masquer' : 'Voir arrêts'}</span>
                            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          </button>
                        </div>

                        {isTransfer && (
                          <p className="mt-1.5 text-xs text-[#544b66] dark:text-[#b9b0cb]">
                            Descendez à <strong>{fromStop?.name}</strong> puis montez dans la ligne{' '}
                            <strong>{seg.line.code}</strong> jusqu’à <strong>{toStop?.name}</strong>.
                          </p>
                        )}

                        {isExpanded && (
                          <ol className="mt-2.5 max-h-48 space-y-1 overflow-y-auto border-t border-[#e5dcf5] pt-2 text-xs dark:border-[#2f2247]">
                            {seg.stopIds.map((sid, sIdx) => {
                              const st = getStopById(sid);
                              if (!st) return null;
                              return (
                                <li
                                  key={`${sid}-${sIdx}`}
                                  className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 hover:bg-[#f7f4fc] dark:hover:bg-[#261a3d]"
                                >
                                  <span className="truncate text-[#1b1033] dark:text-[#f4f1fa]">
                                    <span className="mr-2 font-mono text-[10px] font-bold text-[#4b1c8c] dark:text-[#c4b5fd]">
                                      {sIdx + 1}.
                                    </span>
                                    {st.name}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onSelectStop(st)}
                                    className="shrink-0 text-[10px] font-bold text-[#158a1c] hover:underline dark:text-[#49e33b]"
                                  >
                                    Photo
                                  </button>
                                </li>
                              );
                            })}
                          </ol>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* STEP 4: Alighting Stop + Amber Warning + Photo */}
                <div className="relative">
                  <span
                    className={`absolute -left-9 top-1 flex size-7 items-center justify-center rounded-full border-2 border-white text-xs font-extrabold text-white shadow-md sm:-left-10 sm:size-8 ${
                      phaseIndex >= 3 ? 'bg-[#d97706]' : 'bg-[#94a3b8]'
                    } ${phaseIndex === 3 ? 'sotra-pulse-ring' : ''}`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                  </span>

                  <div
                    className={`rounded-2xl border-2 p-3.5 transition-all ${
                      phaseIndex === 3
                        ? 'border-[#d97706] bg-[#fff7e6] shadow-sm dark:border-[#f59e0b] dark:bg-[#2e2008]'
                        : 'border-[#e5dcf5] bg-white dark:border-[#2f2247] dark:bg-[#1c142c]'
                    }`}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#b45309] dark:text-[#fbbf24]">
                      Descendez à cet arrêt
                    </p>
                    <h3 className="font-display text-sm font-extrabold text-[#1b1033] sm:text-base dark:text-[#f4f1fa]">
                      {alightingStop?.name || finalStop?.name}
                    </h3>

                    {guidance?.previousStop && (
                      <div className="mt-2 flex items-start gap-2 rounded-xl border border-[#d97706]/40 bg-[#fff7e6] px-3 py-2 text-xs text-[#7c3a00] dark:bg-[#3a280a] dark:text-[#fde68a]">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          Préparez-vous juste après <strong>« {guidance.previousStop.name} »</strong> !
                        </span>
                      </div>
                    )}

                    {(alightingStop || finalStop) && (
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-5 sm:items-center">
                        <div className="sm:col-span-2">
                          <ResilientPhoto
                            photo={(alightingStop || finalStop)!.photos[0]}
                            stopName={(alightingStop || finalStop)!.name}
                            commune={(alightingStop || finalStop)!.commune}
                            aspectClass="aspect-[16/10]"
                            showCredit={false}
                            onExpand={() => onSelectStop((alightingStop || finalStop)!)}
                          />
                        </div>
                        <div className="space-y-1.5 sm:col-span-3">
                          <p className="text-xs leading-relaxed text-[#382d4d] dark:text-[#dcd3ec]">
                            {(alightingStop || finalStop)!.visualCues}
                          </p>
                          <p className="text-[11px] text-[#544b66] dark:text-[#b9b0cb]">
                            <strong>Repères :</strong> {(alightingStop || finalStop)!.landmarks.slice(0, 3).join(' · ')}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* STEP 5: Final Destination */}
                <div className="relative">
                  <span
                    className={`absolute -left-9 top-1 flex size-7 items-center justify-center rounded-full border-2 border-white text-xs font-extrabold text-white shadow-md sm:-left-10 sm:size-8 ${
                      phaseIndex >= 4 ? 'bg-[#158a1c] sotra-pulse-ring' : 'bg-[#c8321e]'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </span>

                  <div
                    className={`rounded-2xl border-2 p-3.5 ${
                      phaseIndex >= 4
                        ? 'border-[#158a1c] bg-[#eaf8e8] dark:border-[#49e33b] dark:bg-[#162916]'
                        : 'border-[#e5dcf5] bg-[#f7f4fc] dark:border-[#2f2247] dark:bg-[#211636]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#158a1c] dark:text-[#49e33b]">
                          {phaseIndex >= 4 ? 'Trajet terminé' : 'Point d’arrivée'}
                        </p>
                        <h3 className="font-display text-sm font-extrabold text-[#1b1033] sm:text-base dark:text-[#f4f1fa]">
                          {finalStop?.name || 'Destination'}
                        </h3>
                      </div>
                      {eta && phaseIndex < 4 && (
                        <span className="rounded-full bg-[#158a1c] px-2.5 py-1 font-mono text-xs font-bold text-white">
                          Arrivée ~{eta.etaToDestinationMin} min
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
