import React, { useEffect, useState } from 'react';
import { BrandMarkIcon } from './BrandLogo';

export function LoadingSplash({
  mode = 'startup',
  onFinish,
}: {
  mode?: 'startup' | 'route';
  onFinish?: () => void;
}) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (mode !== 'startup') return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      onFinish?.();
      return;
    }

    const fadeTimer = window.setTimeout(() => setFading(true), 1050);
    const doneTimer = window.setTimeout(() => {
      onFinish?.();
    }, 1280);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onFinish?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mode, onFinish]);

  const isStartup = mode === 'startup';

  return (
    <div
      role={isStartup ? 'dialog' : 'status'}
      aria-label="Loading Kumars MED"
      aria-live="polite"
      onClick={isStartup ? onFinish : undefined}
      className={
        isStartup
          ? `fixed inset-0 z-[70] flex flex-col items-center justify-center px-6 bg-[radial-gradient(circle_at_50%_42%,#FFFFFF_0%,#ECFDF5_62%,#DCFCE7_100%)] transition-opacity duration-200 ${
              fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`
          : 'min-h-[65vh] flex flex-col items-center justify-center px-4 bg-[#F4FBF8]'
      }
    >
      {/* Concentric Sage Mist & Electric Jade Rings around the Capsule-K Emblem */}
      <div className="relative flex items-center justify-center w-44 h-44 sm:w-48 sm:h-48">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-[#10B981]/20 bg-[#10B981]/5 animate-ring-pulse"
        />
        <div
          aria-hidden="true"
          className="absolute inset-4 rounded-full border border-[#10B981]/30 bg-white/60 shadow-[0_0_32px_rgba(16,185,129,0.16)] animate-ring-pulse"
        />
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white border border-[#10B981]/25 shadow-[0_14px_34px_-12px_rgba(6,78,59,0.28)] flex items-center justify-center">
          <BrandMarkIcon className="w-14 h-14 sm:w-16 sm:h-16" variant="emblem" />
        </div>
      </div>

      {/* Brand Heading */}
      <div className="mt-6 text-center">
        <div className="text-2xl sm:text-3xl font-sans font-bold tracking-tight text-[#111827]">
          Kumars <span className="text-[#064E3B]">MED</span>
        </div>
      </div>

      {/* Animated Emerald/Jade Progress Bar */}
      <div
        className="mt-5 w-56 sm:w-64 h-3 rounded-full border border-[#10B981]/55 bg-white/90 p-[2.5px] overflow-hidden shadow-2xs"
        aria-hidden="true"
      >
        <div
          className={`h-full rounded-full bg-gradient-to-r from-[#064E3B] via-[#059669] to-[#10B981] ${
            isStartup ? 'animate-splash-progress' : 'w-3/4 animate-pulse'
          }`}
        />
      </div>

      <p className="mt-3 text-xs sm:text-sm font-medium text-[#064E3B]/80">
        Loading medical guides...
      </p>
    </div>
  );
}
