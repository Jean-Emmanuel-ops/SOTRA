import React from 'react';
import { Clock, Users } from 'lucide-react';
import type { RouteOption, SimulatedBus } from '../types/sotra';
import { SotraVehicleIcon } from './SotraVehicleIcon';

interface BusSimulationPanelProps {
  buses: SimulatedBus[];
  selectedRoute?: RouteOption;
  onFocusStopId: (stopId: string) => void;
}

export const BusSimulationPanel: React.FC<BusSimulationPanelProps> = ({
  buses,
  selectedRoute,
  onFocusStopId,
}) => {
  const activeLines = new Set(selectedRoute?.segments.map((s) => s.line.code) ?? []);
  const relevantBuses =
    activeLines.size > 0
      ? buses.filter((b) => activeLines.has(b.lineCode))
      : buses.slice(0, 6);

  return (
    <div className="rounded-2xl border-2 border-[#e2e2e4] bg-white p-4 sm:p-5 dark:border-[#2c2c30] dark:bg-[#18181b]">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-display text-sm font-bold text-[#1c1c1e] dark:text-[#f2f2f4]">
            Suivi simulé des véhicules {activeLines.size > 0 ? `(Lignes ${Array.from(activeLines).join(', ')})` : ''}
          </h3>
          <p className="mt-0.5 text-xs font-medium text-[#b57c00] dark:text-[#f2a900]">
            Démonstration : positions et affluence simulées (prêt pour raccordement GPS officiel SOTRA)
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {relevantBuses.slice(0, 4).map((bus) => {
          const occupancyTone =
            bus.occupancy === 'Faible'
              ? 'text-[#4e7a14] dark:text-[#78ac2e]'
              : bus.occupancy === 'Modéré'
              ? 'text-[#b57c00] dark:text-[#f2a900]'
              : 'text-[#c8321e] dark:text-[#ff6b57]';

          const occupancyPercent =
            bus.occupancy === 'Faible' ? 30 : bus.occupancy === 'Modéré' ? 62 : 90;

          const occupancyBarColor =
            bus.occupancy === 'Faible'
              ? 'bg-[#78ac2e]'
              : bus.occupancy === 'Modéré'
              ? 'bg-[#f2a900]'
              : 'bg-[#c8321e]';

          return (
            <button
              key={bus.id}
              type="button"
              onClick={() => onFocusStopId(bus.nextStopId)}
              className="sotra-transition flex flex-col justify-between rounded-2xl border-2 border-[#e2e2e4] bg-[#f8f8f8] p-3.5 text-left hover:border-[#4e7a14] hover:bg-[#eef5e4]/50 dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:hover:border-[#78ac2e] dark:hover:bg-[#1f2a12]/40"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="inline-flex h-7 min-w-11 shrink-0 items-center justify-center gap-1 rounded-lg px-2 font-mono text-xs font-bold text-white shadow-xs"
                    style={{ backgroundColor: bus.lineColor }}
                  >
                    <SotraVehicleIcon mode={bus.mode} className="h-3.5 w-3.5 shrink-0" />
                    <span>{bus.lineCode}</span>
                  </span>
                  <span className="truncate text-xs font-semibold text-[#1c1c1e] dark:text-[#f2f2f4]">
                    → {bus.destinationName}
                  </span>
                </div>
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[#545456] dark:text-[#b4b4b8]">
                  {bus.mode === 'navette' ? 'Navette' : bus.mode === 'express' ? 'Express' : bus.mode === 'lagunaire' ? 'Bateau' : 'Monbus'}
                </span>
              </div>

              <div className="mt-2.5 space-y-2 text-xs text-[#545456] dark:text-[#b4b4b8]">
                <p className="flex items-center gap-1.5 truncate">
                  <SotraVehicleIcon
                    mode={bus.mode}
                    className="h-3.5 w-3.5 shrink-0 text-[#4e7a14] dark:text-[#78ac2e]"
                  />
                  <span className="truncate">Prochain arrêt : {bus.nextStopName}</span>
                </p>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-[#1c1c1e] dark:text-[#f2f2f4]">
                    <Clock className="h-3.5 w-3.5 text-[#4e7a14] dark:text-[#78ac2e]" />
                    ~{bus.etaMinutes} min
                  </span>
                  <span className={`inline-flex items-center gap-1 font-semibold ${occupancyTone}`}>
                    <Users className="h-3.5 w-3.5" />
                    {bus.occupancy} (simulé)
                  </span>
                </div>

                {/* Jauge de remplissage style Akwaba Bus */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#545456] dark:text-[#b4b4b8]">
                    <span>Remplissage estimé</span>
                    <span className="font-mono font-semibold">{occupancyPercent}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e2e2e4] dark:bg-[#2c2c30]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${occupancyBarColor}`}
                      style={{ width: `${occupancyPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
