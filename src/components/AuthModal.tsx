import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { AuthPanel } from './AuthPanel';

export function AuthModal() {
  const { isAuthModalOpen, authModalMode, closeAuthModal, authUser } =
    useAuthNotifications();

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/45 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account sign in and registration"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className="animate-sheet-up w-full sm:max-w-md bg-white border-t sm:border border-stone-200 rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden pb-safe">
        <div className="sm:hidden w-10 h-1.5 bg-stone-300 rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-3.5 sm:py-4 border-b border-stone-200 bg-[#F4FBF8]">
          <div>
            <h2 className="text-lg font-editorial font-medium text-stone-900">
              {authUser
                ? 'Your Kumars MED Account'
                : authModalMode === 'register'
                  ? 'Create Your Account'
                  : 'Sign In to Kumars MED'}
            </h2>
            <p className="text-xs text-stone-500">
              Sync saved guides, clinical workspace roles, and live notifications
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close authentication modal"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[82vh] overflow-y-auto">
          <AuthPanel initialMode={authModalMode} onCompleted={closeAuthModal} />
        </div>
      </div>
    </div>
  );
}
