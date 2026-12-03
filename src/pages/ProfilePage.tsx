import React, { useState, useEffect } from 'react';
import { ArrowRight, Bookmark, CheckCircle2, Image, LogIn, LogOut, Shield, User, UserCheck, UserPlus } from 'lucide-react';
import { DEMO_STAFF_SESSIONS } from '../data/studioSeedData';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { usePortal } from '../context/PortalContext';
import { ArticleCardHorizontal } from '../components/ArticleCardHorizontal';
import { PWAInstallButton } from '../components/MobileAppPrimitives';

export function ProfilePage() {
  const {
    bookmarkedArticles,
    toggleBookmark,
    session,
    switchSession,
    navigate,
  } = usePortal();
  const { authUser, openAuthModal, signOut, updateProfile } = useAuthNotifications();

  const [fullName, setFullName] = useState(authUser?.fullName || '');
  const [avatarUrl, setAvatarUrl] = useState(authUser?.avatarUrl || '');
  const [birthDate, setBirthDate] = useState(authUser?.birthDate || '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (authUser) {
      setFullName(authUser.fullName || '');
      setAvatarUrl(authUser.avatarUrl || '');
      setBirthDate(authUser.birthDate || '');
    }
  }, [authUser]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      const res = await updateProfile({ fullName, avatarUrl, birthDate });
      if (!res.ok) {
        setErrorMsg(res.error || 'Failed to update profile.');
      } else {
        setSuccessMsg('Profile updated successfully.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 sm:space-y-10">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-editorial font-medium text-stone-900">
            My Reading List & Profile
          </h1>
          <p className="mt-2 text-sm sm:text-base text-stone-600">
            Manage your personal profile details, birthdate, profile photo, and saved medical guides.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PWAInstallButton compact />
        </div>
      </section>

      {/* Real SQLite Account & Profile Edit Card */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-stone-100">
          <div className="flex items-center gap-3.5 min-w-0">
            {authUser?.avatarUrl ? (
              <img
                src={authUser.avatarUrl}
                alt={authUser.fullName}
                className="w-14 h-14 rounded-full object-cover border-2 border-[#064E3B] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#ECFDF5] text-[#064E3B] flex items-center justify-center shrink-0 font-semibold text-base border-2 border-[#A7F3D0]">
                {authUser ? authUser.avatarInitials : <UserCheck className="w-6 h-6" aria-hidden="true" />}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-lg font-semibold text-stone-900 truncate">
                {authUser ? authUser.fullName : 'Guest Reader (Not Signed In)'}
              </div>
              <div className="text-xs text-stone-500">
                {authUser
                  ? `${authUser.email} · ${authUser.provider === 'google' ? 'Google Account' : 'Email Account'} · ${authUser.roleName}`
                  : 'Sign in with Email or Google, or register a reader account to sync your profile'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {authUser ? (
              <button
                type="button"
                onClick={() => signOut()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-medium text-[#991B1B] bg-white border border-stone-300 rounded-lg hover:border-[#991B1B]"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal('signin')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign In / Google</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-medium text-stone-800 bg-[#F4FBF8] border border-stone-300 rounded-lg hover:border-[#064E3B]"
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Register</span>
                </button>
              </>
            )}
          </div>
        </div>

        {authUser ? (
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                <User className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                <span>Edit Personal Profile &amp; Details</span>
              </h2>
              <span className="text-[11px] font-mono text-stone-500">
                Changes update instantly across Portal &amp; Studio
              </span>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B]">
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#10B981]/35 text-xs text-[#065F46] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="profile-fullname" className="block text-xs font-medium text-stone-700 mb-1">
                  Full Name
                </label>
                <input
                  id="profile-fullname"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                />
              </div>

              <div>
                <label htmlFor="profile-avatar" className="block text-xs font-medium text-stone-700 mb-1">
                  Profile Photo URL (Avatar)
                </label>
                <div className="relative">
                  <Image className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="profile-avatar"
                    type="url"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://example.com/photo.jpg"
                    className="w-full min-h-[42px] pl-9 pr-3 py-2 text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-birthdate" className="block text-xs font-medium text-stone-700 mb-1">
                  Birthdate
                </label>
                <input
                  id="profile-birthdate"
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-lg transition-colors"
              >
                {saving ? 'Saving Profile...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6 text-center bg-[#F4FBF8] rounded-xl border border-stone-200 space-y-3">
            <p className="text-sm font-medium text-stone-800">
              Sign in with Google or Gmail to customize your profile, name, birthdate, and avatar.
            </p>
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#064E3B] rounded-lg"
            >
              Sign In Now
            </button>
          </div>
        )}
      </section>

      {/* Saved Reading List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl sm:text-2xl font-editorial font-medium text-stone-900 flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-[#064E3B] shrink-0" aria-hidden="true" />
            <span>Saved Medical Guides ({bookmarkedArticles.length})</span>
          </h2>
          <button
            type="button"
            onClick={() => navigate('/explore')}
            className="inline-flex items-center gap-1 py-2 min-h-[44px] text-sm font-medium text-[#064E3B] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Browse Library</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {bookmarkedArticles.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-8 sm:p-10 text-center space-y-3">
            <p className="text-base font-medium text-stone-900">
              Your reading list is currently empty
            </p>
            <p className="text-sm text-stone-500 max-w-md mx-auto">
              Tap the <strong>Save</strong> button on any medical article to bookmark
              it here for offline-friendly reading.
            </p>
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="mt-2 px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#064E3B] rounded-lg"
            >
              Explore Visual Guides
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {bookmarkedArticles.map((article) => (
              <div key={article.slug} className="space-y-1.5">
                <ArticleCardHorizontal article={article} />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => toggleBookmark(article.slug)}
                    className="px-3 py-2 min-h-[40px] text-xs font-medium text-stone-500 hover:text-[#991B1B]"
                  >
                    Remove from Reading List
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Collapsible Staff & Reviewer Demo Switcher */}
      <details className="bg-white border border-stone-200 rounded-2xl overflow-hidden group">
        <summary className="px-5 py-4 min-h-[48px] flex items-center justify-between gap-3 cursor-pointer list-none select-none hover:bg-stone-50/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <Shield className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-stone-900">
                Staff &amp; Reviewer Demo Mode
              </div>
              <div className="text-xs text-stone-500 truncate">
                Active preview role: <strong className="text-[#064E3B]">{session.roleName}</strong> ({session.name})
              </div>
            </div>
          </div>
          <span className="text-xs font-medium text-[#064E3B] shrink-0">Switch role</span>
        </summary>
        <div className="px-5 pb-5 pt-3 border-t border-stone-100 space-y-4">
          <div className="flex flex-wrap gap-2">
            {DEMO_STAFF_SESSIONS.map((opt) => {
              const active =
                opt.name === session.name && opt.roleId === session.roleId;
              return (
                <button
                  key={`${opt.name}-${opt.roleId}`}
                  type="button"
                  onClick={() => switchSession(opt)}
                  className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-[#064E3B] text-white border-[#064E3B]'
                      : 'bg-[#F4FBF8] text-stone-700 border-stone-200 hover:border-stone-300'
                  }`}
                >
                  {opt.roleName}
                </button>
              );
            })}
          </div>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => navigate('/studio')}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg transition-colors"
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
              <span>Open Medical Studio</span>
            </button>
          </div>
        </div>
      </details>
    </div>
  );
}
