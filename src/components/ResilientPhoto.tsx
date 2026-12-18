import React, { useState } from 'react';
import { ExternalLink, Maximize2 } from 'lucide-react';
import type { StopPhoto } from '../types/sotra';

interface ResilientPhotoProps {
  photo?: StopPhoto;
  stopName: string;
  commune: string;
  aspectClass?: string;
  showCredit?: boolean;
  onExpand?: () => void;
}

export const ResilientPhoto: React.FC<ResilientPhotoProps> = ({
  photo,
  stopName,
  commune,
  aspectClass = 'aspect-[16/10]',
  showCredit = true,
  onExpand,
}) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const showUnavailable = !photo || failed;

  if (showUnavailable) {
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-slate-100 via-slate-50 to-emerald-50/60 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/30`}
        role="img"
        aria-label={`Photo de cet arrêt indisponible — ${stopName}`}
      >
        <svg
          viewBox="0 0 400 220"
          className="h-full w-full object-cover opacity-85"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="shelterSky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.04" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <rect width="400" height="220" fill="url(#shelterSky)" className="text-emerald-700 dark:text-emerald-400" />
          {/* Road & horizon */}
          <path d="M0 172 H400" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" className="text-slate-400" />
          <path d="M24 188 H376" stroke="currentColor" strokeOpacity="0.15" strokeWidth="1.5" strokeDasharray="10 8" className="text-slate-400" />
          {/* Stylized SOTRA Bus Shelter */}
          <g className="text-emerald-700 dark:text-emerald-400" stroke="currentColor" fill="none" strokeWidth="2.2">
            <path d="M112 72 L276 72 L286 84 L102 84 Z" fill="currentColor" fillOpacity="0.12" />
            <line x1="120" y1="84" x2="120" y2="172" />
            <line x1="268" y1="84" x2="268" y2="172" />
            <rect x="138" y="138" width="96" height="8" rx="2" fill="currentColor" fillOpacity="0.15" />
            <line x1="146" y1="146" x2="146" y2="172" />
            <line x1="226" y1="146" x2="226" y2="172" />
            {/* Totem pole */}
            <line x1="298" y1="62" x2="298" y2="172" strokeWidth="2.5" />
            <rect x="284" y="62" width="28" height="22" rx="4" fill="currentColor" fillOpacity="0.18" />
          </g>
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-end p-4 text-center bg-gradient-to-t from-slate-900/70 via-slate-900/20 to-transparent">
          <p className="text-sm font-semibold text-white">Photo de cet arrêt indisponible</p>
          <p className="mt-0.5 text-xs text-slate-200">
            {stopName} · {commune}
          </p>
        </div>
      </div>
    );
  }

  const kindLabel =
    photo.kind === 'exact'
      ? 'Photo réelle du lieu'
      : photo.kind === 'landmark'
      ? 'Repère à proximité'
      : 'Illustration matériel SOTRA';

  return (
    <div className="space-y-1.5">
      <div
        className={`group relative w-full ${aspectClass} overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900`}
      >
        {!loaded && (
          <div className="absolute inset-0 animate-pulse bg-slate-200 dark:bg-slate-800" aria-hidden="true" />
        )}

        <img
          src={photo.url}
          alt={`${photo.caption} (${stopName}, ${commune})`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover transition-opacity duration-200 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Measured contrast scrim at bottom */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 pt-10">
          <p className="text-xs font-medium text-emerald-300">
            {kindLabel}
            {photo.landmarkNote ? ` · ${photo.landmarkNote}` : ''}
          </p>
          <p className="mt-0.5 line-clamp-2 text-xs text-white/95">{photo.caption}</p>
        </div>

        {onExpand && (
          <button
            type="button"
            onClick={onExpand}
            className="sotra-transition absolute right-2.5 top-2.5 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-slate-950/70 text-white backdrop-blur-sm hover:bg-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            aria-label={`Agrandir la photo : ${photo.caption}`}
            title="Voir en plein écran"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {showCredit && (
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            Crédit : {photo.author || 'Contributeur'} · {photo.license} · {photo.sourceName}
          </span>
          <a
            href={photo.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Source
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </div>
  );
};
