import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  MapPin,
  Printer,
  Repeat,
  Volume2,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { getAlightingGuidance, getNeighborStops, getStopById } from '../services/routingEngine';
import type { BusStop, RouteOption } from '../types/sotra';
import { getLineTariffInfo, getRouteCardSummary } from '../utils/sotraTariffs';
import { ResilientPhoto } from './ResilientPhoto';

interface RoutePlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  route?: RouteOption;
  originStop?: BusStop;
  destinationStop?: BusStop;
  alightingStop?: BusStop;
  onSelectAlightingStop: (stop: BusStop) => void;
  onSpeakPlan: (text: string) => void;
}

export const RoutePlanModal: React.FC<RoutePlanModalProps> = ({
  isOpen,
  onClose,
  route,
  originStop,
  destinationStop,
  alightingStop,
  onSelectAlightingStop,
  onSpeakPlan,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || !route) return null;

  const targetStop = alightingStop || destinationStop;
  const firstLine = route.segments[0]?.line.code;
  const { prev: prevBeforeAlighting } = targetStop ? getNeighborStops(targetStop.id, firstLine) : {};
  const guidance = getAlightingGuidance(route, targetStop?.id);
  const routeCards = getRouteCardSummary(route.segments);

  const buildPlainTextSummary = (): string => {
    const header = `Plan de trajet MySotra\nDépart : ${originStop?.name || ''}\nArrivée : ${destinationStop?.name || ''}\nOption : ${route.label} (~${route.totalDurationMin} min · ${route.totalFareFcfa} FCFA · ${routeCards.studentLabel} · ${routeCards.liberteLabel})\n`;
    const steps = route.segments
      .map((seg, i) => {
        const stopNames = seg.stopIds.map((id) => getStopById(id)?.name || id).join(' → ');
        const tariff = getLineTariffInfo(seg.line.code, seg.line.mode);
        const cardNote = `${tariff.fareFcfa} FCFA · Carte Étudiant ${tariff.studentCardAccepted ? 'OK' : 'Non'} · Carte Liberté OK`;
        return `Étape ${i + 1} — Ligne ${seg.line.code} (${seg.line.name}, ~${seg.durationMin} min, ${cardNote}) :\n  ${stopNames}`;
      })
      .join('\n\n');
    const alightingNote = targetStop
      ? `\n\nArrêt de descente choisi : ${targetStop.name} (${targetStop.commune})\nRepères visuels : ${targetStop.visualCues}`
      : '';
    return `${header}\n${steps}${alightingNote}`;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextSummary());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleSpeakFullPlan = () => {
    const stepsSpeech = route.segments
      .map((seg, idx) => {
        const from = getStopById(seg.fromStopId)?.name || seg.fromStopId;
        const to = getStopById(seg.toStopId)?.name || seg.toStopId;
        return `Étape ${idx + 1} : prenez la ligne ${seg.line.code} depuis ${from} jusqu’à ${to}, soit ${seg.stopIds.length} arrêts en environ ${seg.durationMin} minutes.`;
      })
      .join(' ');
    const targetSpeech = targetStop
      ? ` Votre arrêt de descente est ${targetStop.name}. ${
          prevBeforeAlighting ? `Préparez-vous après ${prevBeforeAlighting.name}. ` : ''
        }Repères visuels : ${targetStop.visualCues}`
      : '';
    onSpeakPlan(`Plan du trajet. ${stepsSpeech}${targetSpeech}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1c1e]/60 p-2 backdrop-blur-sm sm:p-6 print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="route-plan-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-[#e2e2e4] bg-white shadow-2xl dark:border-[#2c2c30] dark:bg-[#18181b] print:max-h-none print:border-0 print:shadow-none">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#e2e2e4] px-5 py-4 dark:border-[#2c2c30]">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4e7a14] dark:text-[#78ac2e]">
              Plan du trajet · Feuille de route SOTRA
            </p>
            <h2 id="route-plan-title" className="mt-0.5 font-display text-lg font-extrabold text-[#1c1c1e] sm:text-xl dark:text-[#f2f2f4]">
              {originStop?.name} → {destinationStop?.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#f3f3f4] text-[#1c1c1e] hover:bg-[#eef5e4] dark:bg-[#1c1c1f] dark:text-[#f2f2f4] dark:hover:bg-[#1f2a12] print:hidden"
            aria-label="Fermer le plan du trajet"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Action Toolbar (Akwaba Bus button shapes) */}
        <div className="flex flex-wrap items-center gap-2.5 border-b border-[#e2e2e4] bg-[#f8f8f8] px-5 py-3 dark:border-[#2c2c30] dark:bg-[#121214] print:hidden">
          <button
            type="button"
            onClick={handleSpeakFullPlan}
            className="sotra-transition inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4e7a14] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4e7a14]/90"
          >
            <Volume2 className="h-4 w-4" />
            Écouter le plan complet
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="sotra-transition inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#4e7a14] bg-white px-4 py-2 text-xs font-semibold text-[#1c1c1e] hover:bg-[#eef5e4] dark:border-[#78ac2e] dark:bg-[#18181b] dark:text-[#f2f2f4] dark:hover:bg-[#1f2a12]"
          >
            {copied ? <Check className="h-4 w-4 text-[#4e7a14] dark:text-[#78ac2e]" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Résumé copié' : 'Copier le résumé'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="sotra-transition inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#e2e2e4] bg-white px-4 py-2 text-xs font-semibold text-[#1c1c1e] hover:bg-[#f3f3f4] dark:border-[#2c2c30] dark:bg-[#18181b] dark:text-[#f2f2f4]"
          >
            <Printer className="h-4 w-4" />
            Imprimer / PDF
          </button>
        </div>

        {/* Scrollable Schematic Plan Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Akwaba Bus Summary Advice Box */}
          <div className="rounded-2xl border-2 border-[#78ac2e] bg-[#eef5e4] p-4 dark:border-[#78ac2e]/80 dark:bg-[#1f2a12]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-display text-xs font-bold uppercase tracking-wider text-[#4e7a14] dark:text-[#78ac2e]">
                  {route.label}
                </p>
                <p className="mt-0.5 font-display text-2xl font-extrabold tabular-nums text-[#1c1c1e] dark:text-[#f2f2f4]">
                  ~{route.totalDurationMin} min
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-lg font-bold tabular-nums text-[#1c1c1e] dark:text-[#f2f2f4]">
                  {route.totalFareFcfa} FCFA
                </p>
                <p className="text-xs text-[#545456] dark:text-[#b4b4b8]">
                  {route.transfersCount === 0
                    ? 'Direct · tarif réseau'
                    : `${route.transfersCount} correspondance${route.transfersCount > 1 ? 's' : ''} · tarif réseau`}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#78ac2e]/30 pt-2.5 text-xs font-semibold">
              <span
                className={`inline-flex items-center gap-1.5 ${
                  routeCards.allStudentPass
                    ? 'text-[#4e7a14] dark:text-[#78ac2e]'
                    : routeCards.anyStudentPass
                    ? 'text-[#b57c00] dark:text-[#f2a900]'
                    : 'text-[#c8321e] dark:text-[#ff6b57]'
                }`}
              >
                {routeCards.allStudentPass ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0" />
                )}
                {routeCards.studentLabel}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#4e7a14] dark:text-[#78ac2e]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {routeCards.liberteLabel}
              </span>
            </div>
          </div>

          {route.difficultyNote && (
            <div className="flex items-start gap-2.5 rounded-2xl border-2 border-[#f2a900] bg-[#f2a900]/15 p-3.5 text-xs text-[#1c1c1e] dark:text-[#f2f2f4]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#c8321e]" />
              <span>{route.difficultyNote}</span>
            </div>
          )}

          {/* Prominent Alighting Assistance & Photo */}
          {guidance && (
            <div className="rounded-2xl border-2 border-[#4b1c8c]/35 bg-[#f7f4fc] p-4 dark:border-[#7c3aed]/50 dark:bg-[#211636]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-xs font-extrabold uppercase tracking-wider text-[#4b1c8c] dark:text-[#d6bcfa]">
                    Assistance de descente · Où descendre exactement ?
                  </p>
                  <h3 className="mt-0.5 font-display text-base font-extrabold text-[#1b1033] dark:text-[#f4f1fa]">
                    {guidance.targetStop.name} ({guidance.targetStop.commune})
                  </h3>
                </div>
                <span className="inline-flex items-center rounded-full bg-[#158a1c] px-3 py-1 text-xs font-bold text-white">
                  {guidance.stopsBeforeCount} arrêt{guidance.stopsBeforeCount > 1 ? 's' : ''} à traverser
                </span>
              </div>

              {guidance.previousStop && (
                <div className="mt-2.5 rounded-xl border border-[#d97706]/50 bg-[#fff7e6] px-3 py-2 text-xs text-[#7c3a00] dark:border-[#f59e0b]/40 dark:bg-[#2e2008] dark:text-[#fde68a]">
                  <strong>Préparez-vous à descendre</strong> immédiatement après l’arrêt{' '}
                  <strong>« {guidance.previousStop.name} »</strong>.
                </div>
              )}

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-5 sm:items-center">
                <div className="sm:col-span-2">
                  <ResilientPhoto
                    photo={guidance.targetStop.photos[0]}
                    stopName={guidance.targetStop.name}
                    commune={guidance.targetStop.commune}
                    aspectClass="aspect-[16/10]"
                  />
                </div>
                <div className="space-y-2 sm:col-span-3">
                  <p className="text-xs leading-relaxed text-[#382d4d] dark:text-[#dcd3ec]">
                    {guidance.targetStop.visualCues}
                  </p>
                  {guidance.targetStop.landmarks.length > 0 && (
                    <p className="text-xs font-semibold text-[#4b1c8c] dark:text-[#c4b5fd]">
                      Repères visibles : {guidance.targetStop.landmarks.join(' · ')}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => onSpeakPlan(guidance.instructionText)}
                    className="sotra-transition inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#4b1c8c] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#3a1570] print:hidden"
                  >
                    <Volume2 className="h-4 w-4" />
                    Écouter la consigne de descente
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step-by-step Transit Schematic */}
          <div className="space-y-6">
            {route.segments.map((seg, segIdx) => {
              const fromStop = getStopById(seg.fromStopId);
              const toStop = getStopById(seg.toStopId);
              const modeLabel =
                seg.line.mode === 'lagunaire'
                  ? 'Bateau-bus lagunaire'
                  : seg.line.mode === 'express'
                  ? 'Ligne Express'
                  : seg.line.mode === 'navette'
                  ? 'Navette Adjamé Forum'
                  : 'Autobus Monbus';

              return (
                <div key={`${seg.line.code}-${segIdx}`} className="space-y-3">
                  {/* Transfer banner before segment 2+ */}
                  {segIdx > 0 && (
                    <div className="flex items-center gap-2 rounded-2xl border-2 border-[#4b1c8c]/40 bg-[#f1ecfa] px-4 py-2.5 text-xs font-semibold text-[#1b1033] dark:border-[#7c3aed]/50 dark:bg-[#261a3d] dark:text-[#f4f1fa]">
                      <Repeat className="h-4 w-4 text-[#4b1c8c] dark:text-[#d6bcfa]" />
                      <span>
                        Correspondance {segIdx} à {fromStop?.name} — Changez pour la Ligne {seg.line.code}
                      </span>
                    </div>
                  )}

                  {/* Segment Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#e2e2e4] bg-[#f8f8f8] px-4 py-3 dark:border-[#2c2c30] dark:bg-[#121214]">
                    <div className="flex items-center gap-3">
                      <span
                        className="relative inline-flex h-9 min-w-11 items-center justify-center rounded-lg px-2.5 font-mono text-sm font-bold text-white"
                        style={{ backgroundColor: seg.line.color }}
                      >
                        {seg.line.code}
                        {route.segments.length > 1 && (
                          <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-[#1c1c1e] text-[10px] font-bold text-white dark:bg-[#f2f2f4] dark:text-[#121214]">
                            {segIdx + 1}
                          </span>
                        )}
                      </span>
                      <div>
                        <p className="font-display text-sm font-bold text-[#1c1c1e] dark:text-[#f2f2f4]">
                          {seg.line.name}
                        </p>
                        <p className="text-xs text-[#545456] dark:text-[#b4b4b8]">
                          {modeLabel} · Direction {toStop?.name} · {seg.stopIds.length} arrêts (~{seg.durationMin} min)
                        </p>
                        {seg.directionLabel && (
                          <p className="mt-0.5 text-[11px] font-semibold text-[#4b1c8c] dark:text-[#c4b5fd]">
                            {seg.directionLabel}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-xs font-bold text-[#1c1c1e] dark:text-[#f2f2f4]">
                        {seg.fareFcfa} FCFA
                      </span>
                      <p className="mt-0.5 text-[11px] font-medium text-[#545456] dark:text-[#b4b4b8]">
                        {getLineTariffInfo(seg.line.code, seg.line.mode).studentCardAccepted
                          ? 'Étudiant ✓ · Liberté ✓'
                          : 'Étudiant ✕ · Liberté ✓'}
                      </p>
                    </div>
                  </div>

                  {/* Linear Vertical Timeline of Stops */}
                  <ol className="relative ml-3 space-y-0 border-l-2 pl-5" style={{ borderColor: seg.line.color }}>
                    {seg.stopIds.map((stopId, idx) => {
                      const stop = getStopById(stopId);
                      if (!stop) return null;
                      const isFirst = idx === 0;
                      const isLast = idx === seg.stopIds.length - 1;
                      const isAlighting = stop.id === targetStop?.id;
                      const isPrevBefore =
                        guidance?.previousStop?.id === stop.id &&
                        !isAlighting &&
                        segIdx === guidance?.segmentIndex;
                      const thumbUrl = stop.photos[0]?.url;

                      return (
                        <li key={`${segIdx}-${stop.id}-${idx}`} className="relative pb-4 last:pb-0">
                          <span
                            className={`absolute -left-[29px] top-2 flex size-5 items-center justify-center rounded-full border-2 border-white font-mono text-[9px] font-bold text-white dark:border-[#18181b] ${
                              isAlighting
                                ? 'bg-[#158a1c] ring-2 ring-[#49e33b]/70'
                                : isPrevBefore
                                ? 'bg-[#d97706] ring-2 ring-[#fbbf24]/60'
                                : isFirst
                                ? 'bg-[#4b1c8c]'
                                : isLast
                                ? 'bg-[#c8321e]'
                                : 'bg-[#6b6280]'
                            }`}
                          >
                            {idx + 1}
                          </span>

                          <div
                            className={`flex flex-col justify-between gap-2.5 rounded-2xl border-2 p-3 sm:flex-row sm:items-center ${
                              isAlighting
                                ? 'border-[#158a1c] bg-[#eaf8e8] dark:border-[#49e33b] dark:bg-[#182e17]'
                                : isPrevBefore
                                ? 'border-[#d97706] bg-[#fff7e6] dark:border-[#f59e0b] dark:bg-[#2e2008]'
                                : 'border-[#e2e2e4] bg-white dark:border-[#2c2c30] dark:bg-[#121214]'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              {thumbUrl && (
                                <img
                                  src={thumbUrl}
                                  alt={stop.name}
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                  className="h-12 w-16 shrink-0 rounded-lg object-cover border border-black/10"
                                />
                              )}
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-display text-sm font-bold text-[#1c1c1e] dark:text-[#f2f2f4]">
                                    {stop.name}
                                  </span>
                                  <span className="text-xs text-[#545456] dark:text-[#b4b4b8]">
                                    · {stop.commune}
                                  </span>
                                  {isFirst && segIdx === 0 && (
                                    <span className="text-xs font-bold text-[#4b1c8c] dark:text-[#d6bcfa]">
                                      · Embarquement
                                    </span>
                                  )}
                                  {isPrevBefore && (
                                    <span className="text-xs font-bold text-[#b45309] dark:text-[#fbbf24]">
                                      · Préparez-vous à descendre !
                                    </span>
                                  )}
                                  {isAlighting && (
                                    <span className="text-xs font-bold text-[#158a1c] dark:text-[#49e33b]">
                                      · Votre descente
                                    </span>
                                  )}
                                </div>

                                <p className="mt-1 flex items-start gap-1.5 text-xs text-[#545456] dark:text-[#b4b4b8]">
                                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                  <span>Repères : {stop.landmarks.slice(0, 2).join(' · ')}</span>
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => onSelectAlightingStop(stop)}
                              className={`sotra-transition inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold print:hidden ${
                                isAlighting
                                  ? 'bg-[#158a1c] text-white'
                                  : 'border-2 border-[#4b1c8c]/40 bg-white text-[#4b1c8c] hover:bg-[#f1ecfa] dark:border-[#7c3aed]/50 dark:bg-[#18181b] dark:text-[#d6bcfa]'
                              }`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              {isAlighting ? 'Descente active' : 'Choisir descente'}
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
