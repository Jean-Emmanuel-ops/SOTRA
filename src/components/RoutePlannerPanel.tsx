import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Check,
  CheckCircle2,
  Clock,
  Crosshair,
  Eye,
  FileText,
  ListOrdered,
  MapPin,
  Mic,
  MicOff,
  Navigation,
  Repeat,
  Search,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { BUS_STOPS, COMMUNES_LIST, POPULAR_TRIPS } from '../data/sotraData';
import { formatDistanceKm, getAlightingGuidance, getStopById, type NearbyStopResult } from '../services/routingEngine';
import type { BusStop, RouteOption, SimulatedBus, UserLocationState } from '../types/sotra';
import { computeBusJourneyEta, findNearestStopOnRoute } from '../utils/busEta';
import { getRouteCardSummary } from '../utils/sotraTariffs';
import { matchStopsByVoiceKeywords, type VoiceMatchResult } from '../utils/voiceStopMatcher';
import { ResilientPhoto } from './ResilientPhoto';

interface StopSpeechRecognitionAlternativeLike {
  transcript: string;
}

interface StopSpeechRecognitionResultLike {
  length: number;
  [index: number]: StopSpeechRecognitionAlternativeLike;
}

interface StopSpeechRecognitionEventLike {
  results: ArrayLike<StopSpeechRecognitionResultLike>;
}

interface StopSpeechRecognitionErrorEventLike {
  error?: string;
}

interface StopSpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: StopSpeechRecognitionEventLike) => void) | null;
  onerror: ((event: StopSpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface RoutePlannerPanelProps {
  originId: string;
  destinationId: string;
  routes: RouteOption[];
  selectedRouteId: string;
  alightingStopId: string;
  userLocation: UserLocationState;
  nearestStops: NearbyStopResult[];
  onRequestLocation: (autoSelectOrigin?: boolean) => void;
  onChangeOrigin: (id: string) => void;
  onChangeDestination: (id: string) => void;
  onSwap: () => void;
  onSelectRoute: (routeId: string) => void;
  onSelectAlightingStop: (stop: BusStop) => void;
  onSpeakRoute: (route: RouteOption) => void;
  onSpeakPrompt?: (text: string) => void;
  onOpenRoutePlan: () => void;
  onOpenSimplifiedTrip?: () => void;
  nextBus?: SimulatedBus | null;
  resultsOnly?: boolean;
  filterNote?: string | null;
  onFollowSegment?: (segmentIndex: number) => void;
  trackedSegmentIndex?: number;
  isFollowingBus?: boolean;
}

interface StopSelectorProps {
  id: string;
  role: 'origin' | 'destination';
  label: string;
  value: string;
  onChange: (id: string) => void;
  onSpeakPrompt?: (text: string) => void;
  rightSlot?: React.ReactNode;
}

export const SearchableStopSelector: React.FC<StopSelectorProps> = ({
  id,
  role,
  label,
  value,
  onChange,
  onSpeakPrompt,
  rightSlot,
}) => {
  const [query, setQuery] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceProposal, setVoiceProposal] = useState<VoiceMatchResult | null>(null);
  const recognitionRef = useRef<StopSpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors when speech recognition is already stopped
      }
    };
  }, []);

  const typedMatchResult = useMemo<VoiceMatchResult | null>(() => {
    const trimmed = query.trim();
    if (!trimmed) return null;
    const directLower = trimmed.toLowerCase();
    const directMatches = BUS_STOPS.filter(
      (s) =>
        s.name.toLowerCase().includes(directLower) ||
        s.commune.toLowerCase().includes(directLower) ||
        s.landmarks.some((l) => l.toLowerCase().includes(directLower))
    );
    const keywordMatch = matchStopsByVoiceKeywords(trimmed, 8);
    const seen = new Set<string>();
    const combined: VoiceMatchResult['matches'] = [];

    for (const m of keywordMatch.matches) {
      seen.add(m.stop.id);
      combined.push(m);
    }
    for (const stop of directMatches) {
      if (!seen.has(stop.id)) {
        seen.add(stop.id);
        combined.push({ stop, score: 25, matchedTerms: [trimmed] });
      }
    }

    return {
      rawTranscript: trimmed,
      keywords: keywordMatch.keywords,
      matches: combined.slice(0, 8),
    };
  }, [query]);

  const handleConfirmStop = (stop: BusStop) => {
    onChange(stop.id);
    setQuery('');
    setVoiceProposal(null);
    setVoiceError(null);
  };

  const handleStartVoiceDictation = () => {
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => StopSpeechRecognitionLike;
      webkitSpeechRecognition?: new () => StopSpeechRecognitionLike;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Rec) {
      setVoiceError(
        'La dictée vocale n’est pas disponible sur ce navigateur. Saisissez vos mots-clés (ex. « je veux aller à bassam » ou « yop figayo ») dans la barre de recherche.'
      );
      return;
    }

    try {
      const recognition = new Rec();
      recognitionRef.current = recognition;
      recognition.lang = 'fr-FR';
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      setVoiceError(null);
      setListening(true);

      recognition.onresult = (event) => {
        const resultList = event.results?.[0];
        const alternatives: string[] = [];
        if (resultList) {
          for (let i = 0; i < resultList.length; i++) {
            const text = resultList[i]?.transcript?.trim();
            if (text) alternatives.push(text);
          }
        }

        const primaryTranscript = alternatives[0] || '';
        if (!primaryTranscript) {
          setVoiceError('Aucun mot compris. Répétez clairement le nom du quartier ou de l’arrêt.');
          return;
        }

        // Compare speech alternatives and keep the richest match set without committing automatically
        let bestResult = matchStopsByVoiceKeywords(primaryTranscript, 8);
        for (const alt of alternatives.slice(1)) {
          const altResult = matchStopsByVoiceKeywords(alt, 8);
          const altTop = altResult.matches[0]?.score ?? 0;
          const bestTop = bestResult.matches[0]?.score ?? 0;
          if (altTop > bestTop) {
            bestResult = {
              ...altResult,
              rawTranscript: primaryTranscript,
            };
          }
        }

        // Never auto-select: always propose candidate stops and ask for user confirmation
        setQuery('');
        setVoiceProposal(bestResult);

        if (onSpeakPrompt) {
          if (bestResult.matches.length > 0) {
            const firstStop = bestResult.matches[0].stop;
            const question =
              role === 'destination'
                ? `Vous avez dit ${bestResult.rawTranscript}. Est-ce vraiment ${firstStop.name} le lieu où vous souhaitez aller ? Veuillez confirmer votre choix à l’écran.`
                : `Vous avez dit ${bestResult.rawTranscript}. Est-ce vraiment ${firstStop.name} votre point de départ ? Veuillez confirmer votre choix à l’écran.`;
            onSpeakPrompt(question);
          } else {
            onSpeakPrompt(
              `Vous avez dit ${bestResult.rawTranscript}, mais aucun arrêt correspondant n’a été trouvé. Essayez un autre mot-clé.`
            );
          }
        }
      };

      recognition.onerror = (err) => {
        setListening(false);
        const code = err?.error;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceError(
            'Accès au microphone refusé. Autorisez le micro dans votre navigateur ou tapez vos mots-clés dans le champ ci-dessus.'
          );
        } else if (code === 'no-speech') {
          setVoiceError('Aucune voix détectée. Appuyez sur Parler et prononcez le nom du lieu.');
        } else {
          setVoiceError(
            'Impossible de capter la dictée vocale. Vous pouvez réessayer ou saisir des mots-clés dans le champ.'
          );
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognition.start();
    } catch {
      setListening(false);
      setVoiceError('Impossible de démarrer le microphone sur cet appareil.');
    }
  };

  const activeProposal = voiceProposal ?? typedMatchResult;
  const isVoiceSource = voiceProposal !== null;
  const confirmationQuestion =
    role === 'destination'
      ? 'Est-ce vraiment ce lieu où vous souhaitez aller ? Confirmez ci-dessous :'
      : 'Est-ce vraiment votre point de départ ? Confirmez ci-dessous :';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          {label}
        </label>
        {rightSlot}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#545456]" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (voiceProposal) setVoiceProposal(null);
              if (voiceError) setVoiceError(null);
            }}
            placeholder="Rechercher un arrêt ou quartier..."
            className="min-h-[44px] w-full rounded-xl border-2 border-[#e2e2e4] bg-white pl-9 pr-3 text-xs text-[#1c1c1e] placeholder:text-[#545456]/70 focus:border-[#4e7a14] focus:outline-none dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#f2f2f4]"
            aria-label={`Rechercher ou dicter un lieu pour ${label}`}
          />
        </div>

        <button
          type="button"
          onClick={handleStartVoiceDictation}
          aria-pressed={listening}
          aria-label={
            listening
              ? `Arrêter la dictée vocale pour ${label}`
              : `Dicter à la voix le lieu pour ${label}`
          }
          className={`sotra-transition inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
            listening
              ? 'border-[#c8321e] bg-[#c8321e] text-white'
              : 'border-[#4e7a14] bg-[#eef5e4] text-[#4e7a14] hover:bg-[#4e7a14] hover:text-white dark:border-[#78ac2e] dark:bg-[#1f2a12] dark:text-[#78ac2e] dark:hover:bg-[#78ac2e] dark:hover:text-[#121214]'
          }`}
        >
          {listening ? <MicOff className="h-4 w-4 shrink-0" /> : <Mic className="h-4 w-4 shrink-0" />}
          <span>{listening ? 'Écoute...' : 'Dicter'}</span>
        </button>
      </div>

      {voiceError && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200">
          {voiceError}
        </p>
      )}

      {activeProposal && (
        <div
          role="region"
          aria-live="polite"
          className="space-y-2.5 rounded-2xl border-2 border-[#78ac2e] bg-[#eef5e4]/80 p-3 dark:border-[#78ac2e]/70 dark:bg-[#1f2a12]/80"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              {isVoiceSource && (
                <p className="text-xs font-semibold text-[#1c1c1e] dark:text-[#f2f2f4]">
                  Vous avez dit : « {activeProposal.rawTranscript} »
                </p>
              )}
              {activeProposal.keywords.length > 0 && (
                <p className="mt-0.5 text-[11px] text-[#545456] dark:text-[#b4b4b8]">
                  Mots-clés retenus : {activeProposal.keywords.join(' · ')}
                </p>
              )}
              <p className="mt-1 text-xs font-bold text-[#4e7a14] dark:text-[#78ac2e]">
                {confirmationQuestion}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setVoiceProposal(null);
                setQuery('');
              }}
              aria-label="Fermer les propositions de lieux"
              className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border border-[#e2e2e4] bg-white text-[#545456] hover:text-[#1c1c1e] dark:border-[#2c2c30] dark:bg-[#121214] dark:text-[#b4b4b8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {activeProposal.matches.length > 0 ? (
            <div className="space-y-1.5">
              {activeProposal.matches.map(({ stop }) => {
                const isSelected = stop.id === value;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => handleConfirmStop(stop)}
                    className={`sotra-transition flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border-2 px-3 py-2 text-left ${
                      isSelected
                        ? 'border-[#4e7a14] bg-[#4e7a14] text-white'
                        : 'border-[#e2e2e4] bg-white text-[#1c1c1e] hover:border-[#4e7a14] dark:border-[#2c2c30] dark:bg-[#121214] dark:text-[#f2f2f4] dark:hover:border-[#78ac2e]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{stop.name}</p>
                      <p
                        className={`truncate text-[11px] ${
                          isSelected ? 'text-white/85' : 'text-[#545456] dark:text-[#b4b4b8]'
                        }`}
                      >
                        {stop.commune} · Lignes {stop.lines.slice(0, 4).join(', ')}
                        {stop.lines.length > 4 ? ` +${stop.lines.length - 4}` : ''}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-bold whitespace-nowrap ${
                        isSelected ? 'text-white' : 'text-[#4e7a14] dark:text-[#78ac2e]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {isSelected ? 'Sélectionné' : 'Confirmer'}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#545456] dark:text-[#b4b4b8]">
              Aucun arrêt SOTRA ne correspond à ces mots-clés. Essayez par exemple « Grand-Bassam »,
              « Yopougon Ficgayo », « Deux Poteaux » ou « CHU Treichville ».
            </p>
          )}

          {isVoiceSource && (
            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleStartVoiceDictation}
                className="sotra-transition inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#4e7a14] bg-white px-3 py-1.5 text-xs font-semibold text-[#4e7a14] hover:bg-[#4e7a14] hover:text-white dark:border-[#78ac2e] dark:bg-[#121214] dark:text-[#78ac2e]"
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Redire à la voix</span>
              </button>
              <button
                type="button"
                onClick={() => setVoiceProposal(null)}
                className="sotra-transition inline-flex min-h-[38px] items-center rounded-xl border border-[#e2e2e4] bg-white px-3 py-1.5 text-xs font-medium text-[#545456] hover:text-[#1c1c1e] dark:border-[#2c2c30] dark:bg-[#121214] dark:text-[#b4b4b8]"
              >
                Annuler
              </button>
            </div>
          )}
        </div>
      )}

      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[46px] w-full rounded-xl border-2 border-[#e2e2e4] bg-[#f8f8f8] px-3 py-2 text-sm text-[#1c1c1e] focus:border-[#4e7a14] focus:outline-none dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#f2f2f4]"
      >
        {COMMUNES_LIST.map((commune) => {
          const groupStops = BUS_STOPS.filter((s) => s.commune === commune);
          if (groupStops.length === 0) return null;
          return (
            <optgroup key={commune} label={`${commune} (${groupStops.length})`}>
              {groupStops.map((stop) => (
                <option key={stop.id} value={stop.id}>
                  {stop.name}
                </option>
              ))}
            </optgroup>
          );
        })}
      </select>
    </div>
  );
};

export const RoutePlannerPanel: React.FC<RoutePlannerPanelProps> = ({
  originId,
  destinationId,
  routes,
  selectedRouteId,
  alightingStopId,
  userLocation,
  nearestStops,
  onRequestLocation,
  onChangeOrigin,
  onChangeDestination,
  onSwap,
  onSelectRoute,
  onSelectAlightingStop,
  onSpeakRoute,
  onSpeakPrompt,
  onOpenRoutePlan,
  onOpenSimplifiedTrip,
  nextBus = null,
  resultsOnly = false,
  filterNote = null,
  onFollowSegment,
  trackedSegmentIndex = 0,
  isFollowingBus = false,
}) => {
  const selectedRoute = routes.find((r) => r.id === selectedRouteId) || routes[0];
  const [resultsTab, setResultsTab] = useState<'options' | 'descente' | 'arrets'>('options');
  const [resultsTabDir, setResultsTabDir] = useState<'next' | 'prev'>('next');
  const switchResultsTab = (next: 'options' | 'descente' | 'arrets') => {
    const order = { options: 0, descente: 1, arrets: 2 };
    setResultsTabDir(order[next] >= order[resultsTab] ? 'next' : 'prev');
    setResultsTab(next);
  };
  const showOptions = !resultsOnly || resultsTab === 'options';
  const showDescente = !resultsOnly || resultsTab === 'descente';
  const showArrets = !resultsOnly || resultsTab === 'arrets';
  const slideCls = resultsTabDir === 'next' ? 'sotra-slide-next' : 'sotra-slide-prev';
  const isLocating = userLocation.status === 'locating';
  const isRefining = userLocation.refining;
  const acc = userLocation.accuracyMeters;

  const precisionHint = (() => {
    if (userLocation.source === 'manual') {
      return 'Position ajustée manuellement (±5 m)';
    }
    if (acc === null) return '';
    const rounded = Math.round(acc);
    if (acc <= 35) return `Précision élevée (±${rounded} m · GPS)`;
    if (acc <= 150) return `Précision bonne (±${rounded} m)`;
    return `Précision approximative (±${rounded} m) — utilisez « Pointer ma rue » sur la carte pour affiner`;
  })();

  return (
    <div className="space-y-4">
      {filterNote && (
        <div className="rounded-2xl border border-[#f2a900]/70 bg-[#f2a900]/15 px-4 py-3 text-xs font-medium text-[#1c1c1e] dark:text-[#f2f2f4]">
          {filterNote}
        </div>
      )}

      {/* Search Card (hidden when rendered on dedicated Results screen) */}
      {!resultsOnly && (
      <div className="rounded-2xl border-2 border-[#e2e2e4] bg-white p-4 sm:p-5 dark:border-[#2c2c30] dark:bg-[#18181b]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-extrabold text-[#1c1c1e] sm:text-lg dark:text-[#f2f2f4]">
            Planifier votre trajet SOTRA
          </h2>
          <span className="font-mono text-xs text-[#545456] dark:text-[#b4b4b8]">
            {BUS_STOPS.length} lieux
          </span>
        </div>

        <div className="mt-3 space-y-3">
          <SearchableStopSelector
            id="origin-select"
            role="origin"
            label="Point de départ"
            value={originId}
            onChange={onChangeOrigin}
            onSpeakPrompt={onSpeakPrompt}
            rightSlot={
              <button
                type="button"
                onClick={() => onRequestLocation(true)}
                disabled={isLocating || isRefining}
                className="sotra-transition inline-flex min-h-[34px] items-center gap-1.5 rounded-full border-2 border-[#4e7a14] bg-white px-3 py-1 text-xs font-semibold text-[#4e7a14] hover:bg-[#eef5e4] disabled:opacity-60 dark:border-[#78ac2e] dark:bg-[#121214] dark:text-[#78ac2e] dark:hover:bg-[#1f2a12]"
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">
                  {isLocating ? 'Localisation...' : isRefining ? 'Affinage GPS...' : 'Utiliser ma position'}
                </span>
              </button>
            }
          />

          {userLocation.status === 'error' && userLocation.errorMessage && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200">
              {userLocation.errorMessage}
            </p>
          )}

          {userLocation.status === 'active' && nearestStops.length > 0 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-2.5 dark:border-blue-900/60 dark:bg-blue-950/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-blue-900 dark:text-blue-300">
                    Arrêts SOTRA les plus proches de votre position :
                  </p>
                  <p className="text-[11px] text-blue-800/90 dark:text-blue-200/80">
                    {isRefining ? 'Affinage GPS en cours...' : precisionHint}
                  </p>
                </div>
                {userLocation.source !== 'manual' && !isRefining && acc !== null && acc > 35 && (
                  <button
                    type="button"
                    onClick={() => onRequestLocation(true)}
                    className="sotra-transition rounded-lg border border-blue-300 bg-white px-2 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-100 dark:border-blue-700 dark:bg-slate-900 dark:text-blue-300"
                  >
                    Affiner GPS
                  </button>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {nearestStops.map(({ stop, distanceKm }) => {
                  const isOrigin = stop.id === originId;
                  return (
                    <button
                      key={stop.id}
                      type="button"
                      onClick={() => onChangeOrigin(stop.id)}
                      className={`sotra-transition min-h-[36px] rounded-full border-2 px-3 py-1 text-left text-xs font-medium ${
                        isOrigin
                          ? 'border-[#4e7a14] bg-[#4e7a14] text-white'
                          : 'border-[#e2e2e4] bg-white text-[#1c1c1e] hover:border-[#4e7a14] dark:border-[#2c2c30] dark:bg-[#121214] dark:text-[#f2f2f4]'
                      }`}
                    >
                      {stop.name}{' '}
                      <span className="font-mono opacity-85">({formatDistanceKm(distanceKm)})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onSwap}
              className="sotra-transition inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e2e2e4] bg-[#f3f3f4] px-3.5 py-1 text-xs font-medium text-[#1c1c1e] hover:bg-[#eef5e4] dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#f2f2f4]"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              Inverser départ et arrivée
            </button>
          </div>

          <SearchableStopSelector
            id="destination-select"
            role="destination"
            label="Destination souhaitée"
            value={destinationId}
            onChange={onChangeDestination}
            onSpeakPrompt={onSpeakPrompt}
          />
        </div>

        {/* Quick popular trips */}
        <div className="mt-3 border-t border-[#e2e2e4] pt-3 dark:border-[#2c2c30]">
          <p className="text-[11px] font-medium text-[#545456] dark:text-[#b4b4b8]">Trajets fréquents :</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {POPULAR_TRIPS.map((trip) => (
              <button
                key={trip.label}
                type="button"
                onClick={() => {
                  onChangeOrigin(trip.fromId);
                  onChangeDestination(trip.toId);
                }}
                className="sotra-transition min-h-[34px] rounded-full border border-[#e2e2e4] bg-[#f3f3f4] px-3 py-1 text-xs font-medium text-[#1c1c1e] hover:border-[#4e7a14] hover:bg-[#eef5e4] dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#f2f2f4] dark:hover:border-[#78ac2e]"
              >
                {trip.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      )}

      {/* Route Proposals (Akwaba Bus "Vos trajets" + "Mon conseil" skeleton) */}
      {originId === destinationId ? (
        <div className="rounded-2xl border-2 border-[#f2a900] bg-[#f2a900]/15 p-4 text-sm text-[#1c1c1e] dark:text-[#f2f2f4]">
          Veuillez sélectionner une destination différente du point de départ.
        </div>
      ) : routes.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#e2e2e4] bg-white p-4 text-sm text-[#545456] dark:border-[#2c2c30] dark:bg-[#18181b] dark:text-[#b4b4b8]">
          Aucun itinéraire direct ou avec correspondance trouvé pour cette paire d’arrêts.
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border-2 border-[#e2e2e4] bg-white p-3.5 sm:space-y-4 sm:p-5 dark:border-[#2c2c30] dark:bg-[#18181b]">
          {/* Sequential Sub-Page Switcher when resultsOnly */}
          {resultsOnly && (
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#f1ecfa] p-1 dark:bg-[#241838]" role="tablist" aria-label="Étapes du trajet">
              {(
                [
                  { id: 'options', label: `Trajets (${routes.length})` },
                  { id: 'descente', label: 'Descente' },
                  { id: 'arrets', label: `Arrêts (${selectedRoute?.allStopIds.length ?? 0})` },
                ] as const
              ).map((tab) => {
                const active = resultsTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchResultsTab(tab.id)}
                    className={`sotra-transition min-h-[36px] rounded-lg px-2 py-1 text-[11px] font-bold whitespace-nowrap ${
                      active
                        ? 'bg-[#4b1c8c] text-white shadow-sm'
                        : 'text-[#4b1c8c] hover:bg-white/60 dark:text-[#d6bcfa] dark:hover:bg-white/10'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          {showOptions && (
            <div key={`tab-options-${resultsTab}`} className={`space-y-3 ${resultsOnly ? slideCls : ''}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-extrabold text-[#1c1c1e] dark:text-[#f2f2f4]">
              Vos trajets ({routes.length})
            </h3>
            <span className="text-xs font-medium text-[#545456] dark:text-[#b4b4b8]">
              Sélectionnez une option
            </span>
          </div>

          {!resultsOnly && userLocation.coords && selectedRoute && (() => {
            const nearestOnRoute = findNearestStopOnRoute(userLocation.coords, selectedRoute);
            if (!nearestOnRoute) return null;
            return (
              <div className="rounded-2xl border-2 border-[#4b1c8c]/25 bg-[#f7f4fc] p-3 dark:border-[#7c3aed]/40 dark:bg-[#211636]">
                <div className="flex items-start gap-3">
                  <div className="w-24 shrink-0 overflow-hidden rounded-xl border border-black/10 sm:w-28">
                    <ResilientPhoto
                      photo={nearestOnRoute.stop.photos[0]}
                      stopName={nearestOnRoute.stop.name}
                      commune={nearestOnRoute.stop.commune}
                      aspectClass="aspect-[4/3]"
                      showCredit={false}
                      onExpand={() => onSelectAlightingStop(nearestOnRoute.stop)}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4b1c8c] dark:text-[#d6bcfa]">
                      <MapPin className="h-3 w-3 shrink-0" />
                      Arrêt le plus proche sur votre trajet
                    </p>
                    <p className="mt-0.5 truncate font-display text-sm font-extrabold text-[#1b1033] dark:text-[#f4f1fa]">
                      {nearestOnRoute.stop.name}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#544b66] dark:text-[#c4b5fd]">
                      À {formatDistanceKm(nearestOnRoute.distanceKm)} (~{nearestOnRoute.walkMinutes} min à pied)
                      {nearestOnRoute.lineCode ? ` · Ligne ${nearestOnRoute.lineCode}` : ''}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {!nearestOnRoute.isFirstOnRoute && nearestOnRoute.stop.id !== originId && (
                        <button
                          type="button"
                          onClick={() => onChangeOrigin(nearestOnRoute.stop.id)}
                          className="sotra-transition inline-flex min-h-[30px] items-center rounded-full bg-[#158a1c] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#117317]"
                        >
                          Départ ici
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectAlightingStop(nearestOnRoute.stop)}
                        className="sotra-transition inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[#4b1c8c]/35 bg-white px-2.5 py-1 text-[11px] font-bold text-[#4b1c8c] hover:bg-[#f1ecfa] dark:border-[#7c3aed]/40 dark:bg-[#1a1229] dark:text-[#d6bcfa]"
                      >
                        <Eye className="h-3 w-3" />
                        Photo &amp; détails
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {selectedRoute && (() => {
            const adviceCards = getRouteCardSummary(selectedRoute.segments);
            const liveEta = nextBus
              ? computeBusJourneyEta(nextBus, selectedRoute, originId, destinationId, userLocation.coords)
              : null;
            return (
              <div className="rounded-2xl border-2 border-[#78ac2e] bg-[#eef5e4] p-3.5 dark:border-[#78ac2e]/80 dark:bg-[#1f2a12]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display text-xs font-bold uppercase tracking-wider text-[#4e7a14] dark:text-[#78ac2e]">
                    Mon conseil
                  </p>
                  {liveEta && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#158a1c] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      <Clock className="h-3 w-3 shrink-0" />
                      {liveEta.isApproachingUser
                        ? 'Bus presque arrivé !'
                        : `Bus ~${liveEta.etaToUserMin} min → arrivée ~${liveEta.etaToDestinationMin} min`}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#1c1c1e] dark:text-[#f2f2f4]">
                  Option recommandée : <strong>{selectedRoute.label}</strong> (~{selectedRoute.totalDurationMin} min ·{' '}
                  {selectedRoute.totalFareFcfa} FCFA).{' '}
                  {adviceCards.allStudentPass
                    ? 'Carte Étudiant et Carte Liberté acceptées sur tout le trajet.'
                    : adviceCards.anyStudentPass
                    ? `${adviceCards.studentLabel} · ${adviceCards.liberteLabel}.`
                    : 'Carte Liberté acceptée · Carte Étudiant non valable sur les lignes 600 et plus.'}
                </p>
              </div>
            );
          })()}

          <div className="space-y-2.5" role="radiogroup" aria-label="Options de trajet">
            {routes.map((route) => {
              const active = selectedRoute?.id === route.id;
              const cards = getRouteCardSummary(route.segments);
              return (
                <button
                  key={route.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectRoute(route.id)}
                  className={`sotra-transition w-full rounded-2xl border-2 p-3.5 text-left ${
                    active
                      ? 'border-[#4e7a14] bg-[#eef5e4]/55 dark:border-[#78ac2e] dark:bg-[#1f2a12]/60'
                      : 'border-[#e2e2e4] bg-white hover:border-[#1c1c1e]/30 dark:border-[#2c2c30] dark:bg-[#121214] dark:hover:border-[#f2f2f4]/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-lg font-extrabold tabular-nums text-[#1c1c1e] dark:text-[#f2f2f4]">
                        ~{route.totalDurationMin} min
                      </p>
                      <p className="text-xs font-medium text-[#545456] dark:text-[#b4b4b8]">
                        {route.label}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-bold tabular-nums text-[#1c1c1e] dark:text-[#f2f2f4]">
                        {route.totalFareFcfa} FCFA
                      </p>
                      <p className="text-[11px] text-[#545456] dark:text-[#b4b4b8]">tarif réseau</p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {route.segments.map((seg, idx) => (
                        <React.Fragment key={`${seg.line.code}-${idx}`}>
                          {idx > 0 && <span className="text-xs font-bold text-[#545456]">→</span>}
                          <span
                            className="relative inline-flex h-8 min-w-10 items-center justify-center rounded-lg px-2.5 font-mono text-sm font-bold tabular-nums text-white"
                            style={{ backgroundColor: seg.line.color }}
                          >
                            {seg.line.code}
                            {route.segments.length > 1 && (
                              <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-[#1c1c1e] text-[10px] font-bold text-white dark:bg-[#f2f2f4] dark:text-[#121214]">
                                {idx + 1}
                              </span>
                            )}
                          </span>
                        </React.Fragment>
                      ))}
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#545456] dark:text-[#b4b4b8]">
                      <Repeat className="h-3.5 w-3.5" />
                      {route.transfersCount === 0
                        ? 'Direct'
                        : `${route.transfersCount} correspondance${route.transfersCount > 1 ? 's' : ''}`}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        cards.allStudentPass
                          ? 'text-[#4e7a14] dark:text-[#78ac2e]'
                          : cards.anyStudentPass
                          ? 'text-[#b57c00] dark:text-[#f2a900]'
                          : 'text-[#c8321e] dark:text-[#ff6b57]'
                      }`}
                    >
                      {cards.allStudentPass ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 shrink-0" />
                      )}
                      {cards.studentLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#4e7a14] dark:text-[#78ac2e]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      {cards.liberteLabel}
                    </span>
                  </div>

                  {route.difficultyNote && (
                    <p className="mt-2 flex items-start gap-1.5 text-[11px] text-[#c8321e] dark:text-[#f2a900]">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{route.difficultyNote}</span>
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {selectedRoute && (
            <div className="space-y-2 pt-1">
              {onOpenSimplifiedTrip && (
                <button
                  type="button"
                  onClick={onOpenSimplifiedTrip}
                  className="sotra-transition inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#4b1c8c] px-4 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-[#3c1573]"
                >
                  <ListOrdered className="h-4 w-4 text-[#49e33b]" />
                  <span>Trajet simplifié étape par étape</span>
                </button>
              )}
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={onOpenRoutePlan}
                  className="sotra-transition inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#4e7a14] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4e7a14]/90"
                >
                  <FileText className="h-4 w-4" />
                  <span className="whitespace-nowrap">Consulter le plan du trajet</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSpeakRoute(selectedRoute)}
                  className="sotra-transition inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border-2 border-[#4e7a14] bg-white px-4 py-2 text-sm font-semibold text-[#1c1c1e] hover:bg-[#eef5e4] dark:border-[#78ac2e] dark:bg-[#121214] dark:text-[#f2f2f4] dark:hover:bg-[#1f2a12]"
                >
                  <Volume2 className="h-4 w-4 text-[#4e7a14] dark:text-[#78ac2e]" />
                  <span className="whitespace-nowrap">Lire</span>
                </button>
              </div>
            </div>
          )}
            </div>
          )}

          {/* TAB 2: Descente + Nearest Stop on Route */}
          {showDescente && (
            <div key={`tab-descente-${resultsTab}`} className={`space-y-3 ${resultsOnly ? slideCls : ''}`}>
              {resultsOnly && userLocation.coords && selectedRoute && (() => {
                const nearestOnRoute = findNearestStopOnRoute(userLocation.coords, selectedRoute);
                if (!nearestOnRoute) return null;
                return (
                  <div className="rounded-2xl border-2 border-[#4b1c8c]/25 bg-[#f7f4fc] p-3 dark:border-[#7c3aed]/40 dark:bg-[#211636]">
                    <div className="flex items-start gap-3">
                      <div className="w-24 shrink-0 overflow-hidden rounded-xl border border-black/10 sm:w-28">
                        <ResilientPhoto
                          photo={nearestOnRoute.stop.photos[0]}
                          stopName={nearestOnRoute.stop.name}
                          commune={nearestOnRoute.stop.commune}
                          aspectClass="aspect-[4/3]"
                          showCredit={false}
                          onExpand={() => onSelectAlightingStop(nearestOnRoute.stop)}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4b1c8c] dark:text-[#d6bcfa]">
                          <MapPin className="h-3 w-3 shrink-0" />
                          Arrêt le plus proche sur votre trajet
                        </p>
                        <p className="mt-0.5 truncate font-display text-sm font-extrabold text-[#1b1033] dark:text-[#f4f1fa]">
                          {nearestOnRoute.stop.name}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-[#544b66] dark:text-[#c4b5fd]">
                          À {formatDistanceKm(nearestOnRoute.distanceKm)} (~{nearestOnRoute.walkMinutes} min à pied)
                          {nearestOnRoute.lineCode ? ` · Ligne ${nearestOnRoute.lineCode}` : ''}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {!nearestOnRoute.isFirstOnRoute && nearestOnRoute.stop.id !== originId && (
                            <button
                              type="button"
                              onClick={() => onChangeOrigin(nearestOnRoute.stop.id)}
                              className="sotra-transition inline-flex min-h-[30px] items-center rounded-full bg-[#158a1c] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#117317]"
                            >
                              Départ ici
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectAlightingStop(nearestOnRoute.stop)}
                            className="sotra-transition inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[#4b1c8c]/35 bg-white px-2.5 py-1 text-[11px] font-bold text-[#4b1c8c] hover:bg-[#f1ecfa] dark:border-[#7c3aed]/40 dark:bg-[#1a1229] dark:text-[#d6bcfa]"
                          >
                            <Eye className="h-3 w-3" />
                            Photo &amp; détails
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

          {/* Smart Alighting Assistance Card ("Où descendre exactement") */}
          {selectedRoute && (() => {
            const guidance = getAlightingGuidance(selectedRoute, alightingStopId);
            if (!guidance) return null;

            return (
              <div className="rounded-2xl border-2 border-[#4b1c8c]/35 bg-[#f7f4fc] p-4 dark:border-[#7c3aed]/50 dark:bg-[#211636]">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-[11px] font-extrabold uppercase tracking-wider text-[#4b1c8c] dark:text-[#d6bcfa]">
                      Assistance de descente · Ligne {guidance.segment.line.code}
                    </p>
                    <h4 className="mt-0.5 font-display text-sm font-extrabold text-[#1b1033] sm:text-base dark:text-[#f4f1fa]">
                      Descendez à : {guidance.targetStop.name}
                    </h4>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-[#158a1c] px-2.5 py-1 text-[11px] font-bold text-white">
                    {guidance.stopsBeforeCount} arrêt{guidance.stopsBeforeCount > 1 ? 's' : ''} avant
                  </span>
                </div>

                {guidance.previousStop && (
                  <div className="mt-2.5 rounded-xl border border-[#d97706]/40 bg-[#fff7e6] px-3 py-2 text-xs text-[#7c3a00] dark:border-[#f59e0b]/40 dark:bg-[#2e2008] dark:text-[#fde68a]">
                    <strong>Repère clé :</strong> préparez-vous juste après l’arrêt{' '}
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
                      showCredit={false}
                      onExpand={() => onSelectAlightingStop(guidance.targetStop)}
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-3">
                    <p className="text-xs leading-relaxed text-[#382d4d] dark:text-[#dcd3ec]">
                      {guidance.targetStop.visualCues}
                    </p>
                    {guidance.targetStop.landmarks.length > 0 && (
                      <p className="text-[11px] font-semibold text-[#4b1c8c] dark:text-[#c4b5fd]">
                        Repères : {guidance.targetStop.landmarks.slice(0, 3).join(' · ')}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {onSpeakPrompt && (
                        <button
                          type="button"
                          onClick={() => onSpeakPrompt(guidance.instructionText)}
                          className="sotra-transition inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#4b1c8c] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#3a1570]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Écouter où descendre
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectAlightingStop(guidance.targetStop)}
                        className="sotra-transition inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#4b1c8c]/40 bg-white px-3 py-1.5 text-[11px] font-bold text-[#4b1c8c] hover:bg-[#f1ecfa] dark:border-[#7c3aed]/50 dark:bg-[#1a1229] dark:text-[#d6bcfa]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Fiche &amp; photo
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
            </div>
          )}

          {/* TAB 3: Interactive Stop List for Selected Route */}
          {showArrets && selectedRoute && (() => {
            const guidance = getAlightingGuidance(selectedRoute, alightingStopId);
            const prevStopId = guidance?.previousStop?.id;

            return (
            <div key={`tab-arrets-${resultsTab}`} className={`${resultsOnly ? `${slideCls} max-h-[56dvh] overflow-y-auto pr-1` : 'border-t border-[#e2e2e4] pt-4 dark:border-[#2c2c30]'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#545456] dark:text-[#b4b4b8]">
                  Arrêts traversés avant votre arrivée ({selectedRoute.allStopIds.length})
                </h4>
                <button
                  type="button"
                  onClick={onOpenRoutePlan}
                  className="text-xs font-semibold text-[#4e7a14] hover:underline dark:text-[#78ac2e]"
                >
                  Ouvrir la fiche plan →
                </button>
              </div>

              <div className="mt-2.5 space-y-3">
                {selectedRoute.segments.map((seg, segIndex) => {
                  const isThisTracked = isFollowingBus && trackedSegmentIndex === segIndex;
                  const transferStop = segIndex > 0 ? getStopById(seg.fromStopId) : undefined;
                  const prevSeg = segIndex > 0 ? selectedRoute.segments[segIndex - 1] : undefined;

                  return (
                    <div key={`${seg.line.code}-${segIndex}`} className="space-y-1.5">
                      {segIndex > 0 && (
                        <div className="flex items-center gap-2.5 rounded-xl border border-[#4b1c8c]/25 bg-[#f1ecfa] px-3 py-2 text-xs dark:border-[#7c3aed]/40 dark:bg-[#261a3d]">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#4b1c8c] font-display text-[11px] font-extrabold text-white">
                            {segIndex}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-[#4b1c8c] dark:text-[#d6bcfa]">
                              Correspondance {segIndex} · {transferStop?.name || seg.fromStopId}
                            </p>
                            <p className="text-[11px] text-[#544b66] dark:text-[#b9b0cb]">
                              Descendre de Ligne {prevSeg?.line.code} → Monter sur Ligne {seg.line.code}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="min-w-0">
                          <div className="flex min-w-0 items-center gap-2 text-xs font-bold text-[#1b1033] dark:text-[#f4f1fa]">
                            <span
                              className="flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-white"
                              style={{ backgroundColor: seg.line.color }}
                            >
                              {segIndex + 1}
                            </span>
                            <span className="truncate">
                              Ligne {seg.line.code} · {seg.line.name} ({seg.durationMin} min)
                            </span>
                          </div>
                          {seg.directionLabel && (
                            <p className="mt-0.5 pl-7 text-[11px] font-medium text-[#544b66] dark:text-[#b9b0cb]">
                              {seg.directionLabel}
                            </p>
                          )}
                        </div>

                        {onFollowSegment && (
                          <button
                            type="button"
                            onClick={() => onFollowSegment(segIndex)}
                            className={`sotra-transition inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
                              isThisTracked
                                ? 'bg-[#158a1c] text-white'
                                : 'bg-[#eaf8e8] text-[#158a1c] hover:bg-[#158a1c] hover:text-white dark:bg-[#182e17] dark:text-[#49e33b]'
                            }`}
                          >
                            <Navigation className="h-3 w-3" />
                            <span>{isThisTracked ? 'Suivi actif' : `Suivre ${seg.line.code}`}</span>
                          </button>
                        )}
                      </div>

                    {seg.stopIds.map((stopId, idx) => {
                      const stop = getStopById(stopId);
                      if (!stop) return null;
                      const isAlighting = stop.id === alightingStopId;
                      const isPrevBeforeAlighting =
                        prevStopId === stop.id && !isAlighting && segIndex === guidance?.segmentIndex;
                      const isStart = segIndex === 0 && idx === 0;
                      const isEnd =
                        segIndex === selectedRoute.segments.length - 1 &&
                        idx === seg.stopIds.length - 1;
                      const thumbUrl = stop.photos[0]?.url;

                      return (
                        <button
                          key={`${seg.line.code}-${stop.id}-${idx}`}
                          type="button"
                          onClick={() => onSelectAlightingStop(stop)}
                          className={`sotra-transition flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border-2 px-2.5 py-1.5 text-left text-xs ${
                            isAlighting
                              ? 'border-[#158a1c] bg-[#eaf8e8] font-semibold text-[#1b1033] dark:border-[#49e33b] dark:bg-[#182e17] dark:text-[#f4f1fa]'
                              : isPrevBeforeAlighting
                              ? 'border-[#d97706] bg-[#fff7e6] font-semibold text-[#7c3a00] dark:border-[#f59e0b] dark:bg-[#2e2008] dark:text-[#fde68a]'
                              : 'border-[#e2e2e4] bg-[#f8f8f8] text-[#1c1c1e] hover:border-[#4b1c8c]/40 dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#f2f2f4]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold text-white ${
                                isAlighting
                                  ? 'bg-[#158a1c]'
                                  : isPrevBeforeAlighting
                                  ? 'bg-[#d97706]'
                                  : isStart
                                  ? 'bg-[#4b1c8c]'
                                  : isEnd
                                  ? 'bg-[#c8321e]'
                                  : 'bg-[#6b6280]'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            {thumbUrl && (
                              <img
                                src={thumbUrl}
                                alt=""
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="h-8 w-10 shrink-0 rounded-md object-cover border border-black/10"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="truncate leading-tight">{stop.name}</p>
                              {isPrevBeforeAlighting && (
                                <p className="text-[10px] font-bold text-[#b45309] dark:text-[#fbbf24]">
                                  Préparez-vous à descendre juste après !
                                </p>
                              )}
                              {isAlighting && (
                                <p className="text-[10px] font-bold text-[#158a1c] dark:text-[#49e33b]">
                                  Votre lieu de descente
                                </p>
                              )}
                              {isStart && !isAlighting && (
                                <p className="text-[10px] font-medium text-[#4b1c8c] dark:text-[#c4b5fd]">
                                  Départ
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#4b1c8c] dark:text-[#d6bcfa]">
                            <Eye className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">{isAlighting ? 'Descente' : 'Photo'}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  );
                })}
              </div>
            </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};
