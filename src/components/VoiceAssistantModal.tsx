import React, { useEffect, useRef, useState } from 'react';
import { Check, HelpCircle, Mic, MicOff, Square, Volume2, X } from 'lucide-react';
import { getNeighborStops, getStopById } from '../services/routingEngine';
import type { BusStop, RouteOption } from '../types/sotra';
import { matchStopsByVoiceKeywords, type VoiceMatchResult } from '../utils/voiceStopMatcher';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRoute?: RouteOption;
  alightingStop?: BusStop;
  autoAnnounce: boolean;
  onToggleAutoAnnounce: () => void;
  lastSpokenText: string;
  onSpeak: (text: string, rate?: number) => void;
  onStopSpeaking: () => void;
  onConfirmOrigin?: (stopId: string) => void;
  onConfirmDestination?: (stopId: string) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  selectedRoute,
  alightingStop,
  autoAnnounce,
  onToggleAutoAnnounce,
  lastSpokenText,
  onSpeak,
  onStopSpeaking,
  onConfirmOrigin,
  onConfirmDestination,
}) => {
  const [speechRate, setSpeechRate] = useState(0.95);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [voicePlaceProposal, setVoicePlaceProposal] = useState<VoiceMatchResult | null>(null);
  const [confirmedNotice, setConfirmedNotice] = useState('');
  const [speechSupported] = useState(() => typeof window !== 'undefined' && 'speechSynthesis' in window);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors on unmount
      }
    };
  }, []);

  if (!isOpen) return null;

  const buildWhereToGetOffAnswer = (): string => {
    const target =
      alightingStop ||
      (selectedRoute
        ? getStopById(selectedRoute.allStopIds[selectedRoute.allStopIds.length - 1])
        : undefined);

    if (!target) {
      return 'Aucun arrêt de descente n’est encore sélectionné. Choisissez votre destination dans le planificateur d’itinéraire pour que je vous indique exactement où descendre.';
    }

    const lineCode = selectedRoute?.segments[0]?.line.code || target.lines[0];
    const { prev } = getNeighborStops(target.id, lineCode);
    const landmarksText = target.landmarks.slice(0, 2).join(' et ');

    return `Vous devez descendre à l’arrêt ${target.name}, dans la commune de ${target.commune}. ${
      prev ? `Préparez-vous juste après l’arrêt précédent : ${prev.name}. ` : ''
    }Pour le reconnaître facilement : ${target.visualCues} Repères à proximité : ${landmarksText}.`;
  };

  const buildRouteInstructionText = (): string => {
    if (!selectedRoute || selectedRoute.segments.length === 0) {
      return 'Sélectionnez d’abord un point de départ et une destination afin que je lise vos instructions de trajet.';
    }
    const parts = selectedRoute.segments.map((seg, idx) => {
      const from = getStopById(seg.fromStopId)?.name || seg.fromStopId;
      const to = getStopById(seg.toStopId)?.name || seg.toStopId;
      const prefix = idx === 0 ? 'Prenez d’abord' : 'Ensuite, prenez la correspondance avec';
      return `${prefix} la ligne ${seg.line.code} depuis ${from} jusqu’à ${to} (environ ${seg.durationMin} minutes, ${seg.stopIds.length} arrêts).`;
    });
    return `${selectedRoute.label}. ${parts.join(' ')} Durée totale estimée : ${selectedRoute.totalDurationMin} minutes.`;
  };

  const buildNextStopsAnnouncement = (): string => {
    if (!selectedRoute || selectedRoute.allStopIds.length < 2) {
      return 'Aucun trajet actif pour annoncer les prochains arrêts.';
    }
    const names = selectedRoute.allStopIds
      .slice(0, 5)
      .map((id) => getStopById(id)?.name)
      .filter(Boolean)
      .join(', puis ');
    return `Prochains arrêts sur votre parcours : ${names}.`;
  };

  const handleVoiceCommand = () => {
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
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      const fallback =
        'La reconnaissance vocale directe n’est pas prise en charge par ce navigateur. Utilisez les boutons ci-dessous ou la barre de recherche du planificateur.';
      setTranscript(fallback);
      onSpeak(fallback, speechRate);
      return;
    }

    const recognition = new Rec();
    recognitionRef.current = recognition;
    recognition.lang = 'fr-FR';
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;
    setConfirmedNotice('');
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

      const heard = alternatives[0] || '';
      setTranscript(`Vous avez dit : « ${heard} »`);
      const lower = heard.toLowerCase();

      if (lower.includes('descendre') || lower.includes('repère') || lower.includes('où suis')) {
        setVoicePlaceProposal(null);
        onSpeak(buildWhereToGetOffAnswer(), speechRate);
        return;
      }
      if (lower.includes('prochain')) {
        setVoicePlaceProposal(null);
        onSpeak(buildNextStopsAnnouncement(), speechRate);
        return;
      }
      if (lower.includes('itinéraire') || lower.includes('lire le trajet')) {
        setVoicePlaceProposal(null);
        onSpeak(buildRouteInstructionText(), speechRate);
        return;
      }

      // Extract keywords and find all matching places without selecting directly
      let bestMatch = matchStopsByVoiceKeywords(heard, 6);
      for (const alt of alternatives.slice(1)) {
        const altMatch = matchStopsByVoiceKeywords(alt, 6);
        if ((altMatch.matches[0]?.score ?? 0) > (bestMatch.matches[0]?.score ?? 0)) {
          bestMatch = { ...altMatch, rawTranscript: heard };
        }
      }

      if (bestMatch.matches.length > 0 && (onConfirmDestination || onConfirmOrigin)) {
        setVoicePlaceProposal(bestMatch);
        const topStop = bestMatch.matches[0].stop;
        onSpeak(
          `Vous avez dit ${heard}. Est-ce vraiment ${topStop.name} le lieu où vous souhaitez aller ? Confirmez votre choix parmi les lieux proposés à l’écran.`,
          speechRate
        );
      } else {
        setVoicePlaceProposal(bestMatch.keywords.length > 0 ? bestMatch : null);
        onSpeak(
          bestMatch.keywords.length > 0
            ? `Aucun lieu SOTRA exact trouvé pour ${heard}. Essayez un autre mot-clé.`
            : buildRouteInstructionText(),
          speechRate
        );
      }
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  };

  const handleConfirmPlace = (stop: BusStop, target: 'origin' | 'destination') => {
    if (target === 'destination' && onConfirmDestination) {
      onConfirmDestination(stop.id);
      const msg = `Destination confirmée : ${stop.name} (${stop.commune}).`;
      setConfirmedNotice(msg);
      onSpeak(msg, speechRate);
    } else if (target === 'origin' && onConfirmOrigin) {
      onConfirmOrigin(stop.id);
      const msg = `Point de départ confirmé : ${stop.name} (${stop.commune}).`;
      setConfirmedNotice(msg);
      onSpeak(msg, speechRate);
    }
    setVoicePlaceProposal(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1c1c1e]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border-2 border-[#e2e2e4] bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6 dark:border-[#2c2c30] dark:bg-[#18181b]">
        <div className="flex items-start justify-between gap-4 border-b border-[#e2e2e4] pb-4 dark:border-[#2c2c30]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4e7a14] dark:text-[#78ac2e]">
              Accessibilité &amp; guidage embarqué
            </p>
            <h2 id="voice-modal-title" className="mt-0.5 font-display text-xl font-bold text-[#1c1c1e] dark:text-[#f2f2f4]">
              Assistant vocal MySotra
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-10 items-center justify-center rounded-full bg-[#f3f3f4] text-[#545456] hover:bg-[#e2e2e4] dark:bg-[#1c1c1f] dark:text-[#b4b4b8] dark:hover:bg-[#2c2c30]"
            aria-label="Fermer l’assistant vocal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Highlighted "Where do I get off?" Button */}
        <div className="mt-4 space-y-3">
          <button
            type="button"
            onClick={() => onSpeak(buildWhereToGetOffAnswer(), speechRate)}
            className="sotra-transition flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#4e7a14] px-4 py-3 font-display text-base font-bold text-white hover:bg-[#4e7a14]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78ac2e]"
          >
            <HelpCircle className="h-5 w-5 shrink-0" />
            <span>Où dois-je descendre ?</span>
          </button>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onSpeak(buildRouteInstructionText(), speechRate)}
              className="sotra-transition flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#4e7a14] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#4e7a14]/90"
            >
              <Volume2 className="h-4 w-4" />
              <span>Lire l’itinéraire</span>
            </button>

            <button
              type="button"
              onClick={() => onSpeak(buildNextStopsAnnouncement(), speechRate)}
              className="sotra-transition flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-[#4e7a14] bg-white px-3 py-2.5 text-sm font-semibold text-[#1c1c1e] hover:bg-[#eef5e4] dark:border-[#78ac2e] dark:bg-[#121214] dark:text-[#f2f2f4] dark:hover:bg-[#1f2a12]"
            >
              <Volume2 className="h-4 w-4 text-[#4e7a14] dark:text-[#78ac2e]" />
              <span>Annoncer prochains arrêts</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleVoiceCommand}
              className={`sotra-transition flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-xs font-semibold ${
                listening
                  ? 'border-[#c8321e] bg-[#c8321e] text-white'
                  : 'border-[#e2e2e4] bg-[#f8f8f8] text-[#1c1c1e] hover:border-[#4e7a14] hover:bg-[#eef5e4] dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#f2f2f4]'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-[#4e7a14] dark:text-[#78ac2e]" />}
              <span>{listening ? 'Écoute en cours...' : 'Dicter un lieu ou poser une question'}</span>
            </button>

            <button
              type="button"
              onClick={onStopSpeaking}
              className="sotra-transition inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border-2 border-[#e2e2e4] bg-white px-3.5 py-2 text-xs font-semibold text-[#545456] hover:border-[#c8321e] hover:text-[#c8321e] dark:border-[#2c2c30] dark:bg-[#121214] dark:text-[#b4b4b8]"
            >
              <Square className="h-3.5 w-3.5" />
              Arrêter la lecture
            </button>
          </div>
        </div>

        {/* Voice Keyword Place Proposal & Explicit Confirmation */}
        {voicePlaceProposal && (
          <div className="mt-4 space-y-2.5 rounded-2xl border-2 border-[#4e7a14] bg-[#eef5e4]/80 p-3.5 dark:border-[#78ac2e] dark:bg-[#1f2a12]/80">
            <div className="flex items-start justify-between gap-2">
              <div>
                {voicePlaceProposal.keywords.length > 0 && (
                  <p className="text-[11px] text-[#545456] dark:text-[#b4b4b8]">
                    Mots-clés détectés : {voicePlaceProposal.keywords.join(' · ')}
                  </p>
                )}
                <p className="mt-0.5 text-xs font-bold text-[#4e7a14] dark:text-[#78ac2e]">
                  Est-ce vraiment ce lieu où vous souhaitez aller ? Confirmez ci-dessous :
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVoicePlaceProposal(null)}
                aria-label="Fermer les propositions vocales"
                className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-[#e2e2e4] bg-white text-[#545456] dark:border-[#2c2c30] dark:bg-[#121214] dark:text-[#b4b4b8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {voicePlaceProposal.matches.length > 0 ? (
              <div className="space-y-2">
                {voicePlaceProposal.matches.map(({ stop }) => (
                  <div
                    key={stop.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-[#e2e2e4] bg-white p-2.5 sm:flex-row sm:items-center dark:border-[#2c2c30] dark:bg-[#121214]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#1c1c1e] dark:text-[#f2f2f4]">
                        {stop.name}
                      </p>
                      <p className="truncate text-[11px] text-[#545456] dark:text-[#b4b4b8]">
                        {stop.commune} · Lignes {stop.lines.slice(0, 4).join(', ')}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {onConfirmOrigin && (
                        <button
                          type="button"
                          onClick={() => handleConfirmPlace(stop, 'origin')}
                          className="sotra-transition inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#e2e2e4] bg-[#f8f8f8] px-2.5 py-1.5 text-[11px] font-semibold text-[#1c1c1e] hover:border-[#4e7a14] dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#f2f2f4]"
                        >
                          Départ
                        </button>
                      )}
                      {onConfirmDestination && (
                        <button
                          type="button"
                          onClick={() => handleConfirmPlace(stop, 'destination')}
                          className="sotra-transition inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#4e7a14] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#4e7a14]/90"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Aller ici
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#545456] dark:text-[#b4b4b8]">
                Aucun lieu trouvé pour ces mots-clés. Réessayez avec le nom d’un quartier ou d’un arrêt.
              </p>
            )}
          </div>
        )}

        {confirmedNotice && (
          <p className="mt-3 rounded-xl border border-[#78ac2e] bg-[#eef5e4] px-3 py-2 text-xs font-semibold text-[#4e7a14] dark:bg-[#1f2a12] dark:text-[#78ac2e]">
            {confirmedNotice}
          </p>
        )}

        {/* Spoken Answer Display (for accessibility / noisy buses) */}
        <div className="mt-4 rounded-2xl border-2 border-[#78ac2e]/50 bg-[#eef5e4]/60 p-3.5 dark:border-[#78ac2e]/40 dark:bg-[#1f2a12]/60">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4e7a14] dark:text-[#78ac2e]">
            Réponse vocale &amp; transcription lisible
          </p>
          {transcript && <p className="mt-1 text-xs italic text-[#4e7a14] dark:text-[#78ac2e]">{transcript}</p>}
          <p className="mt-1.5 text-sm leading-relaxed text-[#1c1c1e] dark:text-[#f2f2f4]">
            {lastSpokenText || buildWhereToGetOffAnswer()}
          </p>
          {!speechSupported && (
            <p className="mt-2 text-xs text-[#b57c00] dark:text-[#f2a900]">
              Synthèse vocale indisponible sur ce navigateur — affichage texte activé.
            </p>
          )}
        </div>

        {/* Accessibility Settings */}
        <div className="mt-4 flex flex-col justify-between gap-3 border-t border-[#e2e2e4] pt-3 sm:flex-row sm:items-center dark:border-[#2c2c30]">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#545456] dark:text-[#b4b4b8]">
            <input
              type="checkbox"
              checked={autoAnnounce}
              onChange={onToggleAutoAnnounce}
              className="h-4 w-4 rounded border-[#e2e2e4] accent-[#4e7a14]"
            />
            Annoncer automatiquement l’approche de mon arrêt (simulation)
          </label>

          <div className="flex items-center gap-2 text-xs text-[#545456] dark:text-[#b4b4b8]">
            <label htmlFor="speech-rate">Vitesse :</label>
            <select
              id="speech-rate"
              value={speechRate}
              onChange={(e) => setSpeechRate(Number(e.target.value))}
              className="rounded-xl border-2 border-[#e2e2e4] bg-white px-2.5 py-1 text-xs text-[#1c1c1e] dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#f2f2f4]"
            >
              <option value={0.8}>Lente (0.8x)</option>
              <option value={0.95}>Normale (0.95x)</option>
              <option value={1.15}>Rapide (1.15x)</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};

