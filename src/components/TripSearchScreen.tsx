import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  Bus,
  ChevronRight,
  Crosshair,
  Flag,
  Hand,
  Headphones,
  MapPin,
  Moon,
  Search,
  Star,
  Sun,
  X,
} from 'lucide-react';
import { POPULAR_TRIPS } from '../data/sotraData';
import { formatDistanceKm, getStopById, type NearbyStopResult } from '../services/routingEngine';
import type { AppPage, UserLocationState } from '../types/sotra';
import { SearchableStopSelector } from './RoutePlannerPanel';

interface TripSearchScreenProps {
  originId: string;
  destinationId: string;
  userLocation: UserLocationState;
  nearestStops: NearbyStopResult[];
  unreadCount: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onRequestLocation: (autoSelectOrigin?: boolean) => void;
  onChangeOrigin: (id: string) => void;
  onChangeDestination: (id: string) => void;
  onSwap: () => void;
  onSpeakPrompt?: (text: string) => void;
  onContinue: () => void;
  onQuickTrip: (fromId: string, toId: string) => void;
  onNavigatePage: (page: AppPage) => void;
  onOpenVoice: () => void;
}

export const TripSearchScreen: React.FC<TripSearchScreenProps> = ({
  originId,
  destinationId,
  userLocation,
  nearestStops,
  unreadCount,
  darkMode,
  onToggleDarkMode,
  onRequestLocation,
  onChangeOrigin,
  onChangeDestination,
  onSwap,
  onSpeakPrompt,
  onContinue,
  onQuickTrip,
  onNavigatePage,
  onOpenVoice,
}) => {
  const [pickerRole, setPickerRole] = useState<'origin' | 'destination' | null>(null);
  const originStop = getStopById(originId);
  const destinationStop = getStopById(destinationId);
  const isLocating = userLocation.status === 'locating' || userLocation.refining;
  const sameStop = originId === destinationId;

  return (
    <div className="sotra-page-enter -mx-2.5 -mt-4 sm:-mx-6 sm:-mt-7">
      {/* Top Curved Royal Purple & SOTRA Green Hero (compact on phones so everything fits without scrolling) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#320a69] via-[#511fa3] to-[#7c3aed] pb-10 pt-3.5 text-white sm:pb-24 sm:pt-7">
        {/* Soft glowing sky highlights */}
        <div
          className="pointer-events-none absolute -top-20 right-1/4 h-56 w-56 rounded-full bg-fuchsia-400/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-0 top-0 h-full w-1/2 opacity-25 sm:opacity-90"
          aria-hidden="true"
        >
          {/* Crisp SVG Abidjan La Pyramide skyline + SOTRA coach silhouette */}
          <svg
            viewBox="0 0 640 280"
            className="h-full w-full object-cover"
            preserveAspectRatio="xMaxYMax slice"
          >
            {/* Distant Plateau towers */}
            <g fill="#2e1065" opacity="0.55">
              <rect x="60" y="135" width="32" height="145" rx="2" />
              <rect x="102" y="110" width="28" height="170" rx="2" />
              <rect x="140" y="148" width="24" height="132" rx="2" />
              <rect x="520" y="100" width="38" height="180" rx="2" />
              <rect x="568" y="130" width="44" height="150" rx="2" />
            </g>
            {/* Iconic Abidjan La Pyramide tower */}
            <g opacity="0.9">
              <polygon points="435,28 498,215 372,215" fill="#e9e2f5" />
              <polygon points="435,28 468,215 435,215" fill="#cbbbe6" />
              <polygon points="435,28 402,215 372,215" fill="#f7f4fc" />
              <polygon points="424,215 446,215 442,110 428,110" fill="#4b1c8c" />
            </g>
            {/* Stylized sleek white & green SOTRA coach bus */}
            <g transform="translate(110, 92)">
              {/* Shadow */}
              <ellipse cx="185" cy="146" rx="170" ry="12" fill="#1e0742" opacity="0.45" />
              {/* Coach body */}
              <path
                d="M18 46 C18 22 42 12 72 12 L318 12 C346 12 364 30 364 56 L364 126 C364 134 357 139 348 139 L24 139 C16 139 12 134 12 126 Z"
                fill="#ffffff"
              />
              {/* Green side ribbon */}
              <path
                d="M12 95 L195 130 L364 88 L364 126 C364 134 357 139 348 139 L24 139 C16 139 12 134 12 126 Z"
                fill="#22a028"
              />
              {/* Purple lower swoosh */}
              <path
                d="M12 118 Q180 144 364 108 L364 126 C364 134 357 139 348 139 L24 139 C16 139 12 134 12 126 Z"
                fill="#4b1c8c"
              />
              {/* Panoramic tinted windows */}
              <path
                d="M28 46 C28 32 42 24 62 24 L318 24 C338 24 348 34 350 48 L352 72 L24 72 Z"
                fill="#1e1635"
              />
              <rect x="112" y="24" width="6" height="48" fill="#ffffff" opacity="0.25" />
              <rect x="192" y="24" width="6" height="48" fill="#ffffff" opacity="0.25" />
              <rect x="272" y="24" width="6" height="48" fill="#ffffff" opacity="0.25" />
              {/* Windshield shine */}
              <path d="M36 28 L88 28 L68 70 L28 70 Z" fill="#ffffff" opacity="0.16" />
              {/* Front grille & headlights */}
              <rect x="16" y="88" width="22" height="10" rx="5" fill="#fef08a" />
              <rect x="330" y="92" width="24" height="8" rx="4" fill="#e0f2fe" />
              {/* Slanted SOTRA emblem on side */}
              <g transform="translate(205, 86) skewX(-12)">
                <rect x="0" y="0" width="76" height="26" rx="4" fill="#141416" />
                <text
                  x="38"
                  y="18"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="15"
                  fontWeight="800"
                  fontStyle="italic"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  sotra
                </text>
              </g>
              {/* Wheels */}
              <circle cx="92" cy="136" r="22" fill="#18181b" />
              <circle cx="92" cy="136" r="11" fill="#d4d4d8" />
              <circle cx="92" cy="136" r="5" fill="#4b1c8c" />
              <circle cx="294" cy="136" r="22" fill="#18181b" />
              <circle cx="294" cy="136" r="11" fill="#d4d4d8" />
              <circle cx="294" cy="136" r="5" fill="#4b1c8c" />
            </g>
          </svg>
        </div>

        {/* Hero Top Row: Logo + Right Action Icons */}
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            {/* Slanted SOTRA | Mysotra Brand Lockup */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <div className="inline-flex -skew-x-12 items-center rounded-md border-b-[3px] border-[#3fc12d] bg-[#141416] px-2.5 py-0.5 shadow-lg sm:border-b-4 sm:px-3 sm:py-1">
                  <span className="skew-x-12 font-display text-base font-extrabold italic tracking-tight text-white sm:text-xl">
                    sotra
                  </span>
                </div>
                <span className="h-5 w-px bg-white/40 sm:h-7" aria-hidden="true" />
                <span className="font-display text-xl font-extrabold italic tracking-tight sm:text-3xl">
                  <span className="text-white">My</span>
                  <span className="text-[#49e33b]">Sotra</span>
                </span>
              </div>
              <p className="mt-1 max-w-md text-[11px] font-medium italic text-white/90 sm:mt-2 sm:text-sm">
                Voyagez sereinement, partout à Abidjan.
              </p>
            </div>

            {/* Clean Top-Right Circular Action Buttons (Bell + Dark Mode) */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigatePage('alertes')}
                className="relative flex size-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
                aria-label={`Alertes${unreadCount > 0 ? ` (${unreadCount})` : ''}`}
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex size-2.5 rounded-full bg-[#ff3b30] ring-2 ring-[#4b1c8c]" />
                )}
              </button>
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="flex size-10 items-center justify-center rounded-full bg-white text-[#4b1c8c] shadow-sm transition-transform hover:scale-105"
                aria-label={darkMode ? 'Mode clair' : 'Mode sombre'}
              >
                {darkMode ? <Sun className="h-4 w-4 text-[#d97706]" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Double Curved Wave Divider (Bright Green + Royal Purple -> Canvas) */}
        <svg
          viewBox="0 0 1440 120"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-9 w-full sm:h-20"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,25 C340,105 840,10 1440,80 L1440,120 L0,120 Z"
            fill="#32bd28"
          />
          <path
            d="M0,45 C360,118 890,22 1440,96 L1440,120 L0,120 Z"
            fill="#4b1c8c"
          />
          <path
            d="M0,56 C380,124 910,34 1440,106 L1440,120 L0,120 Z"
            className="fill-white dark:fill-[#110c1c]"
          />
        </svg>
      </div>

      {/* Main Content Below the Curved Wave — Fits directly in one mobile screen */}
      <div className="relative z-20 mx-auto max-w-5xl px-3 sm:px-6">
        {/* Compact Greeting Row */}
        <div className="mb-2.5 flex items-center gap-2.5 sm:mb-4 sm:gap-3 sm:pt-1">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#fff4d6] text-[#d97706] sm:size-11 sm:rounded-2xl dark:bg-[#2b2210] dark:text-[#fbbf24]">
            <Hand className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-lg font-extrabold italic leading-tight tracking-tight text-[#1b1033] sm:text-3xl dark:text-[#f4f1fa]">
              Bonjour !{' '}
              <span className="text-xs font-semibold not-italic text-[#544b66] sm:hidden dark:text-[#b9b0cb]">
                Bienvenue sur{' '}
                <span className="font-extrabold text-[#1c8c24] dark:text-[#49e33b]">MySotra</span>
              </span>
            </h1>
            <p className="hidden text-sm font-semibold italic text-[#1b1033] sm:block dark:text-[#e9e2f5]">
              Bienvenue sur{' '}
              <span className="font-extrabold text-[#1c8c24] dark:text-[#49e33b]">
                MySotra
              </span>
            </p>
          </div>
        </div>

        {/* Floating White "Choisir votre trajet" Card */}
        <div className="rounded-[22px] border border-[#e5dcf5] bg-white p-3.5 shadow-[0_12px_34px_-12px_rgba(75,28,140,0.18)] sm:rounded-[26px] sm:p-6 dark:border-[#2f2247] dark:bg-[#1a1229]">
          <div className="mb-2.5 flex items-center justify-between gap-2 sm:mb-4">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <MapPin className="h-4 w-4 text-[#4b1c8c] sm:h-5 sm:w-5 dark:text-[#b794f4]" />
              <h2 className="font-display text-sm font-extrabold text-[#1b1033] sm:text-lg dark:text-[#f4f1fa]">
                Choisir votre trajet
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onRequestLocation(true)}
              disabled={isLocating}
              className="sotra-transition inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-[#f1ecfa] px-2.5 py-1 text-[11px] font-semibold text-[#4b1c8c] hover:bg-[#e5dcf5] disabled:opacity-60 sm:min-h-[36px] sm:px-3 sm:text-xs dark:bg-[#2a1d42] dark:text-[#d6bcfa]"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>{isLocating ? 'GPS...' : 'Ma position'}</span>
            </button>
          </div>

          {userLocation.status === 'error' && userLocation.errorMessage && (
            <p className="mb-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200">
              {userLocation.errorMessage}
            </p>
          )}

          {/* Responsive Search Row (Ultra-compact side-swap stack on Mobile, Horizontal on Desktop) */}
          <div className="relative flex flex-col gap-2 lg:flex-row lg:items-end lg:gap-3">
            {/* Origin + Destination compact block on mobile */}
            <div className="relative flex flex-1 flex-col gap-2 lg:flex-row lg:items-end lg:gap-3">
              {/* Départ Field */}
              <div className="min-w-0 flex-1 pr-12 lg:pr-0">
                <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[#1b1033] sm:mb-1.5 sm:text-xs dark:text-[#e9e2f5]">
                  <span className="size-2 rounded-full border-2 border-[#22a028] sm:size-2.5" aria-hidden="true" />
                  Départ
                </p>
                <button
                  type="button"
                  onClick={() => setPickerRole('origin')}
                  className="sotra-transition flex min-h-[46px] w-full items-center gap-2.5 rounded-full bg-[#f1ecfa] px-3.5 py-2 text-left hover:bg-[#e7dff7] sm:min-h-[52px] sm:gap-3 sm:px-4 sm:py-2.5 dark:bg-[#261a3d] dark:hover:bg-[#31214e]"
                >
                  <MapPin className="h-4 w-4 shrink-0 text-[#4b1c8c] sm:h-5 sm:w-5 dark:text-[#b794f4]" />
                  <span className="truncate text-[13px] font-semibold text-[#1b1033] sm:text-sm dark:text-[#f4f1fa]">
                    {originStop?.name || 'Choisir le départ'}
                  </span>
                </button>
              </div>

              {/* Swap Button (floats cleanly beside the two inputs on mobile so no vertical row is wasted!) */}
              <button
                type="button"
                onClick={onSwap}
                aria-label="Inverser départ et arrivée"
                className="sotra-transition absolute right-0 top-1/2 z-10 flex size-10 -translate-y-1/2 shrink-0 items-center justify-center rounded-full border-2 border-[#e5dcf5] bg-white text-[#4b1c8c] shadow-sm hover:border-[#4b1c8c] hover:bg-[#f1ecfa] lg:static lg:mb-1 lg:size-11 lg:translate-y-0 dark:border-[#3b2a5a] dark:bg-[#1a1229] dark:text-[#d6bcfa]"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>

              {/* Arrivée Field */}
              <div className="min-w-0 flex-1 pr-12 lg:pr-0">
                <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[#1b1033] sm:mb-1.5 sm:text-xs dark:text-[#e9e2f5]">
                  <span className="size-2 rounded-full border-2 border-[#22a028] sm:size-2.5" aria-hidden="true" />
                  Arrivée
                </p>
                <button
                  type="button"
                  onClick={() => setPickerRole('destination')}
                  className="sotra-transition flex min-h-[46px] w-full items-center gap-2.5 rounded-full bg-[#f1ecfa] px-3.5 py-2 text-left hover:bg-[#e7dff7] sm:min-h-[52px] sm:gap-3 sm:px-4 sm:py-2.5 dark:bg-[#261a3d] dark:hover:bg-[#31214e]"
                >
                  <Flag className="h-4 w-4 shrink-0 text-[#4b1c8c] sm:h-5 sm:w-5 dark:text-[#b794f4]" />
                  <span className="truncate text-[13px] font-semibold text-[#1b1033] sm:text-sm dark:text-[#f4f1fa]">
                    {destinationStop?.name || 'Choisir l’arrivée'}
                  </span>
                </button>
              </div>
            </div>

            {/* Primary Green "Rechercher" Pill Button — Always visible above the fold */}
            <button
              type="button"
              onClick={onContinue}
              disabled={sameStop}
              className="sotra-transition mt-1 inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#158a1c] px-7 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_-6px_rgba(21,138,28,0.55)] hover:bg-[#117317] active:scale-[0.98] disabled:opacity-50 sm:min-h-[52px] sm:py-3 lg:mt-0"
            >
              <Search className="h-4 w-4" />
              <span>Rechercher</span>
            </button>
          </div>

          {sameStop && (
            <p className="mt-2 rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              Veuillez choisir une arrivée différente du départ.
            </p>
          )}

          {userLocation.status === 'active' && nearestStops.length > 0 && (
            <div className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto border-t border-[#e5dcf5] pt-2.5 dark:border-[#2f2247]">
              <span className="shrink-0 text-[11px] font-semibold text-[#544b66] dark:text-[#b9b0cb]">
                Proches :
              </span>
              {nearestStops.map(({ stop, distanceKm }) => (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => onChangeOrigin(stop.id)}
                  className={`sotra-transition shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                    stop.id === originId
                      ? 'bg-[#4b1c8c] text-white'
                      : 'bg-[#f1ecfa] text-[#4b1c8c] hover:bg-[#e5dcf5] dark:bg-[#2a1d42] dark:text-[#d6bcfa]'
                  }`}
                >
                  {stop.name} · {formatDistanceKm(distanceKm)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 3 Quick-Action Tiles (3-column compact grid on Mobile -> zero scroll!, pill row on Desktop) */}
        <div className="mt-3 grid grid-cols-3 gap-2 sm:mt-5 sm:gap-3">
          <button
            type="button"
            onClick={() => onNavigatePage('lignes')}
            className="sotra-transition flex flex-col items-center justify-center gap-1 rounded-2xl border border-[#e5dcf5] bg-white px-2 py-2.5 text-center shadow-[0_6px_18px_-10px_rgba(75,28,140,0.2)] hover:-translate-y-0.5 hover:border-[#4b1c8c]/40 sm:min-h-[60px] sm:flex-row sm:justify-between sm:rounded-full sm:px-5 sm:py-3 sm:text-left dark:border-[#2f2247] dark:bg-[#1a1229]"
          >
            <span className="flex flex-col items-center gap-1 sm:flex-row sm:gap-3">
              <Bus className="h-5 w-5 text-[#4b1c8c] sm:h-6 sm:w-6 dark:text-[#b794f4]" />
              <span className="text-[11px] font-bold leading-tight text-[#1b1033] sm:text-sm dark:text-[#f4f1fa]">
                Lignes
              </span>
            </span>
            <ChevronRight className="hidden h-5 w-5 text-[#4b1c8c] sm:block dark:text-[#b794f4]" />
          </button>

          <button
            type="button"
            onClick={onOpenVoice}
            className="sotra-transition flex flex-col items-center justify-center gap-1 rounded-2xl border border-[#e5dcf5] bg-white px-2 py-2.5 text-center shadow-[0_6px_18px_-10px_rgba(75,28,140,0.2)] hover:-translate-y-0.5 hover:border-[#4b1c8c]/40 sm:min-h-[60px] sm:flex-row sm:justify-between sm:rounded-full sm:px-5 sm:py-3 sm:text-left dark:border-[#2f2247] dark:bg-[#1a1229]"
          >
            <span className="flex flex-col items-center gap-1 sm:flex-row sm:gap-3">
              <Headphones className="h-5 w-5 text-[#4b1c8c] sm:h-6 sm:w-6 dark:text-[#b794f4]" />
              <span className="text-[11px] font-bold leading-tight text-[#1b1033] sm:text-sm dark:text-[#f4f1fa]">
                Assistance
              </span>
            </span>
            <ChevronRight className="hidden h-5 w-5 text-[#4b1c8c] sm:block dark:text-[#b794f4]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigatePage('arrets')}
            className="sotra-transition flex flex-col items-center justify-center gap-1 rounded-2xl border border-[#e5dcf5] bg-white px-2 py-2.5 text-center shadow-[0_6px_18px_-10px_rgba(75,28,140,0.2)] hover:-translate-y-0.5 hover:border-[#4b1c8c]/40 sm:min-h-[60px] sm:flex-row sm:justify-between sm:rounded-full sm:px-5 sm:py-3 sm:text-left dark:border-[#2f2247] dark:bg-[#1a1229]"
          >
            <span className="flex flex-col items-center gap-1 sm:flex-row sm:gap-3">
              <Star className="h-5 w-5 text-[#4b1c8c] sm:h-6 sm:w-6 dark:text-[#b794f4]" />
              <span className="text-[11px] font-bold leading-tight text-[#1b1033] sm:text-sm dark:text-[#f4f1fa]">
                Arrêts
              </span>
            </span>
            <ChevronRight className="hidden h-5 w-5 text-[#4b1c8c] sm:block dark:text-[#b794f4]" />
          </button>
        </div>

        {/* Single-Line Horizontal Popular Trips Row (zero extra vertical wrapping on phones) */}
        <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-2 sm:mt-6 sm:flex-wrap sm:justify-center sm:gap-2 sm:pb-4">
          <span className="shrink-0 text-[11px] font-medium text-[#544b66] sm:text-xs dark:text-[#b9b0cb]">
            Populaires :
          </span>
          {POPULAR_TRIPS.map((trip) => (
            <button
              key={trip.label}
              type="button"
              onClick={() => onQuickTrip(trip.fromId, trip.toId)}
              className="sotra-transition shrink-0 rounded-full bg-[#f1ecfa] px-2.5 py-1 text-[11px] font-semibold text-[#4b1c8c] hover:bg-[#e5dcf5] whitespace-nowrap sm:px-3 sm:py-1.5 sm:text-xs dark:bg-[#241838] dark:text-[#d6bcfa]"
            >
              {trip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clean Slide-Up Stop Picker Sheet (keeps Home ultra clean while preserving search + voice dictation) */}
      {pickerRole && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1b1033]/55 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={pickerRole === 'origin' ? 'Choisir le départ' : 'Choisir l’arrivée'}
          onClick={() => setPickerRole(null)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl dark:bg-[#1a1229]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-display text-lg font-extrabold text-[#1b1033] dark:text-[#f4f1fa]">
                {pickerRole === 'origin' ? 'Choisir votre départ' : 'Choisir votre arrivée'}
              </h3>
              <button
                type="button"
                onClick={() => setPickerRole(null)}
                className="flex size-9 items-center justify-center rounded-full bg-[#f1ecfa] text-[#4b1c8c] dark:bg-[#2a1d42] dark:text-[#d6bcfa]"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <SearchableStopSelector
              id="sheet-stop-selector"
              role={pickerRole}
              label={pickerRole === 'origin' ? 'Point de départ' : 'Point d’arrivée'}
              value={pickerRole === 'origin' ? originId : destinationId}
              onChange={(id) => {
                if (pickerRole === 'origin') onChangeOrigin(id);
                else onChangeDestination(id);
                setPickerRole(null);
              }}
              onSpeakPrompt={onSpeakPrompt}
            />

            <button
              type="button"
              onClick={() => setPickerRole(null)}
              className="mt-4 flex min-h-[46px] w-full items-center justify-center rounded-full bg-[#158a1c] px-5 py-2.5 text-sm font-bold text-white"
            >
              Valider ce choix
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
