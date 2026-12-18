import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import type { StopPhoto } from '../types/sotra';

interface FullscreenLightboxProps {
  photos: StopPhoto[];
  currentIndex: number;
  stopName: string;
  commune: string;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export const FullscreenLightbox: React.FC<FullscreenLightboxProps> = ({
  photos,
  currentIndex,
  stopName,
  commune,
  onClose,
  onChangeIndex,
}) => {
  const photo = photos[currentIndex];

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        onChangeIndex((currentIndex - 1 + photos.length) % photos.length);
      }
      if (e.key === 'ArrowRight' && photos.length > 1) {
        onChangeIndex((currentIndex + 1) % photos.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentIndex, onChangeIndex, onClose, photos.length]);

  if (!photo) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Visualisation plein écran : ${stopName}`}
    >
      <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h3 className="truncate font-display text-base font-semibold text-white">{stopName}</h3>
          <p className="text-xs text-slate-400">
            {commune} · Photo {currentIndex + 1} sur {photos.length}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
          aria-label="Fermer l’affichage plein écran"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-8">
        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((currentIndex - 1 + photos.length) % photos.length)}
            className="absolute left-3 z-10 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-slate-800 sm:left-6"
            aria-label="Photo précédente"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        <img
          src={photo.url}
          alt={photo.caption}
          referrerPolicy="no-referrer"
          className="max-h-[72vh] max-w-full rounded-xl object-contain shadow-2xl"
        />

        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((currentIndex + 1) % photos.length)}
            className="absolute right-3 z-10 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-slate-800 sm:right-6"
            aria-label="Photo suivante"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      <div className="border-t border-slate-800 bg-slate-900/90 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-white">{photo.caption}</p>
            <p className="text-xs text-slate-400">
              {photo.kind === 'exact'
                ? 'Photographie directe de l’infrastructure'
                : photo.kind === 'landmark'
                ? `Repère à proximité${photo.landmarkNote ? ` — ${photo.landmarkNote}` : ''}`
                : 'Matériel roulant SOTRA'}
              {' · '}Crédit : {photo.author} ({photo.license})
            </p>
          </div>
          <a
            href={photo.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-slate-800"
          >
            Voir sur {photo.sourceName}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
