import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({
  compact = false,
  onAfterTrigger,
}: {
  compact?: boolean;
  onAfterTrigger?: () => void;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAfterTrigger?.();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold text-[#064E3B] bg-[#ECFDF5] border border-[#10B981]/35 hover:border-[#064E3B] rounded-xl transition-colors whitespace-nowrap active:scale-[0.98]'
            : 'w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-xl transition-colors whitespace-nowrap active:scale-[0.98]'
        }
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{isInstallable ? 'Install Android App' : 'Add to Home Screen'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111827]/50 backdrop-blur-[2px] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Kumars MED App"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="animate-sheet-up w-full sm:max-w-sm bg-white border-t sm:border border-[#064E3B]/15 rounded-t-3xl sm:rounded-2xl shadow-xl p-5 pb-[calc(1.75rem+env(safe-area-inset-bottom))] sm:p-6 space-y-4">
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto -mt-1" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#064E3B] text-white flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-editorial font-semibold text-[#111827]">
                    Install Kumars MED App
                  </h3>
                  <p className="text-xs text-slate-500">
                    Full-screen Android & iPhone app experience
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-2 rounded-lg text-slate-500 hover:bg-[#ECFDF5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-xs sm:text-sm text-slate-700 space-y-2 list-decimal pl-5">
                <li>
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>Open Kumars MED directly from your Home Screen.</li>
              </ol>
            ) : (
              <ol className="text-xs sm:text-sm text-slate-700 space-y-2 list-decimal pl-5">
                <li>
                  Open browser menu (<strong>⋮</strong> in Android Chrome).
                </li>
                <li>
                  Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </li>
                <li>Launch Kumars MED in standalone app mode with offline guides.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] py-2.5 text-sm font-semibold text-[#111827] bg-[#ECFDF5] border border-[#064E3B]/20 hover:border-[#064E3B] rounded-xl"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-auto z-50 flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Offline Mode — Cached guides & app shell active</span>
    </div>
  );
}
