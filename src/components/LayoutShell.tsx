import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  LogIn,
  LogOut,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { usePortal } from '../context/PortalContext';
import { getPortalMobileTopBarMeta } from '../utils/mobileAppLogic';
import { searchPortal } from '../utils/portalLogic';
import {
  canAccessStudioModule,
  canAccessStudioWorkspace,
  getDefaultStudioPath,
} from '../utils/studioLogic';
import { BrandWordmark } from './BrandLogo';
import { PWAInstallButton } from './MobileAppPrimitives';
import { PortalMobileBottomNav } from './MobileBottomNav';
import { NotificationBell } from './NotificationBell';

function SearchOverlay() {
  const { isSearchOpen, closeSearch, navigate, topics, publishedArticles } = usePortal();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      setQuery('');
      const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(timer);
    }
  }, [isSearchOpen]);

  if (!isSearchOpen) return null;

  const grouped = searchPortal(query, topics, publishedArticles);
  const hasQuery = query.trim().length > 0;
  const totalResults =
    grouped.topics.length + grouped.subTopics.length + grouped.articles.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch sm:items-start justify-center bg-[#111827]/45 backdrop-blur-[2px] sm:px-4 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Search medical guides and topics"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSearch();
      }}
    >
      <div className="animate-sheet-up w-full sm:max-w-2xl h-full sm:h-auto bg-[#F4FBF8] sm:border border-[#064E3B]/15 rounded-none sm:rounded-2xl shadow-xl overflow-hidden flex flex-col pt-safe pb-safe">
        <div className="flex items-center gap-2 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-[#064E3B]/10 bg-white shrink-0">
          <button
            type="button"
            onClick={closeSearch}
            aria-label="Close search overlay"
            className="sm:hidden min-w-[44px] min-h-[44px] -ml-1 flex items-center justify-center text-slate-600 hover:text-[#111827] rounded-xl hover:bg-[#ECFDF5] shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <Search className="hidden sm:block w-5 h-5 text-[#064E3B]/60 shrink-0" aria-hidden="true" />
          <label htmlFor="global-search-input" className="sr-only">
            Search topics, conditions, or doctor-reviewed articles
          </label>
          <input
            ref={inputRef}
            id="global-search-input"
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conditions, symptoms, or specialties..."
            className="w-full min-h-[44px] bg-transparent text-base text-[#111827] placeholder:text-slate-400 focus:outline-none"
          />
          {hasQuery && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search text"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center text-xs font-medium text-slate-500 hover:text-[#111827] rounded-xl hover:bg-[#ECFDF5] shrink-0"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={closeSearch}
            aria-label="Close search overlay"
            className="hidden sm:flex min-w-[40px] min-h-[40px] items-center justify-center text-slate-500 hover:text-[#111827] rounded-lg hover:bg-[#ECFDF5] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 sm:max-h-[72vh] overflow-y-auto p-4 space-y-5">
          {!hasQuery && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-3">
                Popular Specialties
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {topics.slice(0, 4).map((topic) => (
                  <button
                    key={topic.slug}
                    type="button"
                    onClick={() => navigate(`/explore?topic=${topic.slug}`)}
                    className="min-h-[56px] text-left px-3 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 hover:border-[#10B981] transition-colors active:scale-[0.98]"
                  >
                    <div className="text-sm font-medium text-[#111827] truncate">
                      {topic.name}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {topic.totalGuides} guides
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasQuery && totalResults === 0 && (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#111827]">
                No topics or guides matched “{query}”
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Try searching a specialty like Cardiology, Skin, Asthma, or Diabetes.
              </p>
            </div>
          )}

          {hasQuery && grouped.topics.length > 0 && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-2">
                Topics
              </p>
              <div className="space-y-1">
                {grouped.topics.map((t) => (
                  <button
                    key={t.slug}
                    type="button"
                    onClick={() => navigate(`/explore?topic=${t.slug}`)}
                    className="w-full min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white border border-transparent hover:border-[#10B981]/30 text-left transition-colors"
                  >
                    <span className="text-sm font-medium text-[#111827]">{t.name}</span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {t.totalGuides} guides
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasQuery && grouped.subTopics.length > 0 && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-2">
                Sub-Topics
              </p>
              <div className="space-y-1">
                {grouped.subTopics.map(({ topic, subTopic }) => (
                  <button
                    key={`${topic.slug}-${subTopic.slug}`}
                    type="button"
                    onClick={() =>
                      navigate(`/explore?topic=${topic.slug}&sub=${subTopic.slug}`)
                    }
                    className="w-full min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white border border-transparent hover:border-[#10B981]/30 text-left transition-colors"
                  >
                    <div>
                      <span className="text-sm font-medium text-[#111827]">
                        {subTopic.name}
                      </span>
                      <span className="text-xs text-slate-500 ml-2">in {topic.name}</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasQuery && grouped.articles.length > 0 && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500 mb-2">
                Articles
              </p>
              <div className="space-y-1.5">
                {grouped.articles.map((article) => (
                  <button
                    key={article.slug}
                    type="button"
                    onClick={() => navigate(`/article/${article.slug}`)}
                    className="w-full min-h-[52px] flex items-start justify-between gap-3 px-3 py-2.5 rounded-xl bg-white border border-[#064E3B]/15 hover:border-[#10B981] text-left transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#111827] line-clamp-1">
                        {article.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {article.subTopicName} · Reviewed by {article.reviewerName}
                      </div>
                    </div>
                    <BookOpen className="w-4 h-4 text-[#064E3B] shrink-0 mt-0.5" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const { pathname, navigate, goBack, openSearch, bookmarkedArticles, hasPermission } = usePortal();
  const { authUser, openAuthModal, signOut } = useAuthNotifications();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const mobileTopMeta = getPortalMobileTopBarMeta(pathname);
  const hasStudioAccess = canAccessStudioWorkspace(hasPermission);
  const studioEntryPath = hasStudioAccess ? getDefaultStudioPath(hasPermission) : '/studio';
  const canAccessRx = canAccessStudioModule('prescriptions', hasPermission);
  const canAccessPatients = canAccessStudioModule('patients', hasPermission);

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
      active
        ? 'text-[#064E3B] border-[#10B981]'
        : 'text-slate-600 border-transparent hover:text-[#111827] hover:border-[#10B981]/40'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4FBF8] text-[#111827]">
      <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#064E3B]/10 pt-safe">
        <div className="max-w-[1240px] mx-auto px-3 sm:px-6 h-13 md:h-15 flex items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Brand Wordmark (or Android Back Header on subpages) */}
          <div className="flex items-center gap-1.5 min-w-0">
            {mobileTopMeta.showBack ? (
              <>
                <button
                  type="button"
                  onClick={() => goBack(mobileTopMeta.backPath)}
                  aria-label="Go back"
                  className="md:hidden min-w-[44px] min-h-[44px] -ml-1.5 flex items-center justify-center rounded-xl text-[#111827] hover:bg-[#ECFDF5] active:scale-95"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <span className="md:hidden text-base font-editorial font-medium text-[#111827] truncate">
                  {mobileTopMeta.title}
                </span>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/');
                  }}
                  className="hidden md:inline-flex text-lg tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#064E3B] rounded whitespace-nowrap shrink-0"
                >
                  <BrandWordmark size="md" />
                </a>
              </>
            ) : (
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/');
                }}
                className="text-lg tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#064E3B] rounded whitespace-nowrap shrink-0"
              >
                <BrandWordmark size="md" />
              </a>
            )}
          </div>

          {/* Zone 2: Desktop Center Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-8"
          >
            <a
              href="/topics"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/topics');
              }}
              className={navLinkClass(pathname === '/topics')}
            >
              Topics
            </a>
            <a
              href="/explore"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/explore');
              }}
              className={navLinkClass(pathname === '/explore')}
            >
              Explore Articles
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/about');
              }}
              className={navLinkClass(pathname === '/about')}
            >
              About
            </a>
            <a
              href="/tutorial"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/tutorial');
              }}
              className={navLinkClass(pathname === '/tutorial')}
            >
              Tutorial
            </a>
            <a
              href={studioEntryPath}
              onClick={(e) => {
                e.preventDefault();
                handleNav(studioEntryPath);
              }}
              className={navLinkClass(pathname.startsWith('/studio'))}
            >
              Studio
            </a>
          </nav>

          {/* Zone 3: Notification Bell + Search + Account + Mobile App Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <NotificationBell />

            <button
              type="button"
              onClick={() => handleNav('/profile')}
              aria-label={`Saved reading list (${bookmarkedArticles.length})`}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 text-sm text-slate-700 bg-[#ECFDF5]/65 border border-[#064E3B]/15 rounded-lg hover:border-[#10B981] hover:text-[#111827] shadow-2xs transition-colors whitespace-nowrap shrink-0"
            >
              <Bookmark className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
              <span className="text-xs font-medium tabular-nums">
                Saved ({bookmarkedArticles.length})
              </span>
            </button>

            <button
              type="button"
              onClick={openSearch}
              aria-label="Open medical guide search"
              className="inline-flex items-center justify-center gap-2 min-w-[40px] min-h-[40px] sm:min-h-0 px-2.5 sm:px-3 py-2 text-sm text-slate-700 bg-[#ECFDF5]/65 border border-[#064E3B]/15 rounded-xl sm:rounded-lg hover:border-[#10B981] hover:text-[#111827] shadow-2xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E3B]"
            >
              <Search className="w-4 h-4 text-[#064E3B]/75" aria-hidden="true" />
              <span className="hidden sm:inline">Search...</span>
              <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] font-mono text-slate-500 bg-white border border-slate-200 rounded">
                ⌘K
              </kbd>
            </button>

            {authUser ? (
              <div className="hidden sm:inline-flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleNav('/auth')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#111827] bg-white border border-slate-200 hover:border-[#064E3B] rounded-lg whitespace-nowrap shrink-0"
                >
                  <span className="w-5 h-5 rounded-full bg-[#064E3B] text-white text-[10px] font-semibold flex items-center justify-center">
                    {authUser.avatarInitials}
                  </span>
                  <span className="max-w-[96px] truncate">{authUser.fullName}</span>
                </button>
                <button
                  type="button"
                  onClick={() => signOut()}
                  aria-label="Sign out"
                  title="Sign out"
                  className="p-2 text-slate-600 hover:text-[#991B1B] bg-white border border-slate-200 hover:border-[#991B1B]/40 rounded-lg transition-colors shrink-0"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open app menu and install options"
              aria-expanded={mobileMenuOpen}
              className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-[#064E3B]/15 bg-white text-[#111827] hover:bg-[#ECFDF5] focus-visible:outline-2 focus-visible:outline-[#064E3B]"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile App More & Install Bottom Sheet */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-[#111827]/45 backdrop-blur-[2px] flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile app menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <nav
            aria-label="Mobile navigation"
            className="animate-sheet-up w-full bg-white rounded-t-3xl border-t border-[#064E3B]/15 p-5 pb-[calc(1.75rem+env(safe-area-inset-bottom))] space-y-4 max-h-[85vh] overflow-y-auto"
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto -mt-1" />

            <div className="flex items-center justify-between">
              <BrandWordmark size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close app menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-[#ECFDF5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <PWAInstallButton onAfterTrigger={() => setMobileMenuOpen(false)} />

            {hasStudioAccess && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Studio Workspace
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {canAccessRx && (
                    <a
                      href="/studio/prescriptions"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav('/studio/prescriptions');
                      }}
                      className="min-h-[44px] flex items-center px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#064E3B] bg-[#ECFDF5] border border-[#10B981]/35"
                    >
                      Digital Rx & bKash
                    </a>
                  )}
                  {canAccessPatients && (
                    <a
                      href="/studio/patients"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav('/studio/patients');
                      }}
                      className="min-h-[44px] flex items-center px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#111827] bg-[#F4FBF8] border border-[#064E3B]/15"
                    >
                      Patient History
                    </a>
                  )}
                  {!canAccessRx && !canAccessPatients && (
                    <a
                      href={studioEntryPath}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNav(studioEntryPath);
                      }}
                      className="col-span-2 min-h-[44px] flex items-center px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#064E3B] bg-[#ECFDF5] border border-[#10B981]/35"
                    >
                      Open Permitted Studio
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <a
                href="/explore"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/explore');
                }}
                className="min-h-[44px] flex items-center px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#111827] bg-[#F4FBF8] border border-[#064E3B]/15"
              >
                Explore Guides
              </a>
              <a
                href="/profile"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/profile');
                }}
                className="min-h-[44px] flex items-center px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#111827] bg-[#F4FBF8] border border-[#064E3B]/15"
              >
                Saved ({bookmarkedArticles.length})
              </a>
              <a
                href="/tutorial"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/tutorial');
                }}
                className="min-h-[44px] flex items-center px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#111827] bg-[#F4FBF8] border border-[#064E3B]/15"
              >
                Tutorial Guide
              </a>
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/about');
                }}
                className="min-h-[44px] flex items-center px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#111827] bg-[#F4FBF8] border border-[#064E3B]/15"
              >
                About Kumars MED
              </a>
              <a
                href="/disclaimer"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/disclaimer');
                }}
                className="col-span-2 min-h-[44px] flex items-center px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-600 bg-[#F4FBF8] border border-[#064E3B]/15"
              >
                Medical Disclaimer & Privacy
              </a>
              {!hasStudioAccess && (
                <a
                  href="/studio"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/studio');
                  }}
                  className="col-span-2 min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-600 bg-white border border-slate-200"
                >
                  <span>Doctor & Reviewer Studio</span>
                  <span className="text-[11px] text-slate-400">Staff access</span>
                </a>
              )}
            </div>

            <div className="pt-2 border-t border-slate-200 flex items-center gap-2">
              {authUser ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav('/auth')}
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold text-[#111827] bg-[#F4FBF8] border border-[#064E3B]/15 text-left truncate"
                  >
                    Account: {authUser.fullName}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      signOut();
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-[#991B1B] border border-slate-200 bg-white"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAuthModal('signin');
                    }}
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#064E3B]"
                  >
                    Sign In / Google
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAuthModal('register');
                    }}
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold text-[#111827] bg-[#ECFDF5] border border-[#064E3B]/20"
                  >
                    Register
                  </button>
                </>
              )}
            </div>
          </nav>
        </div>
      )}

      <main className="flex-1 pb-4 md:pb-0">{children}</main>

      {/* Compact App Trust Footer on Mobile */}
      <div className="md:hidden pb-[calc(4.75rem+env(safe-area-inset-bottom))] pt-4 px-4 text-center text-[11px] text-slate-500 border-t border-[#064E3B]/10 bg-[#ECFDF5]/60">
        <span>© 2026 Kumars MED · </span>
        <a
          href="/disclaimer"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/disclaimer');
          }}
          className="inline-flex items-center min-h-[36px] underline underline-offset-2 hover:text-[#064E3B]"
        >
          Medical Disclaimer
        </a>
        <span> · Educational only</span>
      </div>

      {/* Full Editorial 3-Column Footer on Desktop */}
      <footer className="hidden md:block border-t border-[#064E3B]/12 bg-[#ECFDF5]/80 mt-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/');
              }}
              className="inline-flex items-center text-lg"
            >
              <BrandWordmark size="sm" />
            </a>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 max-w-xs">
              Plain-language medical guides paired with interactive anatomical diagrams,
              written with health educators and reviewed by licensed physicians.
            </p>
            <div className="mt-4 max-w-[210px]">
              <PWAInstallButton compact />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#111827] mb-3">Quick Links</h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li>
                <a
                  href="/topics"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/topics');
                  }}
                  className="hover:text-[#064E3B] transition-colors"
                >
                  Topics Directory
                </a>
              </li>
              <li>
                <a
                  href="/explore"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/explore');
                  }}
                  className="hover:text-[#064E3B] transition-colors"
                >
                  Explore Articles
                </a>
              </li>
              <li>
                <a
                  href="/about"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/about');
                  }}
                  className="hover:text-[#064E3B] transition-colors"
                >
                  About Kumars MED
                </a>
              </li>
              <li>
                <a
                  href="/profile"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/profile');
                  }}
                  className="hover:text-[#064E3B] transition-colors"
                >
                  Saved Reading List
                </a>
              </li>
              <li>
                <a
                  href="/tutorial"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/tutorial');
                  }}
                  className="hover:text-[#064E3B] transition-colors"
                >
                  Tutorial Guide
                </a>
              </li>
              <li>
                <a
                  href="/studio"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/studio');
                  }}
                  className="hover:text-[#064E3B] transition-colors"
                >
                  Author & Reviewer Studio
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#111827] mb-3">Medical Trust</h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li>
                <a
                  href="/disclaimer"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/disclaimer');
                  }}
                  className="hover:text-[#064E3B] transition-colors"
                >
                  Medical Disclaimer
                </a>
              </li>
              <li>
                <a
                  href="/about#editorial-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/about#editorial-policy');
                  }}
                  className="hover:text-[#064E3B] transition-colors"
                >
                  Editorial Policy
                </a>
              </li>
              <li>
                <a
                  href="/disclaimer#privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/disclaimer#privacy');
                  }}
                  className="hover:text-[#064E3B] transition-colors"
                >
                  Privacy Policy
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#064E3B]/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
            <span>© 2026 Kumars MED Public Health Library</span>
            <span>Educational information only · Not a substitute for personal medical advice</span>
          </div>
        </div>
      </footer>

      <PortalMobileBottomNav />
      <SearchOverlay />
    </div>
  );
}
