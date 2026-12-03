export type PortalBottomTab = 'home' | 'explore' | 'topics' | 'saved' | 'account' | 'studio';
export type StudioBottomTab = 'dashboard' | 'rx' | 'patients' | 'articles' | 'more';

export function resolvePortalBottomTab(
  pathname: string,
  hasStudioAccess = true
): PortalBottomTab {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (clean === '/studio' || clean.startsWith('/studio/')) return 'studio';
  if (clean === '/explore' || clean.startsWith('/article/')) return 'explore';
  if (clean === '/topics') return 'topics';
  if (clean === '/auth') return hasStudioAccess ? 'saved' : 'account';
  if (clean === '/profile') return 'saved';
  return 'home';
}

export function resolveStudioBottomTab(pathname: string): StudioBottomTab {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (clean === '/studio') return 'dashboard';
  if (clean.startsWith('/studio/prescriptions')) return 'rx';
  if (clean.startsWith('/studio/patients')) return 'patients';
  if (clean.startsWith('/studio/articles')) return 'articles';
  return 'more';
}

export interface MobileTopBarMeta {
  showBack: boolean;
  backPath: string;
  title: string;
}

export function getPortalMobileTopBarMeta(pathname: string): MobileTopBarMeta {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (clean.startsWith('/article/')) {
    return { showBack: true, backPath: '/explore', title: 'Medical Guide' };
  }
  if (clean.startsWith('/doctor/')) {
    return { showBack: true, backPath: '/explore', title: 'Doctor Profile' };
  }
  if (clean === '/topics') {
    return { showBack: false, backPath: '/', title: 'Topics' };
  }
  if (clean === '/explore') {
    return { showBack: false, backPath: '/', title: 'Explore' };
  }
  if (clean === '/profile') {
    return { showBack: false, backPath: '/', title: 'Saved' };
  }
  if (clean === '/auth') {
    return { showBack: true, backPath: '/', title: 'Account' };
  }
  if (clean === '/about') {
    return { showBack: true, backPath: '/', title: 'About' };
  }
  if (clean === '/disclaimer') {
    return { showBack: true, backPath: '/', title: 'Medical Disclaimer' };
  }
  if (clean === '/tutorial') {
    return { showBack: true, backPath: '/', title: 'Tutorial Guide' };
  }
  return { showBack: false, backPath: '/', title: 'Kumars MED' };
}

export function getSafeBackAction(historyDepth: number, fallbackPath: string): 'history' | string {
  return historyDepth > 0 ? 'history' : fallbackPath;
}

export function buildRxSharePayload(input: {
  patientName: string;
  doctorName: string;
  hideDoctorName?: boolean;
  feeBdt: number;
  isFree?: boolean;
  bkashNumber: string;
  unlockUrl: string;
}): { title: string; text: string; url: string } {
  const prescriberLabel = input.hideDoctorName ? 'Kumars MED Physician' : input.doctorName;
  const isFreeRx = Boolean(input.isFree || input.feeBdt === 0);
  return {
    title: `Digital Prescription — ${input.patientName}`,
    text: isFreeRx
      ? `${prescriberLabel} prepared your free Kumars MED digital prescription (৳0, instant PDF access):`
      : `${prescriberLabel} prepared your Kumars MED digital prescription. Fee: ৳${input.feeBdt} (bKash: ${input.bkashNumber}). Unlock PDF:`,
    url: input.unlockUrl,
  };
}

export function computeStickyViewportPercent(
  stickyHeightsPx: number[],
  viewportHeightPx: number
): number {
  if (viewportHeightPx <= 0) return 0;
  const total = stickyHeightsPx.reduce((sum, h) => sum + Math.max(0, h), 0);
  return Math.round((total / viewportHeightPx) * 1000) / 10;
}
