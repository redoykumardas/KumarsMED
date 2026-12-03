import React, { useId } from 'react';

export function BrandMarkIcon({
  className = 'w-7 h-7',
  variant = 'emblem',
}: {
  className?: string;
  variant?: 'emblem' | 'tile' | 'dark-tile';
}) {
  const uid = useId().replace(/:/g, '');
  const stemId = `kStem-${uid}`;
  const lowerId = `kLower-${uid}`;
  const upperId = `kUpper-${uid}`;
  const bgId = `kBg-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#ECFDF5" />
        </linearGradient>
        <linearGradient id={stemId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#065F46" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
        <linearGradient id={lowerId} x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="38%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#4ADE80" />
        </linearGradient>
        <linearGradient id={upperId} x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#064E3B" />
          <stop offset="50%" stopColor="#065F46" />
          <stop offset="50.1%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
      </defs>

      {variant === 'tile' && (
        <>
          <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
          <rect
            x="2.75"
            y="2.75"
            width="58.5"
            height="58.5"
            rx="15.25"
            stroke="#064E3B"
            strokeOpacity="0.12"
            strokeWidth="1.5"
          />
        </>
      )}

      {variant === 'dark-tile' && (
        <rect x="2" y="2" width="60" height="60" rx="16" fill="#111827" />
      )}

      <g transform={variant === 'emblem' ? 'translate(-2 -2) scale(1.06)' : ''}>
        {/* Left vertical capsule */}
        <rect x="14.5" y="10.5" width="12.6" height="43" rx="6.3" fill={`url(#${stemId})`} />
        <rect
          x="17.3"
          y="14.5"
          width="2.1"
          height="16"
          rx="1.05"
          fill="#34D399"
          fillOpacity="0.3"
        />

        {/* Lower diagonal capsule */}
        <g transform="rotate(44 37.5 40.5)">
          <rect x="23" y="34.2" width="28.5" height="12.6" rx="6.3" fill={`url(#${lowerId})`} />
          <rect
            x="27"
            y="36.9"
            width="14"
            height="2"
            rx="1"
            fill="#FFFFFF"
            fillOpacity="0.35"
          />
        </g>

        {/* Upper overlapping two-tone capsule */}
        <g transform="rotate(-44 36.5 24.5)">
          <rect
            x="21.5"
            y="18.2"
            width="31"
            height="12.6"
            rx="6.3"
            fill="#064E3B"
            fillOpacity="0.16"
            transform="translate(0 1.4)"
          />
          <rect x="21.5" y="18.2" width="31" height="12.6" rx="6.3" fill={`url(#${upperId})`} />
          <rect
            x="26.5"
            y="20.7"
            width="18"
            height="2"
            rx="1"
            fill="#FFFFFF"
            fillOpacity="0.28"
          />
        </g>
      </g>
    </svg>
  );
}

export function BrandWordmark({
  size = 'md',
}: {
  size?: 'sm' | 'md';
}) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <BrandMarkIcon className={size === 'sm' ? 'w-6 h-6 shrink-0' : 'w-8 h-8 shrink-0'} />
      <span className="font-sans font-bold tracking-tight text-[#111827]">
        Kumars{' '}
        <span className="font-bold tracking-tight text-[#064E3B]">
          MED
        </span>
      </span>
    </span>
  );
}
