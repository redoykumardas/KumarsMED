import React from 'react';
import {
  Bookmark,
  Compass,
  FileText,
  Home,
  LayoutDashboard,
  LayoutGrid,
  Menu,
  Stethoscope,
  UserCircle2,
  Users,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import {
  resolvePortalBottomTab,
  resolveStudioBottomTab,
  type PortalBottomTab,
  type StudioBottomTab,
} from '../utils/mobileAppLogic';
import {
  canAccessStudioModule,
  canAccessStudioWorkspace,
  getDefaultStudioPath,
} from '../utils/studioLogic';
import type { StudioModuleId } from '../types/portal';

export function PortalMobileBottomNav() {
  const { pathname, navigate, bookmarkedArticles, hasPermission } = usePortal();
  const hasStudioAccess = canAccessStudioWorkspace(hasPermission);
  const activeTab = resolvePortalBottomTab(pathname, hasStudioAccess);

  const tabs: {
    id: PortalBottomTab;
    label: string;
    path: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'home', label: 'Home', path: '/', icon: Home },
    { id: 'explore', label: 'Explore', path: '/explore', icon: Compass },
    { id: 'topics', label: 'Topics', path: '/topics', icon: LayoutGrid },
    {
      id: 'saved',
      label: 'Saved',
      path: '/profile',
      icon: Bookmark,
      badge: bookmarkedArticles.length > 0 ? bookmarkedArticles.length : undefined,
    },
    hasStudioAccess
      ? {
          id: 'studio',
          label: 'Studio',
          path: getDefaultStudioPath(hasPermission),
          icon: Stethoscope,
        }
      : { id: 'account', label: 'Account', path: '/auth', icon: UserCircle2 },
  ];

  return (
    <nav
      aria-label="Mobile app navigation"
      className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 pb-safe"
    >
      <div className="grid grid-cols-5 h-14 max-w-lg mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.path)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors active:scale-[0.96] ${
                active ? 'text-[#064E3B]' : 'text-slate-500 hover:text-[#111827]'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-b-full bg-[#10B981]"
                />
              )}
              <span className="relative inline-flex items-center justify-center">
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                {tab.badge !== undefined && (
                  <span className="absolute -top-1 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#064E3B] text-white text-[9px] font-mono font-semibold flex items-center justify-center tabular-nums">
                    {tab.badge > 9 ? '9+' : tab.badge}
                  </span>
                )}
              </span>
              <span className={`text-[11px] leading-none whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function StudioMobileBottomNav({
  pendingRxCount,
  onOpenMore,
}: {
  pendingRxCount: number;
  onOpenMore: () => void;
}) {
  const { pathname, navigate, hasPermission } = usePortal();
  const activeTab = resolveStudioBottomTab(pathname);

  const allItems: {
    id: StudioBottomTab;
    moduleId?: StudioModuleId;
    label: string;
    path?: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', moduleId: 'dashboard', label: 'Overview', path: '/studio', icon: LayoutDashboard },
    {
      id: 'rx',
      moduleId: 'prescriptions',
      label: 'Rx & bKash',
      path: '/studio/prescriptions',
      icon: Stethoscope,
      badge: pendingRxCount > 0 ? pendingRxCount : undefined,
    },
    { id: 'patients', moduleId: 'patients', label: 'Patients', path: '/studio/patients', icon: Users },
    { id: 'articles', moduleId: 'articles', label: 'Guides', path: '/studio/articles', icon: FileText },
    { id: 'more', label: 'More', icon: Menu },
  ];

  const items = allItems.filter(
    (item) => !item.moduleId || canAccessStudioModule(item.moduleId, hasPermission)
  );

  const gridColsClass =
    items.length <= 2
      ? 'grid-cols-2'
      : items.length === 3
        ? 'grid-cols-3'
        : items.length === 4
          ? 'grid-cols-4'
          : 'grid-cols-5';

  return (
    <nav
      aria-label="Studio mobile navigation"
      className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 pb-safe"
    >
      <div className={`grid ${gridColsClass} h-14 max-w-xl mx-auto`}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.path) {
                  navigate(item.path);
                } else {
                  onOpenMore();
                }
              }}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors active:scale-[0.96] ${
                active ? 'text-[#064E3B]' : 'text-slate-500 hover:text-[#111827]'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-b-full bg-[#10B981]"
                />
              )}
              <span className="relative inline-flex items-center justify-center">
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                {item.badge !== undefined && (
                  <span className="absolute -top-1 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#D97706] text-white text-[9px] font-mono font-bold flex items-center justify-center tabular-nums">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </span>
              <span className={`text-[11px] leading-none whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
