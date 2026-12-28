import React from 'react';

export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'offline';

interface VortexOrbProps {
  state: OrbState;
  amplitude?: number; // 0 to 1 real mic level
  size?: 'sm' | 'md' | 'lg' | 'xl';
  onClick?: () => void;
  ariaLabel?: string;
}

const SIZE_MAP = {
  sm: { outer: 'w-28 h-28', core: 'w-16 h-16' },
  md: { outer: 'w-44 h-44', core: 'w-28 h-28' },
  lg: { outer: 'w-56 h-56 sm:w-64 sm:h-64', core: 'w-36 h-36 sm:w-40 sm:h-40' },
  xl: { outer: 'w-64 h-64 sm:w-80 sm:h-80', core: 'w-40 h-40 sm:w-52 sm:h-52' },
};

export const VortexOrb: React.FC<VortexOrbProps> = ({
  state,
  amplitude = 0,
  size = 'lg',
  onClick,
  ariaLabel = 'Activate VORTEX voice assistant',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const gradId = `vortexGoldRing_${uid}`;
  const dims = SIZE_MAP[size];
  const dynamicScale =
    state === 'listening'
      ? 1 + Math.min(0.22, amplitude * 0.28)
      : state === 'speaking'
      ? 1.05
      : state === 'thinking'
      ? 1.02
      : 1;

  const glowOpacity =
    state === 'listening'
      ? 0.45 + Math.min(0.45, amplitude * 0.55)
      : state === 'speaking'
      ? 0.6
      : state === 'thinking'
      ? 0.5
      : state === 'offline'
      ? 0.14
      : 0.28;

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-label={onClick ? ariaLabel : undefined}
      className={`relative flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF8F4] dark:focus-visible:ring-offset-[#06070A] select-none transition-transform duration-200 ${
        onClick ? 'cursor-pointer active:scale-95' : ''
      } ${dims.outer}`}
    >
      {/* Ambient radial aura */}
      <div
        className={`absolute inset-0 rounded-full blur-3xl transition-opacity duration-300 ${
          state === 'offline' ? 'bg-stone-500/20' : 'bg-[#D4AF37]'
        }`}
        style={{
          opacity: glowOpacity,
          transform: `scale(${dynamicScale * 1.08})`,
        }}
      />

      {/* Outer machined orbital ring */}
      <svg
        viewBox="0 0 240 240"
        className="absolute inset-0 w-full h-full animate-vortex-spin"
        style={{
          animationDuration: state === 'thinking' ? '8s' : state === 'listening' ? '14s' : '28s',
        }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5E1A4" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#D4AF37" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#A67C1E" stopOpacity="0.08" />
          </linearGradient>
        </defs>
        <circle
          cx="120"
          cy="120"
          r="112"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="1.2"
          strokeDasharray="110 38 42 22"
        />
        <circle
          cx="120"
          cy="120"
          r="101"
          fill="none"
          stroke="#D4AF37"
          strokeOpacity="0.22"
          strokeWidth="0.8"
          strokeDasharray="4 10"
        />
      </svg>

      {/* Counter-rotating geometric ring */}
      <svg
        viewBox="0 0 240 240"
        className="absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] animate-vortex-spin-reverse"
        style={{
          animationDuration: state === 'speaking' ? '9s' : state === 'thinking' ? '12s' : '36s',
        }}
        aria-hidden="true"
      >
        <circle
          cx="120"
          cy="120"
          r="92"
          fill="none"
          stroke="#D4AF37"
          strokeOpacity={state === 'listening' || state === 'speaking' ? '0.55' : '0.28'}
          strokeWidth="1"
          strokeDasharray="60 28"
        />
        {/* Moroccan 8-point subtle star centered precisely at (120, 120) */}
        <polygon
          points="120,44 139,97 192,116 139,135 120,188 101,135 48,116 101,97"
          fill="none"
          stroke="#D4AF37"
          strokeOpacity="0.16"
          strokeWidth="0.8"
          transform="translate(0, 4)"
        />
      </svg>

      {/* Central core emblem sphere */}
      <div
        className={`relative rounded-full overflow-hidden border border-[#D4AF37]/50 shadow-2xl shadow-black/70 transition-transform duration-150 ${dims.core} ${
          state === 'idle' ? 'animate-vortex-breathe' : ''
        }`}
        style={{
          transform: `scale(${dynamicScale})`,
        }}
      >
        <img
          src="/src/assets/images/vortex_orb_core_1798488071425.jpg"
          alt="VORTEX core orb"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover scale-105"
        />
        {/* Measured contrast ring overlay */}
        <div
          className={`absolute inset-0 rounded-full transition-opacity duration-300 ${
            state === 'offline' ? 'bg-black/55' : 'bg-gradient-to-t from-black/40 via-transparent to-[#F5E1A4]/10'
          }`}
        />
      </div>
    </Wrapper>
  );
};
