import React, { Suspense, lazy, useCallback, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { PortalProvider, usePortal } from './context/PortalContext';
import { AuthNotificationsProvider } from './context/AuthNotificationsContext';
import { LayoutShell } from './components/LayoutShell';
import { StudioShell } from './components/StudioShell';
import { HomePage } from './pages/HomePage';
import { AuthModal } from './components/AuthModal';
import { LiveNotificationToast } from './components/LiveNotificationToast';
import { LoadingSplash } from './components/LoadingSplash';
import { OfflineIndicator } from './components/MobileAppPrimitives';
import { DEMO_STAFF_SESSIONS } from './data/studioSeedData';
import { useAuthNotifications } from './context/AuthNotificationsContext';
import { getDoctorForSession } from './utils/doctorQaLogic';
import {
  canAccessStudioModule,
  canAccessStudioWorkspace,
  getDefaultStudioPath,
  getRequiredModuleForPath,
  getStudioModuleLabel,
} from './utils/studioLogic';

const TopicsPage = lazy(() =>
  import('./pages/TopicsPage').then((m) => ({ default: m.TopicsPage }))
);
const ExplorePage = lazy(() =>
  import('./pages/ExplorePage').then((m) => ({ default: m.ExplorePage }))
);
const ArticlePage = lazy(() =>
  import('./pages/ArticlePage').then((m) => ({ default: m.ArticlePage }))
);
const DoctorProfilePage = lazy(() =>
  import('./pages/DoctorProfilePage').then((m) => ({ default: m.DoctorProfilePage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const DisclaimerPage = lazy(() =>
  import('./pages/DisclaimerPage').then((m) => ({ default: m.DisclaimerPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const TutorialPage = lazy(() =>
  import('./pages/TutorialPage').then((m) => ({ default: m.TutorialPage }))
);
const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const PrescriptionUnlockPage = lazy(() =>
  import('./pages/PrescriptionUnlockPage').then((m) => ({
    default: m.PrescriptionUnlockPage,
  }))
);
const RxEmailConfirmPage = lazy(() =>
  import('./pages/RxEmailConfirmPage').then((m) => ({
    default: m.RxEmailConfirmPage,
  }))
);

const StudioDashboardPage = lazy(() =>
  import('./pages/studio/StudioDashboardPage').then((m) => ({
    default: m.StudioDashboardPage,
  }))
);
const StudioArticlesPage = lazy(() =>
  import('./pages/studio/StudioArticlesPage').then((m) => ({
    default: m.StudioArticlesPage,
  }))
);
const ArticleEditorPage = lazy(() =>
  import('./pages/studio/ArticleEditorPage').then((m) => ({
    default: m.ArticleEditorPage,
  }))
);
const StudioMediaPage = lazy(() =>
  import('./pages/studio/StudioMediaPage').then((m) => ({
    default: m.StudioMediaPage,
  }))
);
const StudioTopicsPage = lazy(() =>
  import('./pages/studio/StudioTopicsPage').then((m) => ({
    default: m.StudioTopicsPage,
  }))
);
const StudioModerationPage = lazy(() =>
  import('./pages/studio/StudioModerationPage').then((m) => ({
    default: m.StudioModerationPage,
  }))
);
const StudioUsersPage = lazy(() =>
  import('./pages/studio/StudioUsersPage').then((m) => ({
    default: m.StudioUsersPage,
  }))
);
const StudioRolesPage = lazy(() =>
  import('./pages/studio/StudioRolesPage').then((m) => ({
    default: m.StudioRolesPage,
  }))
);
const StudioPrescriptionsPage = lazy(() =>
  import('./pages/studio/StudioPrescriptionsPage').then((m) => ({
    default: m.StudioPrescriptionsPage,
  }))
);
const StudioPatientsPage = lazy(() =>
  import('./pages/studio/StudioPatientsPage').then((m) => ({
    default: m.StudioPatientsPage,
  }))
);
const StudioDoctorQaPage = lazy(() =>
  import('./pages/studio/StudioDoctorQaPage').then((m) => ({
    default: m.StudioDoctorQaPage,
  }))
);

function AppRouteFallback() {
  return <LoadingSplash mode="route" />;
}

function PortalRouter() {
  const { pathname, search, navigate, hasPermission, session, switchSession, doctors } =
    usePortal();
  const { authUser } = useAuthNotifications();
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');

  // Studio Workspace Routes (Protected by RBAC guard)
  if (normalized === '/studio' || normalized.startsWith('/studio/')) {
    if (!canAccessStudioWorkspace(hasPermission)) {
      return (
        <LayoutShell>
          <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
            <div className="bg-white border border-emerald-950/12 rounded-2xl p-6 sm:p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] text-[#991B1B] flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-editorial font-medium text-[#111827]">
                Editorial Studio Access Required
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                You are currently browsing as{' '}
                <strong className="text-[#111827]">
                  {session.name} ({session.roleName})
                </strong>
                . Public reader accounts do not hold permissions for the Medical Editorial
                Studio.
              </p>

              <div className="pt-2 space-y-2 text-left">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Switch to Authorized Staff Role (Demo)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DEMO_STAFF_SESSIONS.filter((s) => s.roleId !== 'normal-user').map((staff) => (
                    <button
                      key={staff.userId || `${staff.name}::${staff.roleId}`}
                      type="button"
                      onClick={() => switchSession(staff)}
                      className="px-3 py-2.5 min-h-[44px] text-left rounded-lg border border-slate-200 bg-[#ECFDF5]/60 hover:border-[#064E3B] transition-colors"
                    >
                      <div className="text-xs font-semibold text-[#111827]">{staff.roleName}</div>
                      <div className="text-[11px] text-slate-500">{staff.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
                >
                  Return to Public Portal
                </button>
              </div>
            </div>
          </div>
        </LayoutShell>
      );
    }

    const requiredModule = getRequiredModuleForPath(normalized);
    if (requiredModule && !canAccessStudioModule(requiredModule, hasPermission)) {
      const fallbackStudioPath = getDefaultStudioPath(hasPermission);
      const moduleLabel = getStudioModuleLabel(requiredModule);
      return (
        <StudioShell
          title="Module Access Restricted"
          subtitle={`${session.roleName} does not have permission to view ${moduleLabel}`}
        >
          <div className="max-w-xl mx-auto py-8 sm:py-12">
            <div className="bg-white border border-emerald-950/12 rounded-2xl p-6 sm:p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] text-[#991B1B] flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="text-2xl font-editorial font-medium text-[#111827]">
                No Access to {moduleLabel}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your current role{' '}
                <strong className="text-[#111827]">
                  {session.name} ({session.roleName})
                </strong>{' '}
                does not include permission to view or use the <strong>{moduleLabel}</strong>{' '}
                module. Contact a Superadmin in Roles &amp; RBAC to grant access.
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                {fallbackStudioPath !== '/' && (
                  <button
                    type="button"
                    onClick={() => navigate(fallbackStudioPath)}
                    className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
                  >
                    Go to Permitted Workspace
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:border-[#064E3B] rounded-lg"
                >
                  Return to Public Portal
                </button>
              </div>
            </div>
          </div>
        </StudioShell>
      );
    }

    if (normalized === '/studio') {
      return <StudioDashboardPage />;
    }
    if (normalized === '/studio/articles') {
      return <StudioArticlesPage />;
    }
    if (normalized === '/studio/articles/new') {
      if (!hasPermission('create_article')) {
        return (
          <StudioShell
            title="Create Guide Restricted"
            subtitle={`${session.roleName} cannot create new medical guides`}
          >
            <div className="max-w-xl mx-auto py-8">
              <div className="bg-white border border-emerald-950/12 rounded-2xl p-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] text-[#991B1B] flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-editorial font-medium text-[#111827]">
                  Create Article Permission Required
                </h2>
                <p className="text-sm text-slate-600">
                  Your role ({session.roleName}) does not have the <strong>Create articles</strong>{' '}
                  permission.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/studio/articles')}
                  className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
                >
                  Back to Articles &amp; Review
                </button>
              </div>
            </div>
          </StudioShell>
        );
      }
      return <ArticleEditorPage key={`${normalized}${search}`} />;
    }
    const studioEditMatch = normalized.match(/^\/studio\/articles\/edit\/([^/]+)$/);
    if (studioEditMatch) {
      return (
        <ArticleEditorPage
          key={`${normalized}${search}`}
          articleId={decodeURIComponent(studioEditMatch[1])}
        />
      );
    }
    if (normalized === '/studio/media') {
      return <StudioMediaPage />;
    }
    if (normalized === '/studio/topics') {
      return <StudioTopicsPage />;
    }
    if (normalized === '/studio/moderation') {
      return <StudioModerationPage />;
    }
    if (normalized === '/studio/doctor-qa') {
      const activeDoctor = getDoctorForSession(doctors, session, authUser);
      if (hasPermission('moderate_comments') || Boolean(activeDoctor)) {
        return <StudioDoctorQaPage />;
      }
      const fallbackStudioPath = getDefaultStudioPath(hasPermission);
      return (
        <StudioShell
          title="Doctor Q&A Restricted"
          subtitle="Sign in or switch to a Medical Board physician account to view Doctor Q&A"
        >
          <div className="max-w-xl mx-auto py-8">
            <div className="bg-white border border-emerald-950/12 rounded-2xl p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] text-[#991B1B] flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-editorial font-medium text-[#111827]">
                Physician Q&amp;A Access Required
              </h2>
              <p className="text-sm text-slate-600">
                Only Medical Board physicians and Q&amp;A moderators can access the Studio Doctor Q&amp;A Desk.
              </p>
              <button
                type="button"
                onClick={() => navigate(fallbackStudioPath)}
                className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#064E3B] rounded-lg"
              >
                Back to Workspace
              </button>
            </div>
          </div>
        </StudioShell>
      );
    }
    if (normalized === '/studio/users') {
      return <StudioUsersPage />;
    }
    if (normalized === '/studio/roles') {
      return <StudioRolesPage />;
    }
    if (normalized === '/studio/prescriptions') {
      return <StudioPrescriptionsPage />;
    }
    if (normalized === '/studio/patients') {
      return <StudioPatientsPage />;
    }

    const fallbackStudioPath = getDefaultStudioPath(hasPermission);
    return (
      <StudioShell title="Studio Page Not Found">
        <div className="max-w-xl mx-auto py-10 text-center space-y-4">
          <h2 className="text-2xl font-editorial font-medium text-[#111827]">
            Studio route not found
          </h2>
          <p className="text-sm text-slate-600">
            The requested Clinical Studio page does not exist.
          </p>
          <button
            type="button"
            onClick={() => navigate(fallbackStudioPath)}
            className="px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#064E3B] rounded-lg"
          >
            Back to Workspace
          </button>
        </div>
      </StudioShell>
    );
  }

  // Distraction-free Patient Digital Prescription & bKash Unlock Route
  const rxMatch = normalized.match(/^\/rx\/([^/]+)$/);
  if (rxMatch) {
    return <PrescriptionUnlockPage token={decodeURIComponent(rxMatch[1])} />;
  }

  // Passwordless Doctor Email Action Route (Accept/Reject TrxID without portal login)
  const rxConfirmMatch = normalized.match(/^\/rx-confirm\/([^/]+)$/);
  if (rxConfirmMatch) {
    return <RxEmailConfirmPage token={decodeURIComponent(rxConfirmMatch[1])} />;
  }

  // Public Reader Portal Routes (Wrapped in shared Header + Footer LayoutShell)
  const renderPublicRoute = () => {
    if (normalized === '/') {
      return <HomePage />;
    }
    if (normalized === '/topics') {
      return <TopicsPage />;
    }
    if (normalized === '/explore') {
      return <ExplorePage />;
    }
    if (normalized === '/about') {
      return <AboutPage />;
    }
    if (normalized === '/disclaimer') {
      return <DisclaimerPage />;
    }
    if (normalized === '/profile') {
      return <ProfilePage />;
    }
    if (normalized === '/auth') {
      return <AuthPage />;
    }
    if (normalized === '/tutorial') {
      return <TutorialPage />;
    }

    const articleMatch = normalized.match(/^\/article\/([^/]+)$/);
    if (articleMatch) {
      return <ArticlePage slug={decodeURIComponent(articleMatch[1])} />;
    }

    const doctorQaMatch = normalized.match(/^\/doctor\/([^/]+)\/qa$/);
    if (doctorQaMatch) {
      return (
        <DoctorProfilePage
          slug={decodeURIComponent(doctorQaMatch[1])}
          initialTab="qa"
        />
      );
    }

    const doctorMatch = normalized.match(/^\/doctor\/([^/]+)$/);
    if (doctorMatch) {
      return <DoctorProfilePage slug={decodeURIComponent(doctorMatch[1])} />;
    }

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="text-3xl font-editorial font-medium text-[#111827]">
          Page not found
        </h1>
        <p className="mt-2 text-slate-600">
          The page you requested could not be found in our medical library.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-6 px-5 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
        >
          Return Home
        </button>
      </div>
    );
  };

  return <LayoutShell>{renderPublicRoute()}</LayoutShell>;
}

const SPLASH_SESSION_KEY = 'kumarsmed_boot_splash_v1';

export default function App() {
  const [showStartupSplash, setShowStartupSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const handleFinishSplash = useCallback(() => {
    setShowStartupSplash(false);
    try {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  return (
    <PortalProvider>
      <AuthNotificationsProvider>
        <Suspense fallback={<AppRouteFallback />}>
          <PortalRouter />
        </Suspense>
        {showStartupSplash && <LoadingSplash mode="startup" onFinish={handleFinishSplash} />}
        <AuthModal />
        <LiveNotificationToast />
        <OfflineIndicator />
      </AuthNotificationsProvider>
    </PortalProvider>
  );
}
