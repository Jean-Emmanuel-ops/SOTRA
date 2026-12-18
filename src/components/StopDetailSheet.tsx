import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellOff,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  MapPin,
  Volume2,
  X,
} from 'lucide-react';
import { formatDistanceKm, getNeighborStops, haversineKm } from '../services/routingEngine';
import type { BusStop } from '../types/sotra';
import { ResilientPhoto } from './ResilientPhoto';

interface StopDetailSheetProps {
  stop: BusStop;
  isFavorite: boolean;
  isAlightingTarget: boolean;
  activeLineCode?: string;
  userCoords: [number, number] | null;
  onToggleFavorite: (stopId: string) => void;
  onSetAlightingTarget: (stopId: string) => void;
  onSelectStop: (stop: BusStop) => void;
  onOpenLightbox: (stop: BusStop, index: number) => void;
  onSpeakRecognition: (stop: BusStop, prevStop?: BusStop) => void;
  onClose?: () => void;
}

export const StopDetailSheet: React.FC<StopDetailSheetProps> = ({
  stop,
  isFavorite,
  isAlightingTarget,
  activeLineCode,
  userCoords,
  onToggleFavorite,
  onSetAlightingTarget,
  onSelectStop,
  onOpenLightbox,
  onSpeakRecognition,
  onClose,
}) => {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [recognitionOpen, setRecognitionOpen] = useState(false);

  useEffect(() => {
    setPhotoIdx(0);
    setRecognitionOpen(false);
  }, [stop.id]);

  const { prev, next, line } = getNeighborStops(stop.id, activeLineCode);
  const safePhotoIdx = stop.photos.length > 0 ? Math.min(photoIdx, stop.photos.length - 1) : 0;
  const currentPhoto = stop.photos[safePhotoIdx];

  const typeLabel =
    stop.type === 'gare'
      ? 'Gare routière SOTRA'
      : stop.type === 'lagunaire'
      ? 'Gare lagunaire'
      : stop.type === 'terminus'
      ? 'Terminus de ligne'
      : 'Arrêt de bus';

  const verificationLabel =
    stop.verificationStatus === 'verified'
      ? 'Localisation & repères vérifiés'
      : 'Donnée indicative (à confirmer sur place)';

  const handleRecognizeClick = () => {
    onSetAlightingTarget(stop.id);
    setRecognitionOpen(true);
    onSpeakRecognition(stop, prev);
  };

  return (
    <section
      className="rounded-2xl border-2 border-[#e2e2e4] bg-white p-4 sm:p-5 dark:border-[#2c2c30] dark:bg-[#18181b]"
      aria-label={`Fiche détaillée de l’arrêt ${stop.name}`}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#4e7a14] dark:text-[#78ac2e]">
            {typeLabel} · {stop.commune}
            {isAlightingTarget ? ' · Arrêt de descente sélectionné' : ''}
          </p>
          <h3 className="mt-1 font-display text-lg font-bold tracking-tight text-[#1c1c1e] sm:text-xl dark:text-[#f2f2f4]">
            {stop.name}
          </h3>
          <p className="mt-1 text-xs text-[#545456] dark:text-[#b4b4b8]">
            <span className="font-mono">{stop.coords[0].toFixed(4)}, {stop.coords[1].toFixed(4)}</span>
            {userCoords && (
              <>
                {' · '}
                <span className="font-semibold text-[#4e7a14] dark:text-[#78ac2e]">
                  À {formatDistanceKm(haversineKm(userCoords, stop.coords))} de votre position
                </span>
              </>
            )}
            {' · '}
            <span>{verificationLabel}</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleFavorite(stop.id)}
            className={`sotra-transition flex size-10 items-center justify-center rounded-full border-2 ${
              isFavorite
                ? 'border-[#f2a900] bg-[#fff8e6] text-[#9c6b00] dark:border-[#f2a900] dark:bg-[#3b2c0a] dark:text-[#f2a900]'
                : 'border-[#e2e2e4] bg-[#f3f3f4] text-[#545456] hover:bg-[#e2e2e4] dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#b4b4b8]'
            }`}
            aria-label={isFavorite ? 'Retirer cet arrêt des favoris' : 'Suivre cet arrêt dans les favoris'}
            title={isFavorite ? 'Arrêt suivi' : 'Suivre cet arrêt'}
          >
            {isFavorite ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex size-10 items-center justify-center rounded-full bg-[#f3f3f4] text-[#545456] hover:bg-[#e2e2e4] dark:bg-[#1c1c1f] dark:text-[#b4b4b8] dark:hover:bg-[#2c2c30]"
              aria-label="Fermer la fiche arrêt"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Prominent Visual Recognition CTA */}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={handleRecognizeClick}
          className="sotra-transition flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#4e7a14] px-4 py-2.5 font-display text-sm font-bold tracking-wide text-white hover:bg-[#4e7a14]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78ac2e]"
        >
          <Eye className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">RECONNAÎTRE MON ARRÊT</span>
        </button>

        <button
          type="button"
          onClick={() => onSpeakRecognition(stop, prev)}
          className="sotra-transition inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-[#4e7a14] bg-white px-4 py-2.5 text-sm font-semibold text-[#1c1c1e] hover:bg-[#eef5e4] dark:border-[#78ac2e] dark:bg-[#121214] dark:text-[#f2f2f4] dark:hover:bg-[#1f2a12]"
        >
          <Volume2 className="h-4 w-4 text-[#4e7a14] dark:text-[#78ac2e]" />
          <span className="whitespace-nowrap">Écouter les repères</span>
        </button>
      </div>

      {/* Interactive Recognition Guidance Briefing */}
      {recognitionOpen && (
        <div className="mt-4 rounded-2xl border-2 border-[#78ac2e] bg-[#eef5e4] p-4 dark:bg-[#1f2a12]">
          <p className="text-xs font-bold uppercase tracking-wider text-[#4e7a14] dark:text-[#78ac2e]">
            Repérage visuel activé pour votre descente
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#1c1c1e] dark:text-[#f2f2f4]">
            {stop.visualCues}
          </p>
          {prev && (
            <p className="mt-2 text-xs font-medium text-[#545456] dark:text-[#b4b4b8]">
              Préparez-vous juste après l’arrêt précédent : <strong className="text-[#1c1c1e] dark:text-[#f2f2f4]">{prev.name}</strong>.
            </p>
          )}
        </div>
      )}

      {/* Photo & Carousel */}
      <div className="mt-4">
        <ResilientPhoto
          photo={currentPhoto}
          stopName={stop.name}
          commune={stop.commune}
          aspectClass="aspect-[16/10]"
          onExpand={currentPhoto ? () => onOpenLightbox(stop, photoIdx) : undefined}
        />

        {stop.photos.length > 1 && (
          <div className="mt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setPhotoIdx((i) => (i - 1 + stop.photos.length) % stop.photos.length)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border-2 border-[#e2e2e4] px-3 text-xs font-semibold text-[#1c1c1e] hover:bg-[#f3f3f4] dark:border-[#2c2c30] dark:text-[#f2f2f4] dark:hover:bg-[#1c1c1f]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Précédente
            </button>
            <span className="font-mono text-xs text-[#545456] dark:text-[#b4b4b8]">
              {photoIdx + 1} / {stop.photos.length}
            </span>
            <button
              type="button"
              onClick={() => setPhotoIdx((i) => (i + 1) % stop.photos.length)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border-2 border-[#e2e2e4] px-3 text-xs font-semibold text-[#1c1c1e] hover:bg-[#f3f3f4] dark:border-[#2c2c30] dark:text-[#f2f2f4] dark:hover:bg-[#1c1c1f]"
            >
              Suivante
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Description & Visual Cues */}
      <div className="mt-4 space-y-3 border-t border-[#e2e2e4] pt-4 dark:border-[#2c2c30]">
        <p className="text-sm leading-relaxed text-[#545456] dark:text-[#b4b4b8]">{stop.description}</p>

        {/* Nearby Landmarks */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#545456] dark:text-[#b4b4b8]">
            Bâtiments et repères à proximité
          </h4>
          <ul className="mt-1.5 space-y-1 text-sm text-[#1c1c1e] dark:text-[#f2f2f4]">
            {stop.landmarks.map((lm) => (
              <li key={lm} className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4e7a14] dark:text-[#78ac2e]" />
                <span>{lm}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Lines & Direction */}
        <div className="grid gap-3 pt-1 sm:grid-cols-2">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#545456] dark:text-[#b4b4b8]">
              Lignes desservant l’arrêt
            </h4>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {stop.lines.map((code) => (
                <span
                  key={code}
                  className="inline-flex h-7 min-w-8 items-center justify-center rounded-lg bg-[#4e7a14] px-2 font-mono text-xs font-bold text-white"
                >
                  {code}
                </span>
              ))}
            </div>
            <p className="mt-1 text-[11px] text-[#545456] dark:text-[#b4b4b8]">
              {stop.lineVerification === 'verified'
                ? 'Desserte vérifiée'
                : 'Desserte indicative — à confirmer sur la girouette du bus'}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#545456] dark:text-[#b4b4b8]">
              Sens de circulation
            </h4>
            <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-[#545456] dark:text-[#b4b4b8]">
              <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4e7a14] dark:text-[#78ac2e]" />
              <span>{stop.directionNote}</span>
            </p>
          </div>
        </div>

        {/* Previous & Next Stop Navigation */}
        {(prev || next) && (
          <div className="border-t border-[#e2e2e4] pt-3 dark:border-[#2c2c30]">
            <p className="mb-2 text-xs font-medium text-[#545456] dark:text-[#b4b4b8]">
              Arrêts voisins {line ? `(Ligne ${line.code})` : ''}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {prev ? (
                <button
                  type="button"
                  onClick={() => onSelectStop(prev)}
                  className="sotra-transition flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#e2e2e4] px-3 py-2 text-left text-xs hover:border-[#4e7a14] hover:bg-[#eef5e4]/50 dark:border-[#2c2c30] dark:hover:border-[#78ac2e] dark:hover:bg-[#1f2a12]/40"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#4e7a14] dark:text-[#78ac2e]" />
                  <span className="min-w-0 truncate font-semibold text-[#1c1c1e] dark:text-[#f2f2f4]">
                    Précédent : {prev.name}
                  </span>
                </button>
              ) : (
                <div className="flex min-h-[44px] items-center rounded-xl border-2 border-dashed border-[#e2e2e4] px-3 py-2 text-xs text-[#545456] dark:border-[#2c2c30] dark:text-[#b4b4b8]">
                  Début de ligne
                </div>
              )}

              {next ? (
                <button
                  type="button"
                  onClick={() => onSelectStop(next)}
                  className="sotra-transition flex min-h-[44px] items-center justify-between gap-2 rounded-xl border-2 border-[#e2e2e4] px-3 py-2 text-left text-xs hover:border-[#4e7a14] hover:bg-[#eef5e4]/50 dark:border-[#2c2c30] dark:hover:border-[#78ac2e] dark:hover:bg-[#1f2a12]/40"
                >
                  <span className="min-w-0 truncate font-semibold text-[#1c1c1e] dark:text-[#f2f2f4]">
                    Suivant : {next.name}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#4e7a14] dark:text-[#78ac2e]" />
                </button>
              ) : (
                <div className="flex min-h-[44px] items-center rounded-xl border-2 border-dashed border-[#e2e2e4] px-3 py-2 text-xs text-[#545456] dark:border-[#2c2c30] dark:text-[#b4b4b8]">
                  Terminus de ligne
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
