import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Bus, CheckCircle2, MapPin, Navigation, Search, XCircle } from 'lucide-react';
import { OFFICIAL_LINES_CATALOG } from '../data/officialLinesCatalog';
import { BUS_LINES } from '../data/sotraData';
import type { LineCatalogCategory, OfficialLineCatalogEntry } from '../types/sotra';
import { getLineTariffInfo } from '../utils/sotraTariffs';
import { SotraVehicleIcon } from './SotraVehicleIcon';

interface LinesDirectorySectionProps {
  onLoadLineTrip: (originStopId: string, destinationStopId: string, lineCode: string) => void;
}

const LINE_COLOR_BY_CODE = new Map(BUS_LINES.map((l) => [l.code, l]));

const CATEGORY_TABS: Array<{ id: 'all' | LineCatalogCategory; label: string }> = [
  { id: 'all', label: 'Toutes' },
  { id: 'monbus', label: 'Monbus' },
  { id: 'express', label: 'Express' },
  { id: 'navette', label: 'Navettes' },
  { id: 'lagunaire', label: 'Lagunaire' },
  { id: 'interieur', label: 'Intérieur' },
];

const CATEGORY_LABELS: Record<LineCatalogCategory, string> = {
  monbus: 'Monbus',
  express: 'Express',
  navette: 'Navette',
  lagunaire: 'Lagunaire',
  interieur: 'Réseau intérieur',
};

export const LinesDirectorySection: React.FC<LinesDirectorySectionProps> = ({
  onLoadLineTrip,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | LineCatalogCategory>('all');
  const [showAll, setShowAll] = useState(false);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: OFFICIAL_LINES_CATALOG.length };
    for (const entry of OFFICIAL_LINES_CATALOG) {
      counts[entry.category] = (counts[entry.category] || 0) + 1;
    }
    return counts;
  }, []);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OFFICIAL_LINES_CATALOG.filter((entry) => {
      if (activeCategory !== 'all' && entry.category !== activeCategory) return false;
      if (!q) return true;
      if (entry.code.toLowerCase().includes(q)) return true;
      if (entry.title.toLowerCase().includes(q)) return true;
      if (entry.cityNote && entry.cityNote.toLowerCase().includes(q)) return true;
      return entry.variants.some(
        (v) => v.aller.toLowerCase().includes(q) || v.retour.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, query]);

  const isFiltered = query.trim().length > 0 || activeCategory !== 'all';
  const visibleEntries =
    isFiltered || showAll ? filteredEntries : filteredEntries.slice(0, 12);

  return (
    <section id="lignes" className="space-y-6" aria-labelledby="lines-directory-heading">
      <div className="flex flex-col justify-between gap-4 border-b-2 border-[#e2e2e4] pb-4 sm:flex-row sm:items-end dark:border-[#2c2c30]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4e7a14] dark:text-[#78ac2e]">
            Répertoire officiel des liaisons
          </p>
          <h2
            id="lines-directory-heading"
            className="mt-1 font-display text-2xl font-bold tracking-tight text-[#1c1c1e] dark:text-[#f2f2f4]"
          >
            Annuaire des lignes SOTRA ({OFFICIAL_LINES_CATALOG.length})
          </h2>
          <p className="mt-1 text-sm text-[#545456] dark:text-[#b4b4b8]">
            Consultez toutes les lignes Monbus, Express, Navettes, Lagunaire et Intérieur avec leurs sens Aller / Retour.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#545456]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher n°, commune, terminus (ex. 710, Bassam...)"
            className="min-h-[44px] w-full rounded-xl border-2 border-[#e2e2e4] bg-white pl-9 pr-3 text-xs text-[#1c1c1e] placeholder:text-[#545456]/70 focus:border-[#4e7a14] focus:outline-none dark:border-[#2c2c30] dark:bg-[#18181b] dark:text-[#f2f2f4]"
            aria-label="Rechercher une ligne SOTRA"
          />
        </div>
      </div>

      {/* Grille tarifaire & cartes par tranche de numérotation */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-2xl border-2 border-[#78ac2e]/60 bg-[#eef5e4]/70 px-4 py-3 dark:border-[#78ac2e]/40 dark:bg-[#1f2a12]/50">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-[#4e7a14] dark:text-[#78ac2e]">
              Lignes 00 à 599
            </span>
            <span className="font-mono text-sm font-extrabold text-[#1c1c1e] dark:text-[#f2f2f4]">
              200 FCFA
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[11px] font-medium text-[#1c1c1e] dark:text-[#f2f2f4]">
            <span className="inline-flex items-center gap-1 text-[#4e7a14] dark:text-[#78ac2e]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Carte Étudiant passe
            </span>
            <span className="inline-flex items-center gap-1 text-[#4e7a14] dark:text-[#78ac2e]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Carte Liberté passe
            </span>
          </p>
        </div>

        <div className="rounded-2xl border-2 border-[#e2e2e4] bg-[#f8f8f8] px-4 py-3 dark:border-[#2c2c30] dark:bg-[#18181b]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-[#1c1c1e] dark:text-[#f2f2f4]">
              Lignes 600 à 699
            </span>
            <span className="font-mono text-sm font-extrabold text-[#1c1c1e] dark:text-[#f2f2f4]">
              200 FCFA
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1 text-[#c8321e] dark:text-[#ff6b57]">
              <XCircle className="h-3.5 w-3.5" /> Étudiant ne passe pas
            </span>
            <span className="inline-flex items-center gap-1 text-[#4e7a14] dark:text-[#78ac2e]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Carte Liberté passe
            </span>
          </p>
        </div>

        <div className="rounded-2xl border-2 border-[#e2e2e4] bg-[#f8f8f8] px-4 py-3 dark:border-[#2c2c30] dark:bg-[#18181b]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-[#1c1c1e] dark:text-[#f2f2f4]">
              Lignes 700 et +
            </span>
            <span className="font-mono text-sm font-extrabold text-[#1c1c1e] dark:text-[#f2f2f4]">
              500 FCFA
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1 text-[#c8321e] dark:text-[#ff6b57]">
              <XCircle className="h-3.5 w-3.5" /> Étudiant ne passe pas
            </span>
            <span className="inline-flex items-center gap-1 text-[#4e7a14] dark:text-[#78ac2e]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Carte Liberté passe
            </span>
          </p>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrer par catégorie de ligne">
        {CATEGORY_TABS.map((tab) => {
          const active = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveCategory(tab.id);
                setShowAll(false);
              }}
              className={`sotra-transition min-h-[40px] rounded-full border-2 px-4 py-1.5 text-xs font-semibold ${
                active
                  ? 'border-[#4e7a14] bg-[#4e7a14] text-white'
                  : 'border-[#e2e2e4] bg-white text-[#545456] hover:border-[#4e7a14] hover:text-[#1c1c1e] dark:border-[#2c2c30] dark:bg-[#18181b] dark:text-[#b4b4b8] dark:hover:border-[#78ac2e]'
              }`}
            >
              {tab.label}{' '}
              <span className="font-mono opacity-85">({categoryCounts[tab.id] || 0})</span>
            </button>
          );
        })}
      </div>

      {filteredEntries.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#e2e2e4] bg-white p-6 text-sm text-[#545456] dark:border-[#2c2c30] dark:bg-[#18181b] dark:text-[#b4b4b8]">
          Aucune ligne SOTRA ne correspond à « {query} ». Essayez un numéro (ex. 010, 405, 730) ou un quartier.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleEntries.map((entry: OfficialLineCatalogEntry) => {
              const busLine = LINE_COLOR_BY_CODE.get(entry.code);
              const badgeColor =
                busLine?.color || (entry.category === 'interieur' ? '#545456' : '#4e7a14');
              const canLoadTrip = Boolean(entry.originStopId && entry.destinationStopId);
              const tariff = getLineTariffInfo(
                entry.code,
                entry.category === 'lagunaire' ? 'lagunaire' : undefined
              );

              return (
                <article
                  key={entry.code}
                  className="flex flex-col justify-between rounded-2xl border-2 border-[#e2e2e4] bg-white p-4 dark:border-[#2c2c30] dark:bg-[#18181b]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="inline-flex h-9 min-w-12 shrink-0 items-center justify-center gap-1 rounded-xl px-2.5 font-mono text-sm font-bold tabular-nums text-white"
                          style={{ backgroundColor: badgeColor }}
                        >
                          {entry.category === 'lagunaire' && (
                            <SotraVehicleIcon mode="lagunaire" className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>{entry.code}</span>
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-display text-sm font-bold leading-snug text-[#1c1c1e] dark:text-[#f2f2f4]">
                            {entry.title}
                          </h3>
                          <p className="mt-0.5 text-[11px] font-medium text-[#545456] dark:text-[#b4b4b8]">
                            {CATEGORY_LABELS[entry.category]} ·{' '}
                            <strong className="font-mono text-[#1c1c1e] dark:text-[#f2f2f4]">
                              {tariff.fareFcfa} FCFA
                            </strong>
                            {busLine ? ` · ${busLine.stopIds.length} arrêts` : ''}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          tariff.studentCardAccepted
                            ? 'text-[#4e7a14] dark:text-[#78ac2e]'
                            : 'text-[#c8321e] dark:text-[#ff6b57]'
                        }`}
                      >
                        {tariff.studentCardAccepted ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 shrink-0" />
                        )}
                        Carte Étudiant : {tariff.studentCardAccepted ? 'Passe' : 'Ne passe pas'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#4e7a14] dark:text-[#78ac2e]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        Carte Liberté : {tariff.liberteCardAccepted ? 'Passe' : 'Non'}
                      </span>
                    </div>

                    {entry.cityNote && (
                      <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-[#4e7a14] dark:text-[#78ac2e]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span>{entry.cityNote}</span>
                      </p>
                    )}

                    <div className="mt-3 space-y-2 border-t border-[#e2e2e4] pt-3 dark:border-[#2c2c30]">
                      {entry.variants.map((variant, idx) => (
                        <div
                          key={`${entry.code}-v-${idx}`}
                          className="rounded-xl bg-[#f8f8f8] px-3 py-2 text-[11px] leading-relaxed text-[#1c1c1e] dark:bg-[#1c1c1f] dark:text-[#f2f2f4]"
                        >
                          <p className="flex items-start gap-1.5">
                            <Bus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4e7a14] dark:text-[#78ac2e]" />
                            <span>
                              <strong className="font-mono text-[#4e7a14] dark:text-[#78ac2e]">
                                {entry.code} :
                              </strong>{' '}
                              {variant.aller}
                            </span>
                          </p>
                          <p className="mt-1 flex items-start gap-1.5 text-[#545456] dark:text-[#b4b4b8]">
                            <ArrowLeftRight className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>
                              <strong className="font-mono">{entry.code} :</strong> {variant.retour}
                            </span>
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {canLoadTrip && entry.originStopId && entry.destinationStopId ? (
                    <div className="mt-3 flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onLoadLineTrip(
                            entry.originStopId!,
                            entry.destinationStopId!,
                            entry.code
                          )
                        }
                        className="sotra-transition inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4e7a14] px-3 py-2 text-xs font-semibold text-white hover:bg-[#4e7a14]/90"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        <span>Voir sur la carte</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onLoadLineTrip(
                            entry.destinationStopId!,
                            entry.originStopId!,
                            entry.code
                          )
                        }
                        className="sotra-transition inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border-2 border-[#4e7a14] bg-white px-3 py-2 text-xs font-semibold text-[#1c1c1e] hover:bg-[#eef5e4] dark:border-[#78ac2e] dark:bg-[#121214] dark:text-[#f2f2f4] dark:hover:bg-[#1f2a12]"
                        title="Charger le sens retour"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5 text-[#4e7a14] dark:text-[#78ac2e]" />
                        <span>Retour</span>
                      </button>
                    </div>
                  ) : (
                    <p className="mt-3 text-[11px] font-medium text-[#545456] dark:text-[#b4b4b8]">
                      Fiche informative · Hors carte Grand-Abidjan
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          {!isFiltered && filteredEntries.length > 12 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="sotra-transition min-h-[44px] rounded-xl border-2 border-[#4e7a14] bg-white px-6 py-2.5 text-xs font-semibold text-[#1c1c1e] hover:bg-[#eef5e4] dark:border-[#78ac2e] dark:bg-[#121214] dark:text-[#f2f2f4] dark:hover:bg-[#1f2a12]"
              >
                {showAll
                  ? 'Réduire la liste des lignes'
                  : `Afficher toutes les ${filteredEntries.length} lignes SOTRA`}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
