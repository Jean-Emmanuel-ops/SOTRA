import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck, Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import { BUS_LINES, BUS_STOPS } from '../data/sotraData';
import type { NotificationCategory, NotificationPrefs, SmartNotification } from '../types/sotra';

interface NotificationsCenterProps {
  notifications: SmartNotification[];
  prefs: NotificationPrefs;
  favoriteLines: string[];
  favoriteStops: string[];
  onTogglePref: (key: keyof NotificationPrefs) => void;
  onToggleFavLine: (code: string) => void;
  onToggleFavStop: (stopId: string) => void;
  onMarkAllRead: () => void;
  onClearHistory: () => void;
  onSimulateAlert: (category: NotificationCategory) => void;
}

const PREF_LABELS: Array<{ key: keyof Omit<NotificationPrefs, 'voiceAutoAnnounce'>; label: string }> = [
  { key: 'approach', label: 'Approche d’un bus suivi' },
  { key: 'arrival', label: 'Arrivée imminente à l’arrêt de descente' },
  { key: 'delay', label: 'Retards et ralentissements' },
  { key: 'reroute', label: 'Changements d’itinéraire' },
  { key: 'incident', label: 'Incidents de circulation' },
  { key: 'interruption', label: 'Interruptions de service' },
  { key: 'transfer', label: 'Rappels de correspondance' },
];

export const NotificationsCenter: React.FC<NotificationsCenterProps> = ({
  notifications,
  prefs,
  favoriteLines,
  favoriteStops,
  onTogglePref,
  onToggleFavLine,
  onToggleFavStop,
  onMarkAllRead,
  onClearHistory,
  onSimulateAlert,
}) => {
  const [lineQuery, setLineQuery] = useState('');

  const filteredLines = useMemo(() => {
    const q = lineQuery.trim().toLowerCase();
    if (!q) return BUS_LINES;
    return BUS_LINES.filter(
      (line) =>
        line.code.toLowerCase().includes(q) || line.name.toLowerCase().includes(q)
    );
  }, [lineQuery]);

  return (
    <section id="notifications" className="space-y-6" aria-labelledby="notif-heading">
      <div className="flex flex-col justify-between gap-4 border-b-2 border-[#e2e2e4] pb-4 sm:flex-row sm:items-end dark:border-[#2c2c30]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#4e7a14] dark:text-[#78ac2e]">
            Alertes trajets &amp; suivi personnalisé
          </p>
          <h2 id="notif-heading" className="mt-1 font-display text-2xl font-bold tracking-tight text-[#1c1c1e] dark:text-[#f2f2f4]">
            Centre de notifications intelligentes
          </h2>
          <p className="mt-1 text-sm text-[#545456] dark:text-[#b4b4b8]">
            Suivez vos lignes et arrêts favoris. Les alertes de démonstration sont explicitement signalées comme simulées.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSimulateAlert('arrival')}
            className="sotra-transition min-h-[44px] rounded-xl bg-[#4e7a14] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4e7a14]/90"
          >
            Tester une alerte de descente
          </button>
          <button
            type="button"
            onClick={onMarkAllRead}
            className="sotra-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#4e7a14] bg-white px-3.5 py-2 text-xs font-semibold text-[#1c1c1e] hover:bg-[#eef5e4] dark:border-[#78ac2e] dark:bg-[#121214] dark:text-[#f2f2f4] dark:hover:bg-[#1f2a12]"
          >
            <CheckCheck className="h-3.5 w-3.5 text-[#4e7a14] dark:text-[#78ac2e]" />
            Tout marquer lu
          </button>
          <button
            type="button"
            onClick={onClearHistory}
            className="sotra-transition inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#e2e2e4] bg-white px-3.5 py-2 text-xs font-semibold text-[#545456] hover:bg-[#f3f3f4] dark:border-[#2c2c30] dark:bg-[#18181b] dark:text-[#b4b4b8]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Effacer
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Notification History */}
        <div className="space-y-3 lg:col-span-7">
          <h3 className="font-display text-sm font-bold text-[#1c1c1e] dark:text-[#f2f2f4]">
            Historique des alertes ({notifications.length})
          </h3>

          {notifications.length === 0 ? (
            <div className="rounded-2xl border-2 border-[#e2e2e4] bg-white p-6 text-sm text-[#545456] dark:border-[#2c2c30] dark:bg-[#18181b] dark:text-[#b4b4b8]">
              Aucune notification dans l’historique. Sélectionnez un itinéraire ou testez une alerte ci-dessus.
            </div>
          ) : (
            <div className="divide-y divide-[#e2e2e4] overflow-hidden rounded-2xl border-2 border-[#e2e2e4] bg-white dark:divide-[#2c2c30] dark:border-[#2c2c30] dark:bg-[#18181b]">
              {notifications.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 ${
                    !item.read ? 'bg-[#eef5e4]/50 dark:bg-[#1f2a12]/40' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-[#4e7a14] dark:text-[#78ac2e]" />
                      <span className="font-display text-sm font-bold text-[#1c1c1e] dark:text-[#f2f2f4]">
                        {item.title}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-[#545456] dark:text-[#b4b4b8]">
                      {item.isSimulated ? '[Simulation] · ' : ''}
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#545456] dark:text-[#b4b4b8]">
                    {item.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Favorites & Preferences */}
        <div className="space-y-4 lg:col-span-5">
          {/* Notification Preferences */}
          <div className="rounded-2xl border-2 border-[#e2e2e4] bg-white p-4 sm:p-5 dark:border-[#2c2c30] dark:bg-[#18181b]">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#4e7a14] dark:text-[#78ac2e]" />
              <h3 className="font-display text-sm font-bold text-[#1c1c1e] dark:text-[#f2f2f4]">
                Paramètres des alertes
              </h3>
            </div>

            <div className="mt-3 space-y-2">
              {PREF_LABELS.map(({ key, label }) => (
                <label
                  key={key}
                  className="flex min-h-[40px] cursor-pointer items-center justify-between gap-3 rounded-xl px-2 py-1 hover:bg-[#f3f3f4] dark:hover:bg-[#1c1c1f]"
                >
                  <span className="text-xs font-medium text-[#1c1c1e] dark:text-[#f2f2f4]">{label}</span>
                  <input
                    type="checkbox"
                    checked={prefs[key]}
                    onChange={() => onTogglePref(key)}
                    className="h-4 w-4 rounded border-[#e2e2e4] accent-[#4e7a14]"
                  />
                </label>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#e2e2e4] pt-3 dark:border-[#2c2c30]">
              <button
                type="button"
                onClick={() => onSimulateAlert('delay')}
                className="min-h-[36px] rounded-full border-2 border-[#e2e2e4] px-3 py-1 text-[11px] font-semibold text-[#545456] hover:border-[#4e7a14] hover:text-[#1c1c1e] dark:border-[#2c2c30] dark:text-[#b4b4b8] dark:hover:border-[#78ac2e]"
              >
                Simuler retard
              </button>
              <button
                type="button"
                onClick={() => onSimulateAlert('reroute')}
                className="min-h-[36px] rounded-full border-2 border-[#e2e2e4] px-3 py-1 text-[11px] font-semibold text-[#545456] hover:border-[#4e7a14] hover:text-[#1c1c1e] dark:border-[#2c2c30] dark:text-[#b4b4b8] dark:hover:border-[#78ac2e]"
              >
                Simuler déviation
              </button>
              <button
                type="button"
                onClick={() => onSimulateAlert('interruption')}
                className="min-h-[36px] rounded-full border-2 border-[#e2e2e4] px-3 py-1 text-[11px] font-semibold text-[#545456] hover:border-[#4e7a14] hover:text-[#1c1c1e] dark:border-[#2c2c30] dark:text-[#b4b4b8] dark:hover:border-[#78ac2e]"
              >
                Simuler interruption
              </button>
            </div>
          </div>

          {/* Favorite Lines */}
          <div className="rounded-2xl border-2 border-[#e2e2e4] bg-white p-4 sm:p-5 dark:border-[#2c2c30] dark:bg-[#18181b]">
            <h3 className="font-display text-sm font-bold text-[#1c1c1e] dark:text-[#f2f2f4]">
              Lignes suivies ({favoriteLines.length})
            </h3>
            <div className="relative mt-2">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#545456]" />
              <input
                type="search"
                value={lineQuery}
                onChange={(e) => setLineQuery(e.target.value)}
                placeholder={`Filtrer ${BUS_LINES.length} lignes (ex. 710, Bassam, 405...)`}
                className="min-h-[38px] w-full rounded-xl border-2 border-[#e2e2e4] bg-[#f8f8f8] pl-8 pr-3 text-xs text-[#1c1c1e] placeholder:text-[#545456]/70 focus:border-[#4e7a14] focus:outline-none dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#f2f2f4]"
              />
            </div>
            <div className="mt-2.5 flex max-h-44 flex-wrap gap-2 overflow-y-auto pr-1">
              {filteredLines.map((line) => {
                const active = favoriteLines.includes(line.code);
                return (
                  <button
                    key={line.code}
                    type="button"
                    title={line.name}
                    onClick={() => onToggleFavLine(line.code)}
                    className={`sotra-transition min-h-[38px] rounded-xl border-2 px-3 py-1.5 font-mono text-xs font-bold ${
                      active
                        ? 'border-transparent text-white'
                        : 'border-[#e2e2e4] bg-[#f8f8f8] text-[#545456] hover:border-[#4e7a14] dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#b4b4b8]'
                    }`}
                    style={active ? { backgroundColor: line.color } : undefined}
                  >
                    Ligne {line.code}
                  </button>
                );
              })}
            </div>

            <h3 className="mt-4 font-display text-sm font-bold text-[#1c1c1e] dark:text-[#f2f2f4]">
              Arrêts suivis ({favoriteStops.length})
            </h3>
            <div className="mt-2 max-h-40 space-y-1 overflow-y-auto pr-1">
              {BUS_STOPS.map((stop) => {
                const active = favoriteStops.includes(stop.id);
                return (
                  <label
                    key={stop.id}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-xs hover:bg-[#f3f3f4] dark:hover:bg-[#1c1c1f]"
                  >
                    <span className="truncate text-[#1c1c1e] dark:text-[#f2f2f4]">
                      {stop.name} <span className="text-[#545456] dark:text-[#b4b4b8]">({stop.commune})</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => onToggleFavStop(stop.id)}
                      className="h-4 w-4 shrink-0 rounded border-[#e2e2e4] accent-[#4e7a14]"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
