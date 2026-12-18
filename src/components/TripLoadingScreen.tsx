import React, { useEffect, useState } from 'react';
import { Bus, CheckCircle2, Loader2 } from 'lucide-react';
import { getStopById } from '../services/routingEngine';

interface TripLoadingScreenProps {
  originId: string;
  destinationId: string;
  onComplete: () => void;
  onCancel: () => void;
}

const LOADING_STEPS = [
  'Recherche des lignes SOTRA disponibles...',
  'Application de vos paramètres et calcul des tarifs...',
  'Préparation de la carte et des repères visuels...',
];

export const TripLoadingScreen: React.FC<TripLoadingScreenProps> = ({
  originId,
  destinationId,
  onComplete,
  onCancel,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const originStop = getStopById(originId);
  const destinationStop = getStopById(destinationId);

  useEffect(() => {
    const t1 = window.setTimeout(() => setStepIndex(1), 650);
    const t2 = window.setTimeout(() => setStepIndex(2), 1300);
    const t3 = window.setTimeout(() => onComplete(), 1950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [onComplete]);

  return (
    <div
      className="sotra-page-enter mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center py-8 text-center"
      role="status"
      aria-live="polite"
    >
      {/* Concentric Dual Spinning Rings (Purple + Bright SOTRA Green) */}
      <div className="relative flex size-32 items-center justify-center">
        <div
          className="absolute inset-0 rounded-full border-4 border-[#f1ecfa] border-t-[#158a1c] border-r-[#3fc12d] animate-spin dark:border-[#241838] dark:border-t-[#49e33b]"
          aria-hidden="true"
        />
        <div
          className="sotra-spin-reverse absolute inset-3 rounded-full border-[3px] border-transparent border-b-[#4b1c8c] border-l-[#7c3aed]"
          aria-hidden="true"
        />
        <div className="flex size-16 items-center justify-center rounded-2xl bg-[#f1ecfa] text-[#4b1c8c] dark:bg-[#241838] dark:text-[#d6bcfa]">
          <Bus className="h-8 w-8" />
        </div>
      </div>

      <h1 className="mt-7 font-display text-2xl font-extrabold tracking-tight text-[#1b1033] dark:text-[#f4f1fa]">
        Calcul de votre itinéraire...
      </h1>

      <p className="mt-2 text-sm text-[#544b66] dark:text-[#b9b0cb]">
        <strong className="text-[#4b1c8c] dark:text-[#d6bcfa]">
          {originStop?.name || originId}
        </strong>
        <span className="mx-2 font-bold text-[#1c8c24] dark:text-[#49e33b]">→</span>
        <strong className="text-[#4b1c8c] dark:text-[#d6bcfa]">
          {destinationStop?.name || destinationId}
        </strong>
      </p>

      {/* Progressive Step Checklist */}
      <div className="mt-7 w-full space-y-2 rounded-2xl border border-[#e5dcf5] bg-[#f7f4fc] p-4 text-left dark:border-[#2f2247] dark:bg-[#1a1229]">
        {LOADING_STEPS.map((label, idx) => {
          const done = idx < stepIndex;
          const current = idx === stepIndex;
          return (
            <div
              key={label}
              className={`sotra-transition flex items-center gap-3 rounded-xl px-2.5 py-2 text-xs font-medium ${
                done
                  ? 'text-[#158a1c] dark:text-[#49e33b]'
                  : current
                  ? 'bg-white text-[#1b1033] shadow-sm dark:bg-[#241838] dark:text-[#f4f1fa]'
                  : 'text-[#544b66]/60 dark:text-[#b9b0cb]/50'
              }`}
            >
              {done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#158a1c] dark:text-[#49e33b]" />
              ) : current ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#4b1c8c] dark:text-[#b794f4]" />
              ) : (
                <span className="flex size-4 shrink-0 items-center justify-center rounded-full border border-[#e5dcf5] dark:border-[#2f2247]" />
              )}
              <span>{label}</span>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onCancel}
        className="sotra-transition mt-6 inline-flex min-h-[42px] items-center rounded-full border border-[#e5dcf5] bg-white px-5 py-2 text-xs font-semibold text-[#4b1c8c] hover:bg-[#f1ecfa] dark:border-[#2f2247] dark:bg-[#1a1229] dark:text-[#d6bcfa]"
      >
        Annuler
      </button>
    </div>
  );
};
