import type { NotificationCategory, RealtimeNotification } from '../types/auth';

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export interface PasswordValidationResult {
  valid: boolean;
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too short' | 'Weak' | 'Fair' | 'Strong' | 'Very strong';
  reason?: string;
}

export function validatePasswordStrength(password: string): PasswordValidationResult {
  if (!password || password.length < 8) {
    return {
      valid: false,
      score: 0,
      label: 'Too short',
      reason: 'Password must be at least 8 characters long.',
    };
  }

  let score = 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;

  const clamped = Math.min(4, score) as 1 | 2 | 3 | 4;
  const labels: Record<1 | 2 | 3 | 4, PasswordValidationResult['label']> = {
    1: 'Weak',
    2: 'Fair',
    3: 'Strong',
    4: 'Very strong',
  };

  return {
    valid: true,
    score: clamped,
    label: labels[clamped],
  };
}

export function computeAvatarInitials(fullName: string): string {
  const cleaned = fullName
    .trim()
    .replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean);
  if (cleaned.length === 0) return 'KM';
  if (cleaned.length === 1) return cleaned[0].slice(0, 2).toUpperCase();
  return `${cleaned[0].charAt(0)}${cleaned[cleaned.length - 1].charAt(0)}`.toUpperCase();
}

export function upsertRealtimeNotification(
  list: RealtimeNotification[],
  incoming: RealtimeNotification,
  maxItems = 50
): RealtimeNotification[] {
  const existingIdx = list.findIndex((n) => n.id === incoming.id);
  if (existingIdx >= 0) {
    const next = list.slice();
    next[existingIdx] = incoming;
    return next;
  }
  return [incoming, ...list].slice(0, maxItems);
}

export function filterNotificationsByCategory(
  list: RealtimeNotification[],
  category: 'all' | NotificationCategory
): RealtimeNotification[] {
  if (category === 'all') return list;
  return list.filter((item) => item.category === category);
}

export function countUnreadNotifications(list: RealtimeNotification[]): number {
  let count = 0;
  for (const item of list) {
    if (!item.read) count += 1;
  }
  return count;
}

export function formatRelativeNotificationTime(isoDate: string, nowMs = Date.now()): string {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return isoDate;
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 15) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(parsed).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
  });
}
