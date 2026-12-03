import React from 'react';
import { Bell, ShieldCheck } from 'lucide-react';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { usePortal } from '../context/PortalContext';
import { formatRelativeNotificationTime } from '../utils/authLogic';
import { AuthPanel } from '../components/AuthPanel';
import { GmailWorkspacePanel } from '../components/GmailWorkspaceModal';

export function AuthPage() {
  const { search, navigate } = usePortal();
  const { notifications, wsStatus, markNotificationRead } = useAuthNotifications();
  const initialMode = new URLSearchParams(search).get('mode') === 'register' ? 'register' : 'signin';

  return (
    <div className="max-w-[1060px] mx-auto px-4 sm:px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] gap-8 items-start">
        <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#064E3B]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Kumars MED Identity & Access</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-editorial font-medium text-stone-900">
              Sign In, Register & Google Account
            </h1>
            <p className="text-sm text-stone-600">
              Readers register exclusively via Gmail. Returning readers, Admins, and primary role
              staff can sign in with Google or email &amp; password.
            </p>
          </div>

          <AuthPanel initialMode={initialMode} />
        </section>

        <section className="bg-white border border-stone-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
              <h2 className="text-lg font-editorial font-medium text-stone-900">
                Real-Time Notification Stream
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-stone-600">
              <span
                className={`w-2 h-2 rounded-full ${
                  wsStatus === 'connected' || wsStatus === 'polling'
                    ? 'bg-[#064E3B]'
                    : 'bg-[#D97706]'
                }`}
              />
              <span>
                {wsStatus === 'connected'
                  ? 'WebSocket Live'
                  : wsStatus === 'polling'
                    ? 'Live Sync'
                    : 'Connecting'}
              </span>
            </span>
          </div>

          <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
            {notifications.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  markNotificationRead(item.id);
                  if (item.linkPath) navigate(item.linkPath);
                }}
                className={`w-full text-left p-3.5 transition-colors hover:bg-[#F4FBF8] ${
                  item.read ? 'bg-white' : 'bg-[#ECFDF5]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono uppercase text-[#064E3B]">{item.category}</span>
                  <span className="font-mono text-stone-400 tabular-nums">
                    {formatRelativeNotificationTime(item.createdAt)}
                  </span>
                </div>
                <div className="mt-0.5 text-xs font-semibold text-stone-900">{item.title}</div>
                <div className="text-xs text-stone-600 line-clamp-2">{item.body}</div>
              </button>
            ))}
            {notifications.length === 0 && (
              <div className="p-6 text-center text-xs text-stone-500">
                No notifications yet. Sign in, register, or submit a prescription to see live
                updates.
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="mt-8 bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <GmailWorkspacePanel initialTab="inbox" />
      </section>
    </div>
  );
}
