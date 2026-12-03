import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  FileText,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Shield,
  Stethoscope,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { DEMO_STAFF_SESSIONS } from '../data/studioSeedData';
import type { StudioModuleId } from '../types/portal';
import {
  computeDoctorQaStats,
  getDoctorForSession,
  getDoctorQaThreads,
} from '../utils/doctorQaLogic';
import {
  buildStudioRequestHeaders,
  canAccessStudioModule,
  filterStudioArticlesForViewer,
  getStudioActorId,
  isPrivilegedAdminRole,
} from '../utils/studioLogic';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { usePortal } from '../context/PortalContext';
import { BrandWordmark } from './BrandLogo';
import { PWAInstallButton } from './MobileAppPrimitives';
import { StudioMobileBottomNav } from './MobileBottomNav';
import { NotificationBell } from './NotificationBell';

export function StudioShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const {
    pathname,
    navigate,
    goBack,
    session,
    switchSession,
    hasPermission,
    activeRolePermissions,
    roles,
    articles,
    doctors,
  } = usePortal();
  const { authUser, authToken, openAuthModal, signOut } = useAuthNotifications();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [pendingRxCount, setPendingRxCount] = useState(0);
  const sheetTouchStartY = useRef<number | null>(null);

  const canAccessRx = canAccessStudioModule('prescriptions', hasPermission);
  const viewerId = getStudioActorId(session, authUser);
  const viewerName = authUser?.fullName || session.name;
  const viewerRoleId = authUser?.roleId || session.roleId;
  const activeDoctor = getDoctorForSession(doctors, session, authUser);
  const isPrivileged = isPrivilegedAdminRole(viewerRoleId);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);

  useEffect(() => {
    if (!canAccessRx) {
      setPendingRxCount(0);
      return;
    }
    let active = true;
    const loadPendingRx = async () => {
      try {
        const res = await fetch('/api/studio/rx', {
          headers: buildStudioRequestHeaders({
            authToken,
            authUser,
            session,
            activeRolePermissions,
          }),
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        const count = Array.isArray(data.prescriptions)
          ? data.prescriptions.filter(
              (p: { archived?: boolean; paymentStatus?: string }) =>
                !p.archived && p.paymentStatus === 'pending_verification'
            ).length
          : 0;
        if (active) setPendingRxCount(count);
      } catch {
        // ignore transient network check
      }
    };
    loadPendingRx();
    const id = window.setInterval(loadPendingRx, 8000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [canAccessRx, authToken, authUser, session, activeRolePermissions, pathname]);

  const scopedArticles = filterStudioArticlesForViewer(articles, {
    viewerId,
    viewerName,
    roleId: viewerRoleId,
  });
  const pendingCommentsCount = scopedArticles.reduce(
    (sum, a) => sum + a.comments.filter((c) => c.status === 'pending').length,
    0
  );
  const reviewQueueCount = scopedArticles.filter((a) => a.editorialStatus === 'in_review').length;
  const doctorQaNeedsReplyCount = (() => {
    if (isPrivileged || hasPermission('moderate_comments')) {
      return doctors.reduce(
        (sum, doc) =>
          sum +
          computeDoctorQaStats(
            getDoctorQaThreads(articles, doc, { includePending: true })
          ).needsReplyCount,
        0
      );
    }
    if (activeDoctor) {
      return computeDoctorQaStats(
        getDoctorQaThreads(articles, activeDoctor, { includePending: true })
      ).needsReplyCount;
    }
    return 0;
  })();

  const allNavItems: {
    moduleId?: StudioModuleId;
    path: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
    visible?: boolean;
  }[] = [
    { moduleId: 'dashboard', path: '/studio', label: 'Dashboard', icon: LayoutDashboard },
    {
      moduleId: 'prescriptions',
      path: '/studio/prescriptions',
      label: 'Prescriptions & bKash',
      icon: Stethoscope,
      count: pendingRxCount > 0 ? pendingRxCount : undefined,
    },
    {
      moduleId: 'patients',
      path: '/studio/patients',
      label: 'Patients & History',
      icon: Users,
    },
    {
      moduleId: 'articles',
      path: '/studio/articles',
      label: 'Articles & Review',
      icon: FileText,
      count: reviewQueueCount > 0 ? reviewQueueCount : undefined,
    },
    { moduleId: 'media', path: '/studio/media', label: 'Media Library', icon: ImageIcon },
    { moduleId: 'topics', path: '/studio/topics', label: 'Topic Tree', icon: FolderTree },
    {
      path: '/studio/doctor-qa',
      label: activeDoctor && !isPrivileged ? 'My Doctor Q&A' : 'Doctor Q&A',
      icon: MessageSquare,
      count: doctorQaNeedsReplyCount > 0 ? doctorQaNeedsReplyCount : undefined,
      visible: hasPermission('moderate_comments') || Boolean(activeDoctor),
    },
    {
      moduleId: 'moderation',
      path: '/studio/moderation',
      label: 'Q&A & Doctors',
      icon: MessageSquare,
      count:
        hasPermission('moderate_comments') && pendingCommentsCount > 0
          ? pendingCommentsCount
          : undefined,
    },
    { moduleId: 'users', path: '/studio/users', label: 'User Management', icon: UserCheck },
    { moduleId: 'roles', path: '/studio/roles', label: 'Roles & RBAC', icon: Shield },
    { path: '/tutorial', label: 'Tutorial Guide', icon: BookOpen },
  ];

  const navItems = allNavItems.filter(
    (item) =>
      (item.visible === undefined || item.visible) &&
      (!item.moduleId || canAccessStudioModule(item.moduleId, hasPermission))
  );

  const availableWorkspaceSessions = [
    ...DEMO_STAFF_SESSIONS,
    ...roles
      .filter((r) => !DEMO_STAFF_SESSIONS.some((s) => s.roleId === r.id))
      .map((r) => ({
        name: r.name,
        roleId: r.id,
        roleName: r.name,
      })),
  ];

  const isNavActive = (path: string) => {
    if (path === '/studio') return pathname === '/studio';
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-4 py-4 border-b border-[#064E3B]/10">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="inline-block"
        >
          <BrandWordmark size="sm" />
        </a>
        <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#064E3B]">
          Medical Editorial Studio
        </div>
      </div>

      <nav aria-label="Studio navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.path);
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                navigate(item.path);
              }}
              className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                active
                  ? 'bg-[#064E3B] text-white'
                  : 'text-slate-700 hover:bg-[#ECFDF5] hover:text-[#111827]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 text-[11px] font-mono rounded tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-[#FEF3C7] text-[#92400E]'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Role / Staff Switcher + Install App */}
      <div className="p-3.5 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:pb-3.5 border-t border-[#064E3B]/10 bg-[#ECFDF5]/65 space-y-2.5">
        <PWAInstallButton compact onAfterTrigger={() => setMobileNavOpen(false)} />

        <div>
          <label
            htmlFor="studio-role-switcher"
            className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
            <span>Active Workspace Role</span>
          </label>
          <select
            id="studio-role-switcher"
            value={
              availableWorkspaceSessions.some(
                (s) => `${s.name}::${s.roleId}` === `${session.name}::${session.roleId}`
              )
                ? `${session.name}::${session.roleId}`
                : `${session.roleName}::${session.roleId}`
            }
            onChange={(e) => {
              const found = availableWorkspaceSessions.find(
                (s) => `${s.name}::${s.roleId}` === e.target.value
              );
              if (found) switchSession(found);
            }}
            className="w-full min-h-[44px] sm:min-h-[40px] px-2.5 py-2 text-base sm:text-xs font-medium bg-white border border-slate-300 rounded-lg text-[#111827] focus:outline-none focus:border-[#064E3B]"
          >
            {availableWorkspaceSessions.map((s) => (
              <option key={`${s.name}::${s.roleId}`} value={`${s.name}::${s.roleId}`}>
                {s.name} ({s.roleName})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          {authUser ? (
            <button
              type="button"
              onClick={() => signOut()}
              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#991B1B] bg-white border border-slate-300 rounded-lg hover:border-[#991B1B]"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign In / Register</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:border-[#064E3B]/40 hover:text-[#111827] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Public Reader Portal</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4FBF8] text-[#111827] flex">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:block w-[252px] shrink-0 bg-white border-r border-[#064E3B]/12 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile App "More" Bottom Sheet (Replaces Sidebar Drawer on Mobile) */}
      {mobileNavOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#111827]/45 backdrop-blur-[2px] flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Studio navigation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <div className="animate-sheet-up w-full max-h-[85vh] bg-white rounded-t-3xl border-t border-[#064E3B]/15 shadow-2xl overflow-y-auto px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] space-y-4">
            {/* Swipe-Down Handle & Sheet Header */}
            <div
              onTouchStart={(e) => {
                sheetTouchStartY.current = e.touches[0]?.clientY ?? null;
              }}
              onTouchEnd={(e) => {
                const startY = sheetTouchStartY.current;
                sheetTouchStartY.current = null;
                const endY = e.changedTouches[0]?.clientY;
                if (startY !== null && endY !== undefined && endY - startY > 56) {
                  setMobileNavOpen(false);
                }
              }}
              className="space-y-2.5"
            >
              <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto" />
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-base font-editorial font-semibold text-[#111827] truncate">
                    Studio Tools &amp; Account
                  </div>
                  <div className="text-[11px] font-medium text-[#064E3B] truncate">
                    {session.name} · {session.roleName}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close studio menu"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-[#ECFDF5] shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Secondary Studio Tools Grid (avoids duplicating bottom tab destinations) */}
            <nav aria-label="Studio tools" className="grid grid-cols-2 gap-2.5">
              {navItems
                .filter(
                  (item) =>
                    !['/studio', '/studio/prescriptions', '/studio/patients', '/studio/articles'].includes(
                      item.path
                    )
                )
                .map((item) => {
                  const Icon = item.icon;
                  const active = isNavActive(item.path);
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        setMobileNavOpen(false);
                        navigate(item.path);
                      }}
                      className={`min-h-[54px] flex items-center justify-between gap-1.5 px-3 py-3 rounded-2xl border text-left transition-colors active:scale-[0.98] ${
                        active
                          ? 'bg-[#064E3B] text-white border-[#064E3B]'
                          : 'bg-[#F4FBF8] text-[#111827] border-[#064E3B]/15 hover:border-[#10B981]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-white' : 'text-[#064E3B]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-semibold truncate">{item.label}</span>
                      </span>
                      {item.count !== undefined && (
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded tabular-nums shrink-0 ${
                            active ? 'bg-white/20 text-white' : 'bg-[#FEF3C7] text-[#92400E]'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}

              {hasPermission('create_article') && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    navigate('/studio/articles/new');
                  }}
                  className="min-h-[54px] flex items-center gap-2.5 px-3.5 py-3 rounded-2xl border border-[#10B981]/40 bg-[#ECFDF5] text-[#064E3B] text-left transition-colors active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold truncate">New Visual Guide</span>
                </button>
              )}
            </nav>

            {/* Role Switcher & App Install Card */}
            <div className="p-3.5 rounded-2xl bg-[#F4FBF8] border border-[#064E3B]/15 space-y-3">
              <div>
                <label
                  htmlFor="studio-mobile-role-switcher"
                  className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                  <span>Active Workspace Role</span>
                </label>
                <select
                  id="studio-mobile-role-switcher"
                  value={
                    availableWorkspaceSessions.some(
                      (s) => `${s.name}::${s.roleId}` === `${session.name}::${session.roleId}`
                    )
                      ? `${session.name}::${session.roleId}`
                      : `${session.roleName}::${session.roleId}`
                  }
                  onChange={(e) => {
                    const found = availableWorkspaceSessions.find(
                      (s) => `${s.name}::${s.roleId}` === e.target.value
                    );
                    if (found) switchSession(found);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 text-base font-medium bg-white border border-slate-300 rounded-xl text-[#111827] focus:outline-none focus:border-[#064E3B]"
                >
                  {availableWorkspaceSessions.map((s) => (
                    <option key={`${s.name}::${s.roleId}`} value={`${s.name}::${s.roleId}`}>
                      {s.name} ({s.roleName})
                    </option>
                  ))}
                </select>
              </div>

              <PWAInstallButton onAfterTrigger={() => setMobileNavOpen(false)} />
            </div>

            {/* Bottom Action Bar: Public Portal + Auth */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  navigate('/');
                }}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#111827] bg-white border border-slate-300 rounded-xl hover:border-slate-400"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Public Reader Portal</span>
              </button>

              {authUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    signOut();
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#991B1B] bg-white border border-slate-300 rounded-xl hover:border-[#991B1B]"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    openAuthModal('signin');
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-xl"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign In / Register</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Single-Row App Bar on Mobile (52px), Full Header on Desktop */}
        <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#064E3B]/10 px-3 sm:px-6 lg:px-8 h-13 lg:h-auto lg:py-3.5 flex items-center pt-safe">
          <div className="max-w-[1320px] w-full mx-auto flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => goBack('/')}
                aria-label="Go back"
                className="lg:hidden min-w-[44px] min-h-[44px] -ml-1 flex items-center justify-center rounded-xl text-[#111827] hover:bg-[#ECFDF5] shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl lg:text-2xl font-editorial font-medium text-[#111827] truncate">
                  {title.startsWith('Digital Prescriptions') ? (
                    <>
                      <span className="sm:hidden">Digital Rx</span>
                      <span className="hidden sm:inline">{title}</span>
                    </>
                  ) : (
                    title
                  )}
                </h1>
                {subtitle && (
                  <p className="hidden lg:block text-sm text-slate-500 truncate">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span className="lg:hidden text-[11px] font-medium text-[#064E3B] bg-[#ECFDF5] px-2 py-1 rounded-md whitespace-nowrap">
                <span className="sm:hidden">{session.roleName.split(' / ')[0]}</span>
                <span className="hidden sm:inline">{session.roleName}</span>
              </span>
              <NotificationBell />
              <div className="hidden lg:flex items-center gap-2.5">
                {actions}
                {!actions && hasPermission('create_article') && (
                  <button
                    type="button"
                    onClick={() => navigate('/studio/articles/new')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>New Visual Guide</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-3.5 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-[1320px] w-full mx-auto">
          {/* Mobile Contextual Action Toolbar (kept out of sticky top bar to stay < 15% cap) */}
          {(actions || hasPermission('create_article')) && (
            <div className="no-print lg:hidden mb-4 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
              {actions ? (
                actions
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/studio/articles/new')}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-xl transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>New Visual Guide</span>
                </button>
              )}
            </div>
          )}

          {children}
        </main>
      </div>

      <StudioMobileBottomNav
        pendingRxCount={pendingRxCount}
        onOpenMore={() => setMobileNavOpen(true)}
      />
    </div>
  );
}
