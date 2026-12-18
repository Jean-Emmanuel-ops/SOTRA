import React, { useEffect, useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';

export type MascotMood = 'greeting' | 'idle' | 'listening' | 'speaking';

interface BusMascotProps {
  mood?: MascotMood;
  size?: number;
  className?: string;
  onClick?: () => void;
}

/**
 * Personnage mascotte en forme de bus MySotra :
 * lève la main pour saluer, cligne des yeux, suit le regard du curseur,
 * rebondit légèrement et anime sa bouche lorsqu'il parle.
 */
export const BusMascot: React.FC<BusMascotProps> = ({
  mood = 'greeting',
  size = 112,
  className = '',
  onClick,
}) => {
  const [pupilOffset, setPupilOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      setPupilOffset({ x: Math.max(-3, Math.min(3, nx * 3)), y: Math.max(-2.2, Math.min(2.2, ny * 2.2)) });
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  const isWavingFast = mood === 'greeting' || mood === 'speaking';
  const isSpeaking = mood === 'speaking';
  const isListening = mood === 'listening';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Interagir avec la mascotte bus MySotra"
      className={`group relative inline-flex shrink-0 cursor-pointer items-center justify-center focus:outline-none ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Subtle reactive aura */}
      {isListening && (
        <span
          className="sotra-pulse-ring pointer-events-none absolute inset-1 rounded-full bg-[#49e33b]/20"
          aria-hidden="true"
        />
      )}

      <svg
        viewBox="0 0 130 120"
        className="sotra-mascot-float h-full w-full drop-shadow-[0_6px_12px_rgba(27,16,51,0.22)] transition-transform duration-200 group-hover:scale-105 group-active:scale-95"
        role="img"
        aria-hidden="true"
      >
        {/* Ground shadow */}
        <ellipse cx="62" cy="109" rx="34" ry="5.5" fill="rgba(27,16,51,0.18)" />

        {/* Left supportive arm */}
        <g>
          <path
            d="M27 72 C17 70 12 78 16 86"
            fill="none"
            stroke="#158a1c"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <circle cx="16" cy="87" r="5.5" fill="#ffffff" stroke="#158a1c" strokeWidth="2.2" />
        </g>

        {/* Right WAVING arm & hand (waves enthusiastically!) */}
        <g className={isWavingFast ? 'sotra-mascot-wave-fast' : 'sotra-mascot-wave'}>
          <path
            d="M95 66 C106 60 112 46 108 32"
            fill="none"
            stroke="#158a1c"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Friendly glove / waving hand */}
          <circle cx="108" cy="29" r="7.5" fill="#ffffff" stroke="#158a1c" strokeWidth="2.4" />
          <path
            d="M104 23 L103 17 M108 22 L108 16 M112 23 L114 18"
            stroke="#158a1c"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Little waving sparkle lines */}
          <path
            d="M119 18 L124 14 M121 26 L127 25"
            stroke="#49e33b"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>

        {/* Bus Wheels */}
        <circle cx="40" cy="101" r="10" fill="#1b1033" />
        <circle cx="40" cy="101" r="4.5" fill="#cbd5e1" />
        <circle cx="82" cy="101" r="10" fill="#1b1033" />
        <circle cx="82" cy="101" r="4.5" fill="#cbd5e1" />

        {/* Bus Side Mirrors */}
        <rect x="19" y="45" width="7" height="13" rx="3" fill="#4b1c8c" />
        <rect x="96" y="45" width="7" height="13" rx="3" fill="#4b1c8c" />

        {/* Bus Body */}
        <rect x="24" y="18" width="74" height="80" rx="18" fill="#ffffff" stroke="#4b1c8c" strokeWidth="3.5" />

        {/* Royal Purple Roof Header Band */}
        <path
          d="M25.5 34 Q25.5 19.5 40 19.5 H82 Q96.5 19.5 96.5 34 V38 H25.5 Z"
          fill="#4b1c8c"
        />
        {/* Route Destination Display */}
        <rect x="38" y="24" width="46" height="9" rx="4.5" fill="#141416" />
        <text
          x="61"
          y="31"
          textAnchor="middle"
          fill="#49e33b"
          fontSize="6.5"
          fontWeight="800"
          fontFamily="monospace"
        >
          MYSOTRA
        </text>

        {/* Green Livery Stripe on lower body */}
        <path
          d="M25.5 76 H96.5 V84 Q96.5 96.5 82 96.5 H40 Q25.5 96.5 25.5 84 Z"
          fill="#158a1c"
        />
        <rect x="25.5" y="72" width="71" height="5" fill="#49e33b" />

        {/* Windshield Face Area */}
        <rect x="32" y="42" width="58" height="27" rx="9" fill="#eef5e4" stroke="#4b1c8c" strokeWidth="2" />

        {/* Expressive Blinking Eyes tracking cursor */}
        <g className="sotra-mascot-blink">
          <circle cx="48" cy="54" r="6.8" fill="#ffffff" stroke="#1b1033" strokeWidth="1.6" />
          <circle cx={48 + pupilOffset.x} cy={54 + pupilOffset.y} r="3.4" fill="#1b1033" />
          <circle cx={49.2 + pupilOffset.x * 0.6} cy={52.6 + pupilOffset.y * 0.6} r="1.2" fill="#ffffff" />

          <circle cx="74" cy="54" r="6.8" fill="#ffffff" stroke="#1b1033" strokeWidth="1.6" />
          <circle cx={74 + pupilOffset.x} cy={54 + pupilOffset.y} r="3.4" fill="#1b1033" />
          <circle cx={75.2 + pupilOffset.x * 0.6} cy={52.6 + pupilOffset.y * 0.6} r="1.2" fill="#ffffff" />
        </g>

        {/* Rosy Cheeks */}
        <ellipse cx="39" cy="61" rx="3.8" ry="2.2" fill="#f9a8d4" opacity="0.7" />
        <ellipse cx="83" cy="61" rx="3.8" ry="2.2" fill="#f9a8d4" opacity="0.7" />

        {/* Smile / Animated Talking Mouth */}
        {isSpeaking ? (
          <ellipse
            className="sotra-mascot-talk"
            cx="61"
            cy="63"
            rx="6"
            ry="3.2"
            fill="#4b1c8c"
          />
        ) : isListening ? (
          <circle cx="61" cy="62.5" r="3" fill="#4b1c8c" />
        ) : (
          <path
            d="M54 61.5 Q61 67 68 61.5"
            fill="none"
            stroke="#4b1c8c"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}

        {/* Headlights */}
        <circle cx="37" cy="84" r="5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
        <circle cx="85" cy="84" r="5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />

        {/* Bumper Smile Grille */}
        <rect x="49" y="81.5" width="24" height="5" rx="2.5" fill="#141416" opacity="0.85" />
        <rect x="52" y="83" width="18" height="2" rx="1" fill="#49e33b" />
      </svg>
    </button>
  );
};

interface FloatingHelpBusButtonProps {
  onClick: () => void;
  hasApproachAlert?: boolean;
}

const HELP_BTN_POS_KEY = 'mysotra_help_btn_pos_v1';

interface HelpBtnPosition {
  x: number;
  y: number;
}

function clampHelpBtnPos(x: number, y: number, width = 104, height = 52): HelpBtnPosition {
  if (typeof window === 'undefined') return { x, y };
  const margin = 8;
  const bottomSafe = window.innerWidth < 768 ? 78 : 16;
  const topSafe = 12;
  const maxX = Math.max(margin, window.innerWidth - width - margin);
  const maxY = Math.max(topSafe, window.innerHeight - height - bottomSafe);
  return {
    x: Math.min(Math.max(margin, x), maxX),
    y: Math.min(Math.max(topSafe, y), maxY),
  };
}

function getDefaultHelpBtnPos(): HelpBtnPosition {
  if (typeof window === 'undefined') return { x: 24, y: 24 };
  const width = 104;
  const height = 52;
  const rightMargin = window.innerWidth < 768 ? 12 : 20;
  const bottomSafe = window.innerWidth < 768 ? 82 : 20;
  return clampHelpBtnPos(window.innerWidth - width - rightMargin, window.innerHeight - height - bottomSafe, width, height);
}

/**
 * Bouton d'aide flottant professionnel en forme de logo de bus avec label « Aide ».
 * Déplaçable librement à la souris ou au doigt pour ne jamais masquer la carte ni les itinéraires.
 */
export const FloatingHelpBusButton: React.FC<FloatingHelpBusButtonProps> = ({
  onClick,
  hasApproachAlert = false,
}) => {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const [pos, setPos] = useState<HelpBtnPosition>(() => {
    if (typeof window === 'undefined') return { x: 24, y: 24 };
    try {
      const raw = localStorage.getItem(HELP_BTN_POS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<HelpBtnPosition>;
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          return clampHelpBtnPos(parsed.x, parsed.y);
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return getDefaultHelpBtnPos();
  });

  const [dragging, setDragging] = useState(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  // Re-clamp on viewport resize or orientation change so it stays reachable on every screen size
  useEffect(() => {
    const handleResize = () => {
      const rect = btnRef.current?.getBoundingClientRect();
      const w = rect?.width || 104;
      const h = rect?.height || 52;
      setPos((prev) => clampHelpBtnPos(prev.x, prev.y, w, h));
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // Persist user-chosen position
  useEffect(() => {
    try {
      localStorage.setItem(HELP_BTN_POS_KEY, JSON.stringify(pos));
    } catch {
      // Ignore storage quota errors
    }
  }, [pos]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    suppressClickRef.current = false;
    dragStateRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: pos.x,
      startY: pos.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startClientX;
    const dy = e.clientY - state.startClientY;
    if (!state.moved && Math.hypot(dx, dy) > 6) {
      state.moved = true;
      setDragging(true);
    }
    if (state.moved) {
      const rect = btnRef.current?.getBoundingClientRect();
      const w = rect?.width || 104;
      const h = rect?.height || 52;
      setPos(clampHelpBtnPos(state.startX + dx, state.startY + dy, w, h));
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (state.moved) {
      suppressClickRef.current = true;
      setDragging(false);
    }
    dragStateRef.current = null;
  };

  const handleClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    onClick();
  };

  return (
    <button
      ref={btnRef}
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClick={handleClick}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
      }}
      title="Cliquer pour ouvrir l’aide · Glisser pour déplacer"
      aria-label="Ouvrir l’aide et la mascotte MySotra (bouton déplaçable)"
      className={`group fixed z-40 flex select-none items-center gap-1.5 rounded-full border-2 border-[#49e33b] bg-[#4b1c8c] py-1.5 pl-1 pr-3 text-white shadow-[0_8px_24px_rgba(75,28,140,0.45)] touch-none ${
        dragging
          ? 'scale-105 cursor-grabbing ring-4 ring-[#49e33b]/40'
          : 'sotra-transition cursor-grab hover:bg-[#3c1573] active:scale-95'
      }`}
    >
      <span className="flex items-center text-white/60 transition-colors group-hover:text-white/95" aria-hidden="true">
        <GripVertical className="h-3.5 w-3.5" />
      </span>
      <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-white shadow-inner sm:size-10">
        {hasApproachAlert && (
          <span
            className="sotra-pulse-ring absolute -right-0.5 -top-0.5 size-3 rounded-full bg-[#ff3b30] ring-2 ring-white"
            aria-hidden="true"
          />
        )}
        <svg viewBox="0 0 40 40" className="h-7 w-7 transition-transform duration-200 group-hover:rotate-[-6deg] sm:h-8 sm:w-8" aria-hidden="true">
          <rect x="7" y="6" width="26" height="25" rx="6" fill="#158a1c" stroke="#4b1c8c" strokeWidth="2.2" />
          <rect x="10" y="9" width="20" height="4" rx="2" fill="#4b1c8c" />
          <rect x="10" y="15" width="20" height="9" rx="3" fill="#eaf8e8" />
          <circle cx="16" cy="19.5" r="2" fill="#1b1033" />
          <circle cx="24" cy="19.5" r="2" fill="#1b1033" />
          <path d="M16 22 Q20 24.5 24 22" fill="none" stroke="#4b1c8c" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="13" cy="27.5" r="2" fill="#fde047" />
          <circle cx="27" cy="27.5" r="2" fill="#fde047" />
          <circle cx="13" cy="33" r="3" fill="#1b1033" />
          <circle cx="27" cy="33" r="3" fill="#1b1033" />
        </svg>
      </span>
      <span className="font-display text-xs font-extrabold tracking-wide text-white sm:text-sm">
        Aide
      </span>
    </button>
  );
};
