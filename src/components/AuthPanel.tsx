import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { usePortal } from '../context/PortalContext';
import { GmailWorkspaceModal } from './GmailWorkspaceModal';
import { GoogleSignInButton } from './GoogleSignInButton';

export function AuthPanel({
  initialMode = 'signin',
  onCompleted,
}: {
  initialMode?: 'signin' | 'register';
  onCompleted?: () => void;
}) {
  const { navigate } = usePortal();
  const {
    authUser,
    authStatus,
    gmailAccessToken,
    gmailEmail,
    signInWithEmail,
    signInWithGooglePopup,
    claimAdminPasscode,
    signOut,
  } = useAuthNotifications();

  const [mode, setMode] = useState<'signin' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [gmailModalOpen, setGmailModalOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminFeedback, setAdminFeedback] = useState<string | null>(null);
  const [claimingAdmin, setClaimingAdmin] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!authUser) {
      setMode(initialMode);
      setPassword('');
      setErrorMsg(null);
      setAdminFeedback(null);
    }
  }, [authUser, initialMode]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode !== 'signin') return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await signInWithEmail({ email, password });

      if (!res.ok) {
        setErrorMsg(res.error || 'Authentication failed.');
      } else if (onCompleted) {
        onCompleted();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    setErrorMsg(null);
    setGoogleBusy(true);
    try {
      const res = await signInWithGooglePopup();
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not complete Google Sign-In.');
      } else if (onCompleted) {
        onCompleted();
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminFeedback(null);
    setClaimingAdmin(true);
    try {
      const res = await claimAdminPasscode(adminPasscode);
      if (!res.ok) {
        setAdminFeedback(res.error || 'Failed to verify Admin passcode.');
      } else {
        setAdminPasscode('');
        setAdminFeedback('Admin access activated.');
      }
    } finally {
      setClaimingAdmin(false);
    }
  };

  if (authUser) {
    return (
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-4 bg-[#F4FBF8] border border-stone-200 rounded-xl p-4">
          <div className="flex items-center gap-3 min-w-0">
            {authUser.avatarUrl ? (
              <img
                src={authUser.avatarUrl}
                alt={authUser.fullName}
                className="w-11 h-11 rounded-full object-cover border border-stone-200 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-[#064E3B] text-white font-semibold text-sm flex items-center justify-center shrink-0">
                {authUser.avatarInitials}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-base font-semibold text-stone-900 truncate">
                {authUser.fullName}
              </div>
              <div className="text-xs text-stone-600 truncate">{authUser.email}</div>
              <div className="mt-1 text-[11px] font-mono text-[#064E3B]">
                {authUser.roleName} · {authUser.provider === 'google' ? 'Google Account' : 'Email Account'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#991B1B] bg-white border border-stone-300 hover:border-[#991B1B] rounded-lg whitespace-nowrap shrink-0 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => {
              onCompleted?.();
              navigate('/profile');
            }}
            className="px-4 py-2.5 text-xs sm:text-sm font-medium text-stone-800 bg-white border border-stone-200 hover:border-[#064E3B] rounded-lg transition-colors"
          >
            Open Reading List
          </button>
          <button
            type="button"
            onClick={() => setGmailModalOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#064E3B] bg-[#ECFDF5] border border-[#A7F3D0] hover:border-[#064E3B] rounded-lg transition-colors"
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span>{gmailAccessToken ? `Gmail (${gmailEmail || 'Connected'})` : 'Connect Gmail'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onCompleted?.();
              navigate('/studio');
            }}
            className="px-4 py-2.5 text-xs sm:text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg transition-colors"
          >
            Open Medical Studio
          </button>
        </div>

        <GmailWorkspaceModal
          open={gmailModalOpen}
          onClose={() => setGmailModalOpen(false)}
          initialTab="inbox"
        />

        {authUser.roleId !== 'admin' && authUser.roleId !== 'superadmin' && (
          <form
            onSubmit={handleClaimAdmin}
            className="border border-stone-200 rounded-xl p-4 bg-white space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-900">
              <KeyRound className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
              <span>
                {authStatus?.adminClaimed || authStatus?.envPasscodeConfigured
                  ? 'Verify Studio Admin Passcode'
                  : 'First-Run Admin Setup (Claim Admin Passcode)'}
              </span>
            </div>
            <p className="text-xs text-stone-500">
              {authStatus?.adminClaimed || authStatus?.envPasscodeConfigured
                ? 'Enter the configured workspace Admin passcode to elevate this signed-in account.'
                : 'No Admin passcode has been claimed yet. Choose a passphrase (8+ characters) to claim Admin access.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="password"
                value={adminPasscode}
                onChange={(e) => setAdminPasscode(e.target.value)}
                placeholder="Enter Admin passcode (min 8 chars)"
                minLength={8}
                required
                className="flex-1 min-h-[44px] px-3 py-2 text-base sm:text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
              />
              <button
                type="submit"
                disabled={claimingAdmin}
                className="min-h-[44px] px-3.5 py-2 text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0"
              >
                {claimingAdmin ? 'Verifying...' : 'Activate Admin'}
              </button>
            </div>
            {adminFeedback && (
              <p className="text-xs text-[#064E3B] font-medium">{adminFeedback}</p>
            )}
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Mode Switcher: Sign In vs Register */}
      <div className="grid grid-cols-2 p-1 bg-[#ECFDF5] rounded-xl">
        <button
          type="button"
          onClick={() => {
            setMode('signin');
            setErrorMsg(null);
          }}
          className={`py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            mode === 'signin'
              ? 'bg-white text-stone-900 shadow-2xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setErrorMsg(null);
          }}
          className={`py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            mode === 'register'
              ? 'bg-white text-stone-900 shadow-2xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          Register Account
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {mode === 'register' ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-stone-900">
                Reader Registration via Gmail
              </span>
              <span className="text-[11px] font-mono font-semibold text-[#064E3B] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded">
                Reader Role
              </span>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              New accounts register exclusively with Gmail as a <strong>Reader</strong> to read
              published medical articles, save bookmarks, and post Q&amp;A feedback.
            </p>
          </div>

          <GoogleSignInButton
            onClick={handleGoogleClick}
            disabled={googleBusy}
            label={googleBusy ? 'Opening Google...' : 'Register with Gmail (Reader)'}
            className="w-full min-h-[48px]"
          />

          <div className="pt-2 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-stone-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#064E3B] shrink-0" aria-hidden="true" />
              <span>Admin &amp; primary role credentials are created in User Management.</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
              }}
              className="text-[#064E3B] font-semibold hover:underline text-left sm:text-right whitespace-nowrap"
            >
              Staff / Admin Sign In →
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Official Google Sign-In + Gmail Integration */}
          <div className="space-y-2">
            <GoogleSignInButton
              onClick={handleGoogleClick}
              disabled={googleBusy}
              label={googleBusy ? 'Opening Google...' : 'Sign in with Google'}
              className="w-full min-h-[46px]"
            />
          </div>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-stone-200 w-full" />
            <span className="bg-white px-3 text-[11px] uppercase tracking-wider text-stone-400 whitespace-nowrap">
              or Admin &amp; primary role sign-in
            </span>
            <div className="border-t border-stone-200 w-full" />
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-stone-700 mb-1">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@kumarsmed.com"
                required
                className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-stone-700 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full min-h-[44px] pl-3 pr-12 py-2.5 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-500 hover:text-stone-800 rounded-lg"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-xl transition-colors active:scale-[0.99]"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
            </button>

            <div className="flex items-center gap-1.5 text-[11px] text-stone-500 pt-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#064E3B] shrink-0" aria-hidden="true" />
              <span>Sign in with Google or Admin/primary-role email credentials</span>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
