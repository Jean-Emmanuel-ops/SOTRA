import React from 'react';
import { ArrowLeft, ArrowRight, Bell, Check, Clock, Repeat, Ship, Volume2, Wallet, Zap } from 'lucide-react';
import { getStopById } from '../services/routingEngine';
import type { RouteCategory, TransitMode, TripPreferences } from '../types/sotra';
import { SotraVehicleIcon } from './SotraVehicleIcon';

interface TripParamsScreenProps {
  originId: string;
  destinationId: string;
  preferences: TripPreferences;
  onChangePreferences: (next: TripPreferences) => void;
  onBack: () => void;
  onConfirm: () => void;
}

const PRIORITY_OPTIONS: Array<{
  id: RouteCategory;
  title: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'fastest', title: 'Le plus rapide', icon: Clock },
  { id: 'cheapest', title: 'Moins cher', icon: Wallet },
  { id: 'direct', title: 'Direct', icon: Zap },
  { id: 'fewest_transfers', title: 'Moins de changements', icon: Repeat },
];

const MODE_OPTIONS: Array<{ id: TransitMode; label: string }> = [
  { id: 'monbus', label: 'Monbus' },
  { id: 'express', label: 'Express' },
  { id: 'navette', label: 'Navette' },
  { id: 'lagunaire', label: 'Bateau-bus' },
];

export const TripParamsScreen: React.FC<TripParamsScreenProps> = ({
  originId,
  destinationId,
  preferences,
  onChangePreferences,
  onBack,
  onConfirm,
}) => {
  const [subStep, setSubStep] = React.useState<1 | 2>(1);
  const [slideDir, setSlideDir] = React.useState<'next' | 'prev'>('next');
  const originStop = getStopById(originId);
  const destinationStop = getStopById(destinationId);

  const toggleMode = (mode: TransitMode) => {
    const exists = preferences.allowedModes.includes(mode);
    if (exists && preferences.allowedModes.length === 1) return;
    const nextModes = exists
      ? preferences.allowedModes.filter((m) => m !== mode)
      : [...preferences.allowedModes, mode];
    onChangePreferences({ ...preferences, allowedModes: nextModes });
  };

  const goToStep = (next: 1 | 2) => {
    setSlideDir(next > subStep ? 'next' : 'prev');
    setSubStep(next);
  };

  return (
    <div className="sotra-page-enter mx-auto max-w-xl space-y-3 sm:space-y-5">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (subStep === 2) goToStep(1);
            else onBack();
          }}
          className="sotra-transition inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#e5dcf5] bg-[#f1ecfa] px-3 py-1 text-xs font-semibold text-[#4b1c8c] hover:bg-[#e5dcf5] sm:min-h-[40px] sm:px-3.5 dark:border-[#2f2247] dark:bg-[#241838] dark:text-[#d6bcfa]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{subStep === 2 ? 'Préférences' : 'Retour'}</span>
        </button>

        {/* Mobile sub-step progress dots */}
        <div className="flex items-center gap-2 sm:hidden">
          <button
            type="button"
            onClick={() => goToStep(1)}
            aria-label="Priorité et modes"
            className={`h-2 rounded-full transition-all ${
              subStep === 1 ? 'w-6 bg-[#158a1c]' : 'w-2 bg-[#d6bcfa]'
            }`}
          />
          <button
            type="button"
            onClick={() => goToStep(2)}
            aria-label="Alertes"
            className={`h-2 rounded-full transition-all ${
              subStep === 2 ? 'w-6 bg-[#158a1c]' : 'w-2 bg-[#d6bcfa]'
            }`}
          />
        </div>

        <p className="text-xs font-bold text-[#1c8c24] dark:text-[#49e33b]">
          <span className="sm:hidden">{subStep === 1 ? 'Étape 2A / 3' : 'Étape 2B / 3'}</span>
          <span className="hidden sm:inline">Étape 2 / 3</span>
        </p>
      </div>

      {/* Trip Recap */}
      <div className="text-center">
        <h1 className="font-display text-xl font-extrabold tracking-tight text-[#1b1033] sm:text-2xl dark:text-[#f4f1fa]">
          <span className="sm:hidden">
            {subStep === 1 ? 'Comment voyagez-vous ?' : 'Vos alertes trajet'}
          </span>
          <span className="hidden sm:inline">Vos préférences</span>
        </h1>
        <p className="mt-0.5 truncate text-xs text-[#544b66] sm:mt-1 sm:text-sm dark:text-[#b9b0cb]">
          <strong className="text-[#4b1c8c] dark:text-[#d6bcfa]">{originStop?.name || originId}</strong>
          <span className="mx-1.5 font-bold text-[#1c8c24] dark:text-[#49e33b]">→</span>
          <strong className="text-[#4b1c8c] dark:text-[#d6bcfa]">{destinationStop?.name || destinationId}</strong>
        </p>
      </div>

      {/* Configuration Card — Sequential 2-page flow on Mobile, single unified card on Desktop */}
      <div className="space-y-4 overflow-hidden rounded-[22px] border border-[#e5dcf5] bg-white p-3.5 shadow-[0_14px_38px_-14px_rgba(75,28,140,0.16)] sm:space-y-6 sm:rounded-[26px] sm:p-6 dark:border-[#2f2247] dark:bg-[#1a1229]">
        {/* Section 1: Priority + Modes */}
        <div
          key={`step1-${subStep}`}
          className={`space-y-4 sm:block sm:space-y-6 ${
            subStep === 1
              ? slideDir === 'prev'
                ? 'sotra-slide-prev block'
                : 'sotra-slide-next block'
              : 'hidden'
          }`}
        >
          {/* Priority */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold text-[#4b1c8c] dark:text-[#d6bcfa]">
              Priorité
            </h2>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Priorité">
              {PRIORITY_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = preferences.priority === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onChangePreferences({ ...preferences, priority: opt.id })}
                    className={`sotra-transition flex min-h-[46px] items-center justify-between gap-1.5 rounded-2xl border-2 px-3 py-2 text-left text-xs font-bold ${
                      selected
                        ? 'border-[#158a1c] bg-[#eaf8e8] text-[#158a1c] dark:border-[#3fc12d] dark:bg-[#182e17] dark:text-[#49e33b]'
                        : 'border-[#e5dcf5] bg-[#f7f4fc] text-[#1b1033] dark:border-[#2f2247] dark:bg-[#231838] dark:text-[#f4f1fa]'
                    }`}
                  >
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{opt.title}</span>
                    </span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modes */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold text-[#4b1c8c] dark:text-[#d6bcfa]">
              Transports acceptés
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {MODE_OPTIONS.map((mode) => {
                const active = preferences.allowedModes.includes(mode.id);
                return (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleMode(mode.id)}
                    className={`sotra-transition flex min-h-[44px] items-center gap-2 rounded-2xl border-2 px-3 py-2 text-xs font-bold ${
                      active
                        ? 'border-[#4b1c8c] bg-[#f1ecfa] text-[#4b1c8c] dark:border-[#9f7aea] dark:bg-[#2a1d42] dark:text-[#e9d8fd]'
                        : 'border-[#e5dcf5] bg-[#f7f4fc] text-[#544b66] opacity-70 dark:border-[#2f2247] dark:bg-[#231838] dark:text-[#b9b0cb]'
                    }`}
                  >
                    {mode.id === 'lagunaire' ? (
                      <Ship className="h-4 w-4 shrink-0" />
                    ) : (
                      <SotraVehicleIcon mode={mode.id} className="h-4 w-4 shrink-0" />
                    )}
                    <span className="truncate">{mode.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Step 1 Action Bar */}
          <div className="flex gap-2 pt-1 sm:hidden">
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="sotra-transition flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[#4b1c8c] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#3c1573]"
            >
              <span>Alertes</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="sotra-transition flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#158a1c] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_-6px_rgba(21,138,28,0.5)] hover:bg-[#117317]"
            >
              <span>Rechercher</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Section 2: Alert Toggles */}
        <div
          key={`step2-${subStep}`}
          className={`sm:block ${
            subStep === 2 ? 'sotra-slide-next block' : 'hidden'
          }`}
        >
          <div className="divide-y divide-[#e5dcf5] sm:border-t sm:border-[#e5dcf5] sm:pt-2 dark:divide-[#2f2247] sm:dark:border-[#2f2247]">
            <label className="flex min-h-[54px] cursor-pointer items-center justify-between gap-3 py-2.5">
              <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#1b1033] dark:text-[#f4f1fa]">
                <Bell className="h-4 w-4 text-[#4b1c8c] dark:text-[#b794f4]" />
                <span>
                  Alerte avant ma descente
                  <span className="block text-[11px] text-[#544b66] sm:hidden dark:text-[#b9b0cb]">
                    Préparez votre carte quand le bus approche
                  </span>
                </span>
              </span>
              <input
                type="checkbox"
                checked={preferences.notifyApproach}
                onChange={() =>
                  onChangePreferences({ ...preferences, notifyApproach: !preferences.notifyApproach })
                }
                className="size-5 shrink-0 accent-[#158a1c]"
              />
            </label>

            <label className="flex min-h-[54px] cursor-pointer items-center justify-between gap-3 py-2.5">
              <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#1b1033] dark:text-[#f4f1fa]">
                <Volume2 className="h-4 w-4 text-[#4b1c8c] dark:text-[#b794f4]" />
                <span>
                  Annonce vocale auto
                  <span className="block text-[11px] text-[#544b66] sm:hidden dark:text-[#b9b0cb]">
                    Lecture à voix haute de votre arrêt
                  </span>
                </span>
              </span>
              <input
                type="checkbox"
                checked={preferences.voiceAutoAnnounce}
                onChange={() =>
                  onChangePreferences({
                    ...preferences,
                    voiceAutoAnnounce: !preferences.voiceAutoAnnounce,
                  })
                }
                className="size-5 shrink-0 accent-[#158a1c]"
              />
            </label>
          </div>
        </div>

        {/* Confirm CTA (Always visible on desktop, visible on Step 2 on mobile) */}
        <button
          type="button"
          onClick={onConfirm}
          className={`sotra-transition min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#158a1c] px-6 py-3 text-sm font-bold text-white shadow-[0_8px_20px_-6px_rgba(21,138,28,0.5)] hover:bg-[#117317] active:scale-[0.99] sm:flex ${
            subStep === 2 ? 'flex' : 'hidden'
          }`}
        >
          <span>Confirmer et rechercher</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
