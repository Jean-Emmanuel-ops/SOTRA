import React, { useMemo, useState } from 'react';
import { Camera, Crosshair, MapPin, Search } from 'lucide-react';
import { BUS_STOPS, COMMUNES_LIST } from '../data/sotraData';
import { formatDistanceKm, haversineKm } from '../services/routingEngine';
import type { BusStop, Commune } from '../types/sotra';
import { ResilientPhoto } from './ResilientPhoto';

interface DiscoverStopsGalleryProps {
  userCoords: [number, number] | null;
  onRequestLocation: () => void;
  onSelectStop: (stop: BusStop) => void;
  onOpenLightbox: (stop: BusStop, index: number) => void;
}

const INITIAL_BATCH = 9;

export const DiscoverStopsGallery: React.FC<DiscoverStopsGalleryProps> = ({
  userCoords,
  onRequestLocation,
  onSelectStop,
  onOpenLightbox,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCommune, setSelectedCommune] = useState<Commune | 'Toutes'>('Toutes');
  const [onlyWithPhotos, setOnlyWithPhotos] = useState(false);
  const [sortByProximity, setSortByProximity] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);

  const filteredStops = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = BUS_STOPS.filter((stop) => {
      if (selectedCommune !== 'Toutes' && stop.commune !== selectedCommune) return false;
      if (onlyWithPhotos && stop.photos.length === 0) return false;
      if (!q) return true;
      return (
        stop.name.toLowerCase().includes(q) ||
        stop.commune.toLowerCase().includes(q) ||
        stop.landmarks.some((l) => l.toLowerCase().includes(q)) ||
        stop.lines.some((line) => line.toLowerCase().includes(q))
      );
    });
    if (sortByProximity && userCoords) {
      return [...list].sort(
        (a, b) => haversineKm(userCoords, a.coords) - haversineKm(userCoords, b.coords)
      );
    }
    return list;
  }, [onlyWithPhotos, search, selectedCommune, sortByProximity, userCoords]);

  const visibleStops = filteredStops.slice(0, visibleCount);

  return (
    <section id="decouvrir" className="space-y-5" aria-labelledby="gallery-heading">
      <div className="flex flex-col justify-between gap-4 border-b-2 border-[#e2e2e4] pb-4 sm:flex-row sm:items-end dark:border-[#2c2c30]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4e7a14] dark:text-[#78ac2e]">
            Photothèque &amp; repérage urbain d’Abidjan
          </p>
          <h2 id="gallery-heading" className="mt-1 font-display text-2xl font-bold tracking-tight text-[#1c1c1e] dark:text-[#f2f2f4]">
            Découvrir les arrêts
          </h2>
          <p className="mt-1 text-sm text-[#545456] dark:text-[#b4b4b8]">
            Explorez les gares routières, embarcadères lagunaires et repères de proximité par commune.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#545456] dark:text-[#b4b4b8]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(INITIAL_BATCH);
              }}
              placeholder="Rechercher gare, arrêt, repère..."
              className="min-h-[44px] w-full rounded-xl border-2 border-[#e2e2e4] bg-white pl-9 pr-3 text-sm text-[#1c1c1e] placeholder:text-[#545456]/60 focus:border-[#4e7a14] focus:outline-none dark:border-[#2c2c30] dark:bg-[#18181b] dark:text-[#f2f2f4] dark:focus:border-[#78ac2e]"
              aria-label="Rechercher une gare ou un arrêt par nom"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              if (!userCoords) onRequestLocation();
              setSortByProximity((v) => !v);
            }}
            className={`sotra-transition inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-semibold ${
              sortByProximity && userCoords
                ? 'border-[#4e7a14] bg-[#eef5e4] text-[#4e7a14] dark:border-[#78ac2e] dark:bg-[#1f2a12] dark:text-[#78ac2e]'
                : 'border-[#e2e2e4] bg-white text-[#1c1c1e] hover:border-[#4e7a14] hover:bg-[#eef5e4]/50 dark:border-[#2c2c30] dark:bg-[#18181b] dark:text-[#f2f2f4]'
            }`}
          >
            <Crosshair className="h-4 w-4" />
            <span className="whitespace-nowrap">Près de moi</span>
          </button>

          <button
            type="button"
            onClick={() => setOnlyWithPhotos((v) => !v)}
            className={`sotra-transition inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs font-semibold ${
              onlyWithPhotos
                ? 'border-[#4e7a14] bg-[#eef5e4] text-[#4e7a14] dark:border-[#78ac2e] dark:bg-[#1f2a12] dark:text-[#78ac2e]'
                : 'border-[#e2e2e4] bg-white text-[#1c1c1e] hover:border-[#4e7a14] hover:bg-[#eef5e4]/50 dark:border-[#2c2c30] dark:bg-[#18181b] dark:text-[#f2f2f4]'
            }`}
          >
            <Camera className="h-4 w-4" />
            <span className="whitespace-nowrap">Avec photo vérifiée</span>
          </button>
        </div>
      </div>

      {/* Commune Filter Tabs */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrer les arrêts par commune">
        <button
          type="button"
          onClick={() => {
            setSelectedCommune('Toutes');
            setVisibleCount(INITIAL_BATCH);
          }}
          className={`sotra-transition min-h-[38px] rounded-full border-2 px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
            selectedCommune === 'Toutes'
              ? 'border-[#4e7a14] bg-[#4e7a14] text-white'
              : 'border-[#e2e2e4] bg-white text-[#545456] hover:border-[#4e7a14] hover:text-[#1c1c1e] dark:border-[#2c2c30] dark:bg-[#18181b] dark:text-[#b4b4b8]'
          }`}
        >
          Toutes les communes ({BUS_STOPS.length})
        </button>

        {COMMUNES_LIST.map((commune) => {
          const count = BUS_STOPS.filter((s) => s.commune === commune).length;
          if (count === 0) return null;
          const active = selectedCommune === commune;
          return (
            <button
              key={commune}
              type="button"
              onClick={() => {
                setSelectedCommune(commune);
                setVisibleCount(INITIAL_BATCH);
              }}
              className={`sotra-transition min-h-[38px] rounded-full border-2 px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                active
                  ? 'border-[#4e7a14] bg-[#4e7a14] text-white'
                  : 'border-[#e2e2e4] bg-white text-[#545456] hover:border-[#4e7a14] hover:text-[#1c1c1e] dark:border-[#2c2c30] dark:bg-[#18181b] dark:text-[#b4b4b8]'
              }`}
            >
              {commune} ({count})
            </button>
          );
        })}
      </div>

      {/* Gallery Grid */}
      {filteredStops.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#e2e2e4] bg-white p-8 text-center dark:border-[#2c2c30] dark:bg-[#18181b]">
          <p className="font-display text-base font-semibold text-[#1c1c1e] dark:text-[#f2f2f4]">
            Aucun arrêt ne correspond à votre recherche.
          </p>
          <p className="mt-1 text-sm text-[#545456] dark:text-[#b4b4b8]">
            Essayez un autre nom de commune ou réinitialisez les filtres.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCommune('Toutes');
              setOnlyWithPhotos(false);
            }}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#4e7a14] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4e7a14]/90"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visibleStops.map((stop) => (
              <article
                key={stop.id}
                className="flex flex-col justify-between rounded-2xl border-2 border-[#e2e2e4] bg-white p-4 transition-colors hover:border-[#78ac2e] dark:border-[#2c2c30] dark:bg-[#18181b] dark:hover:border-[#78ac2e]"
              >
                <div>
                  <ResilientPhoto
                    photo={stop.photos[0]}
                    stopName={stop.name}
                    commune={stop.commune}
                    aspectClass="aspect-[16/10]"
                    onExpand={stop.photos[0] ? () => onOpenLightbox(stop, 0) : undefined}
                  />

                  <div className="mt-3">
                    <p className="text-xs font-semibold text-[#4e7a14] dark:text-[#78ac2e]">
                      {stop.commune} · {stop.photos.length} photo{stop.photos.length > 1 ? 's' : ''}
                      {' · '}Lignes {stop.lines.join(', ')}
                      {userCoords ? ` · ${formatDistanceKm(haversineKm(userCoords, stop.coords))}` : ''}
                    </p>
                    <h3 className="mt-1 font-display text-base font-bold text-[#1c1c1e] dark:text-[#f2f2f4]">
                      {stop.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#545456] dark:text-[#b4b4b8]">
                      {stop.description}
                    </p>
                    <p className="mt-2 flex items-start gap-1.5 text-xs text-[#545456] dark:text-[#b4b4b8]">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4e7a14] dark:text-[#78ac2e]" />
                      <span className="line-clamp-1">{stop.landmarks.join(' · ')}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-[#e2e2e4] pt-3 dark:border-[#2c2c30]">
                  <button
                    type="button"
                    onClick={() => onSelectStop(stop)}
                    className="sotra-transition flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#4e7a14] px-3 py-2 text-xs font-semibold text-white hover:bg-[#4e7a14]/90"
                  >
                    Ouvrir la fiche complète
                  </button>
                  {stop.photos.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenLightbox(stop, 0)}
                      className="sotra-transition inline-flex min-h-[44px] items-center justify-center rounded-xl border-2 border-[#4e7a14] bg-white px-3 py-2 text-xs font-semibold text-[#1c1c1e] hover:bg-[#eef5e4] dark:border-[#78ac2e] dark:bg-[#121214] dark:text-[#f2f2f4] dark:hover:bg-[#1f2a12]"
                    >
                      Plein écran
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>

          {visibleCount < filteredStops.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 6)}
                className="sotra-transition min-h-[48px] rounded-xl border-2 border-[#4e7a14] bg-white px-6 py-2.5 text-sm font-semibold text-[#1c1c1e] hover:bg-[#eef5e4] dark:border-[#78ac2e] dark:bg-[#121214] dark:text-[#f2f2f4] dark:hover:bg-[#1f2a12]"
              >
                Afficher plus d’arrêts ({filteredStops.length - visibleCount} restants)
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
