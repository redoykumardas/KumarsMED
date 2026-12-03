import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Bell,
  Check,
  CheckCheck,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { usePortal } from '../context/PortalContext';
import type { NotificationCategory, RealtimeNotification } from '../types/auth';
import {
  filterNotificationsByCategory,
  formatRelativeNotificationTime,
} from '../utils/authLogic';

function CategoryIcon({ item }: { item: RealtimeNotification }) {
  if (item.category === 'rx') {
    return item.severity === 'alert' ? (
      <AlertTriangle className="w-4 h-4 text-[#991B1B] shrink-0" aria-hidden="true" />
    ) : (
      <Banknote className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
    );
  }
  if (item.category === 'auth') {
    return <UserCheck className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />;
  }
  return <ShieldCheck className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />;
}

export function NotificationBell() {
  const { navigate } = usePortal();
  const {
    notifications,
    unreadCount,
    wsStatus,
    markNotificationRead,
    markAllNotificationsRead,
    desktopPushEnabled,
    requestDesktopNotifications,
    openAuthModal,
    authUser,
  } = useAuthNotifications();

  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | NotificationCategory>('all');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const filtered = filterNotificationsByCategory(notifications, filter);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Real-time notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className="relative inline-flex items-center justify-center min-w-[40px] min-h-[40px] sm:min-h-0 px-2 sm:px-2.5 sm:py-2 bg-white border border-[#064E3B]/15 hover:border-[#10B981] text-slate-700 hover:text-[#111827] rounded-xl sm:rounded-lg shadow-2xs transition-colors whitespace-nowrap shrink-0"
      >
        <Bell className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
        <span
          title={`Realtime ${wsStatus}`}
          className={`ml-1 w-1.5 h-1.5 rounded-full ${
            wsStatus === 'connected' || wsStatus === 'polling' ? 'bg-[#10B981]' : 'bg-[#D97706]'
          }`}
        />
        {unreadCount > 0 && (
          <span className="ml-1 px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-[#FEF3C7] text-[#92400E] rounded tabular-nums">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="sm:hidden fixed inset-0 z-40 bg-[#111827]/35 backdrop-blur-[1px]"
          />
          <div
            role="region"
            aria-label="Real-time notifications panel"
            className="animate-sheet-up fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-14 sm:top-full sm:mt-2 sm:w-[380px] bg-white border border-[#064E3B]/15 rounded-2xl shadow-xl z-50 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#064E3B]/10 bg-[#F4FBF8] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#111827] flex items-center gap-2">
                  <span>Live Notifications</span>
                  <span className="text-[10px] font-mono text-[#064E3B]">
                    {wsStatus === 'connected' ? 'LIVE' : wsStatus === 'polling' ? 'SYNC' : 'SYNCING'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {authUser ? `Signed in as ${authUser.fullName}` : 'Workspace & account activity'}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllNotificationsRead()}
                    className="inline-flex items-center gap-1 min-h-[38px] sm:min-h-0 px-2.5 py-1 text-[11px] font-medium text-[#064E3B] hover:bg-white border border-transparent hover:border-[#064E3B]/15 rounded-lg whitespace-nowrap shrink-0"
                  >
                    <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Mark all read</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="sm:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-[#ECFDF5]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-1.5 bg-white">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'auth', label: 'Auth' },
                  { key: 'rx', label: 'bKash Rx' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 sm:py-1 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                    filter === tab.key
                      ? 'bg-[#ECFDF5] text-[#064E3B]'
                      : 'text-slate-500 hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs text-slate-500">
                No notifications in this filter yet.
              </div>
            ) : (
              filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    markNotificationRead(item.id);
                    setOpen(false);
                    if (item.linkPath) navigate(item.linkPath);
                  }}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors hover:bg-[#F4FBF8] ${
                    item.read ? 'bg-white' : 'bg-[#ECFDF5]/70'
                  }`}
                >
                  <div className="mt-0.5">
                    <CategoryIcon item={item} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#111827] truncate">
                        {item.title}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0 tabular-nums">
                        {formatRelativeNotificationTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{item.body}</p>
                  </div>
                  {!item.read && (
                    <span
                      className="w-2 h-2 rounded-full bg-[#10B981] shrink-0 mt-1.5"
                      aria-label="Unread"
                    />
                  )}
                </button>
              ))
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-[#064E3B]/10 bg-[#F4FBF8] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => requestDesktopNotifications()}
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 hover:text-[#111827] whitespace-nowrap"
            >
              {desktopPushEnabled && <Check className="w-3 h-3 text-[#064E3B]" aria-hidden="true" />}
              <span>{desktopPushEnabled ? 'Desktop alerts on' : 'Enable desktop alerts'}</span>
            </button>
            <span className="sm:hidden text-[11px] text-slate-500">Real-time updates</span>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                if (authUser) {
                  navigate('/auth');
                } else {
                  openAuthModal('signin');
                }
              }}
              className="min-h-[38px] sm:min-h-0 inline-flex items-center text-xs sm:text-[11px] font-semibold text-[#064E3B] hover:underline whitespace-nowrap"
            >
              {authUser ? 'Account & Settings' : 'Sign In / Register'}
            </button>
          </div>
        </div>
        </>
      )}
    </div>
  );
}
