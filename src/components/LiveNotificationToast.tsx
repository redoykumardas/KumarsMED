import React from 'react';
import { Bell, X } from 'lucide-react';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { usePortal } from '../context/PortalContext';

export function LiveNotificationToast() {
  const { navigate } = usePortal();
  const { liveToast, dismissLiveToast, markNotificationRead } = useAuthNotifications();

  if (!liveToast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-4 left-3 right-3 sm:left-auto sm:right-4 z-50 sm:max-w-sm sm:w-full bg-white border border-stone-200 rounded-2xl sm:rounded-xl shadow-lg p-3.5 flex items-start gap-3"
    >
      <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#064E3B] flex items-center justify-center shrink-0">
        <Bell className="w-4 h-4" aria-hidden="true" />
      </div>

      <button
        type="button"
        onClick={() => {
          markNotificationRead(liveToast.id);
          const path = liveToast.linkPath;
          dismissLiveToast();
          if (path) navigate(path);
        }}
        className="flex-1 min-w-0 text-left"
      >
        <div className="text-[11px] font-mono uppercase text-[#064E3B]">Live Notification</div>
        <div className="text-xs font-semibold text-[#111827] truncate">{liveToast.title}</div>
        <div className="text-xs text-slate-600 line-clamp-2">{liveToast.body}</div>
      </button>

      <button
        type="button"
        onClick={dismissLiveToast}
        aria-label="Dismiss notification"
        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-stone-400 hover:text-stone-700 rounded-lg shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
