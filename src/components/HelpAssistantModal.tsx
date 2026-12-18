import React, { useEffect, useRef, useState } from 'react';
import {
  ListOrdered,
  Mic,
  MicOff,
  Send,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { BUS_LINES } from '../data/sotraData';
import { findOsmLineByCode } from '../data/osmNetworkDirectory';
import { formatDistanceKm, getAlightingGuidance, getStopById } from '../services/routingEngine';
import type { BusStop, RouteOption, SimulatedBus, UserLocationState } from '../types/sotra';
import { computeBusJourneyEta, findNearestStopOnRoute } from '../utils/busEta';
import { getLineTariffInfo, getRouteCardSummary } from '../utils/sotraTariffs';
import { matchStopsByVoiceKeywords } from '../utils/voiceStopMatcher';
import { BusMascot, type MascotMood } from './BusMascot';

interface ChatMessage {
  id: string;
  sender: 'mascot' | 'user';
  text: string;
}

interface HelpAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRoute?: RouteOption;
  originStop?: BusStop;
  destinationStop?: BusStop;
  alightingStop?: BusStop;
  nextBus: SimulatedBus | null;
  userLocation: UserLocationState;
  onSpeak: (text: string) => void;
  onStopSpeaking: () => void;
  onOpenSimplifiedTrip: () => void;
  onConfirmDestination?: (stopId: string) => void;
}

const QUICK_QUESTIONS = [
  'Quand arrive mon bus ?',
  'Où dois-je descendre ?',
  'Combien coûte le trajet et quelles cartes passent ?',
  'Quel est l’arrêt le plus proche ?',
  'Comment fonctionne l’application ?',
  'Où passe le bus 17 ?',
];

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const HelpAssistantModal: React.FC<HelpAssistantModalProps> = ({
  isOpen,
  onClose,
  selectedRoute,
  originStop,
  destinationStop,
  alightingStop,
  nextBus,
  userLocation,
  onSpeak,
  onStopSpeaking,
  onOpenSimplifiedTrip,
  onConfirmDestination,
}) => {
  const [mood, setMood] = useState<MascotMood>('greeting');
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'mascot',
      text: 'Bonjour ! Je suis le compagnon bus MySotra. Posez-moi une question à l’écrit ou à la voix : horaires simulés, arrêt où descendre, tarif, cartes acceptées ou itinéraire de n’importe quelle ligne !',
    },
  ]);

  const recognitionRef = useRef<SpeechRecLike | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const speakingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setMood('greeting');
      const t = window.setTimeout(() => setMood('idle'), 3200);
      return () => window.clearTimeout(t);
    }
  }, [isOpen]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isOpen]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
      if (speakingTimerRef.current) window.clearTimeout(speakingTimerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const triggerSpeak = (text: string) => {
    setMood('speaking');
    onSpeak(text);
    if (speakingTimerRef.current) window.clearTimeout(speakingTimerRef.current);
    speakingTimerRef.current = window.setTimeout(() => {
      setMood('idle');
    }, Math.min(7000, Math.max(2200, text.length * 55)));
  };

  const buildAnswer = (rawQuestion: string): string => {
    const q = rawQuestion.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    // Check if user asks about a specific line number (e.g., "bus 17", "ligne 53", "81", "201", "710")
    const lineNumMatch = q.match(/(?:bus|ligne|numero|n°)?\s*\b(0?\d{1,3}[a-b]?|l[12])\b/);
    if (
      lineNumMatch &&
      (q.includes('bus') || q.includes('ligne') || q.includes('passe') || q.includes('terminus') || q.includes('itineraire') || q.includes('va ') || q.includes('tarif'))
    ) {
      const codeQuery = lineNumMatch[1].toUpperCase();
      const internalLine = BUS_LINES.find(
        (l) => l.code.toUpperCase() === codeQuery || parseInt(l.code, 10) === parseInt(codeQuery, 10)
      );
      const osmLine = findOsmLineByCode(codeQuery);

      if (internalLine) {
        const start = getStopById(internalLine.stopIds[0])?.name || internalLine.stopIds[0];
        const end = getStopById(internalLine.stopIds[internalLine.stopIds.length - 1])?.name || '';
        const t = getLineTariffInfo(internalLine.code, internalLine.mode);
        const midStops = internalLine.stopIds
          .slice(1, -1)
          .filter((_, i, arr) => i % Math.max(1, Math.floor(arr.length / 4)) === 0)
          .slice(0, 4)
          .map((id) => getStopById(id)?.name)
          .filter(Boolean)
          .join(', ');
        return `La ligne ${internalLine.code} (${internalLine.name}) relie ${start} à ${end} (${internalLine.stopIds.length} arrêts). Elle passe notamment par : ${midStops || 'les grands axes du corridor'}. Tarif : ${t.fareFcfa} FCFA · Carte Liberté : ${t.liberteCardAccepted ? 'oui' : 'non'} · Carte Étudiant : ${t.studentCardAccepted ? 'oui' : 'non'}.`;
      }
      if (osmLine) {
        const vText = osmLine.variants
          .slice(0, 2)
          .map((v) => `${v.from} ↔ ${v.to}`)
          .join(' / ');
        const t = getLineTariffInfo(osmLine.ref);
        return `D’après OpenStreetMap, la ligne ${osmLine.ref} relie : ${vText}. Tarif estimé selon la série : ${t.fareFcfa} FCFA (Carte Liberté : ${t.liberteCardAccepted ? 'oui' : 'non'}, Carte Étudiant : ${t.studentCardAccepted ? 'oui' : 'non'}).`;
      }
    }

    // ETA / arrival / time remaining
    if (q.includes('quand') || q.includes('temps') || q.includes('arrive') || q.includes('minute') || q.includes('retard') || q.includes('bus')) {
      if (nextBus) {
        const eta = computeBusJourneyEta(
          nextBus,
          selectedRoute,
          originStop?.id || '',
          destinationStop?.id || '',
          userLocation.coords
        );
        return `Votre bus simulé ligne ${nextBus.lineCode} est estimé à ~${eta.etaToUserMin} min de ${eta.boardingStop?.name || 'votre position'} (${eta.isApproachingUser ? 'presque arrivé, préparez votre carte !' : `prochain arrêt : ${nextBus.nextStopName}`}). Arrivée finale à ${eta.destinationStop?.name || 'votre destination'} estimée dans ~${eta.etaToDestinationMin} min.`;
      }
      return 'Choisissez d’abord votre départ et votre arrivée pour suivre le bus programmé et connaître son temps d’arrivée vers vous.';
    }

    // Where to get off
    if (q.includes('descend') || q.includes('arret') && q.includes('ou') || q.includes('repere')) {
      if (selectedRoute && alightingStop) {
        const g = getAlightingGuidance(selectedRoute, alightingStop.id);
        if (g) return g.instructionText;
      }
      return 'Ouvrez d’abord un itinéraire : je vous indiquerai l’arrêt exact de descente, l’arrêt juste avant pour vous préparer et une photo repère.';
    }

    // Price / cards / payment
    if (q.includes('cout') || q.includes('prix') || q.includes('tarif') || q.includes('fcfa') || q.includes('carte') || q.includes('paiement') || q.includes('payer') || q.includes('etudiant') || q.includes('liberte')) {
      if (selectedRoute) {
        const cards = getRouteCardSummary(selectedRoute.segments);
        return `Ce trajet coûte ${selectedRoute.totalFareFcfa} FCFA. ${cards.studentLabel}. ${cards.liberteLabel}. Rappel officiel SOTRA : lignes 00–599 = 200 FCFA (Étudiant OK), lignes 600–699 = 200 FCFA (Liberté uniquement), lignes 700+ = 500 FCFA (Liberté uniquement).`;
      }
      return 'Tarifs officiels SOTRA : lignes 00–599 = 200 FCFA (Carte Étudiant et Liberté acceptées), lignes 600–699 = 200 FCFA (Carte Liberté uniquement), lignes 700 et + = 500 FCFA (Carte Liberté uniquement), Bateau-bus = 300 FCFA.';
    }

    // Nearest stop
    if (q.includes('proche') || q.includes('position') || q.includes('gps') || q.includes('ici')) {
      const near = findNearestStopOnRoute(userLocation.coords, selectedRoute);
      if (near) {
        return `L’arrêt le plus proche sur votre itinéraire (ligne ${near.lineCode}) est « ${near.stop.name} », à ${formatDistanceKm(near.distanceKm)} (~${near.walkMinutes} min à pied). Consultez sa photo dans le plan ou le trajet simplifié !`;
      }
      return 'Activez la géolocalisation (« Position » sur la carte ou l’accueil) pour que je trouve l’arrêt le plus proche où passe votre bus et vous montre sa photo.';
    }

    // How to use the app
    if (q.includes('comment') || q.includes('aide') || q.includes('utilise') || q.includes('marche') || q.includes('simplifie') || q.includes('paresse') || q.includes('flemme')) {
      return 'C’est très simple : 1) Choisissez votre départ et votre arrivée sur l’accueil, 2) Validez vos options, 3) Utilisez « Carte & bus » pour suivre le bus sur la route réelle, ou ouvrez « Trajet simplifié » pour suivre une barre verticale étape par étape avec les photos de vos arrêts !';
    }

    // Voice destination search fallback
    const match = matchStopsByVoiceKeywords(rawQuestion, 3);
    if (match.matches.length > 0 && onConfirmDestination) {
      const best = match.matches[0].stop;
      return `J’ai trouvé l’arrêt « ${best.name} » (${best.commune}), desservi par les lignes ${best.lines.slice(0, 5).join(', ')}. Souhaitez-vous y aller ? Utilisez la recherche d’itinéraire pour calculer le trajet complet.`;
    }

    return 'Je peux vous renseigner sur le temps d’arrivée de votre bus, où descendre, les tarifs (200/500 FCFA) et cartes Liberté/Étudiant, l’arrêt le plus proche, ou le trajet d’une ligne précise (ex. « Où passe le bus 53 ? » ou « Où passe le bus 81 ? »).';
  };

  const handleAsk = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;
    const answer = buildAnswer(trimmed);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: trimmed },
      { id: `m-${Date.now() + 1}`, sender: 'mascot', text: answer },
    ]);
    setInput('');
    triggerSpeak(answer);
  };

  const handleToggleMic = () => {
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
      setListening(false);
      setMood('idle');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      const fallback = 'La dictée vocale n’est pas disponible sur ce navigateur. Tapez votre question ci-dessous !';
      setMessages((prev) => [...prev, { id: `m-${Date.now()}`, sender: 'mascot', text: fallback }]);
      triggerSpeak(fallback);
      return;
    }

    const rec = new Rec();
    recognitionRef.current = rec;
    rec.lang = 'fr-FR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListening(true);
    setMood('listening');

    rec.onresult = (e) => {
      const heard = e.results?.[0]?.[0]?.transcript?.trim();
      if (heard) handleAsk(heard);
    };
    rec.onerror = () => {
      setListening(false);
      setMood('idle');
    };
    rec.onend = () => {
      setListening(false);
    };
    rec.start();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1b1033]/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-mascot-title"
    >
      <div className="sotra-step-fade flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border-2 border-[#e5dcf5] bg-white shadow-2xl sm:rounded-3xl dark:border-[#2f2247] dark:bg-[#171024]">
        {/* Friendly Animated Mascot Header */}
        <div className="relative border-b-4 border-[#32bd28] bg-gradient-to-br from-[#4b1c8c] via-[#5c23ab] to-[#3a1570] px-4 pb-3 pt-3.5 text-white sm:px-5">
          <button
            type="button"
            onClick={() => {
              onStopSpeaking();
              onClose();
            }}
            aria-label="Fermer l’aide"
            className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-3 pr-10">
            <BusMascot
              mood={mood}
              size={92}
              onClick={() => {
                setMood('greeting');
                triggerSpeak('Coucou ! Comment puis-je vous aider sur votre trajet MySotra ?');
              }}
            />
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#49e33b]">
                Compagnon &amp; assistant vocal
              </p>
              <h2 id="help-mascot-title" className="font-display text-lg font-extrabold leading-tight sm:text-xl">
                Aide MySotra
              </h2>
              <p className="mt-1 text-xs leading-snug text-white/85">
                {mood === 'listening'
                  ? 'Je vous écoute... posez votre question !'
                  : mood === 'speaking'
                  ? 'Je vous réponds à voix haute...'
                  : 'Touchez-moi, parlez au micro ou écrivez votre question !'}
              </p>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSimplifiedTrip();
              }}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#49e33b] px-3 py-1 text-[11px] font-extrabold text-[#141416] hover:bg-[#3ad42c]"
            >
              <ListOrdered className="h-3.5 w-3.5" />
              <span>Trajet simplifié</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onStopSpeaking();
                setMood('idle');
              }}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/25"
            >
              <Square className="h-3 w-3" />
              <span>Stop voix</span>
            </button>
          </div>
        </div>

        {/* Quick Tappable Questions */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-[#e5dcf5] bg-[#f7f4fc] px-3.5 py-2 dark:border-[#2f2247] dark:bg-[#1f1630]">
          {QUICK_QUESTIONS.map((qq) => (
            <button
              key={qq}
              type="button"
              onClick={() => handleAsk(qq)}
              className="sotra-transition shrink-0 rounded-full border border-[#d6bcfa] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#4b1c8c] hover:bg-[#4b1c8c] hover:text-white whitespace-nowrap dark:border-[#4b1c8c]/70 dark:bg-[#171024] dark:text-[#d6bcfa]"
            >
              {qq}
            </button>
          ))}
        </div>

        {/* Interactive Q&A Conversation */}
        <div className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3.5 sm:px-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`sotra-step-fade flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px] ${
                  msg.sender === 'user'
                    ? 'bg-[#4b1c8c] text-white rounded-br-sm'
                    : 'border border-[#e5dcf5] bg-[#f7f4fc] text-[#1b1033] rounded-bl-sm dark:border-[#2f2247] dark:bg-[#231838] dark:text-[#f4f1fa]'
                }`}
              >
                <p>{msg.text}</p>
                {msg.sender === 'mascot' && (
                  <button
                    type="button"
                    onClick={() => triggerSpeak(msg.text)}
                    className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-bold text-[#158a1c] hover:underline dark:text-[#49e33b]"
                  >
                    <Volume2 className="h-3 w-3" />
                    Écouter
                  </button>
                )}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Input & Voice Controls */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(input);
          }}
          className="flex items-center gap-2 border-t border-[#e5dcf5] bg-white px-3.5 py-3 sm:px-5 dark:border-[#2f2247] dark:bg-[#171024]"
        >
          <button
            type="button"
            onClick={handleToggleMic}
            aria-label={listening ? 'Arrêter le micro' : 'Poser une question à la voix'}
            className={`sotra-transition flex size-11 shrink-0 items-center justify-center rounded-full border-2 ${
              listening
                ? 'border-[#c8321e] bg-[#c8321e] text-white sotra-pulse-ring'
                : 'border-[#158a1c] bg-[#eaf8e8] text-[#158a1c] hover:bg-[#158a1c] hover:text-white dark:border-[#49e33b] dark:bg-[#182e17] dark:text-[#49e33b]'
            }`}
          >
            {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Posez votre question (ex. bus 53, tarif, arrêt)..."
            className="min-h-[44px] min-w-0 flex-1 rounded-full border-2 border-[#e5dcf5] bg-[#f7f4fc] px-4 text-xs text-[#1b1033] placeholder:text-[#544b66]/75 focus:border-[#4b1c8c] focus:outline-none sm:text-sm dark:border-[#2f2247] dark:bg-[#231838] dark:text-[#f4f1fa]"
          />

          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Envoyer la question"
            className="sotra-transition flex size-11 shrink-0 items-center justify-center rounded-full bg-[#4b1c8c] text-white hover:bg-[#3a1570] disabled:opacity-45"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
