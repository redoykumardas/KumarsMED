import assert from 'node:assert/strict';
import test from 'node:test';
import type { RealtimeNotification } from '../types/auth.ts';
import {
  computeAvatarInitials,
  countUnreadNotifications,
  filterNotificationsByCategory,
  formatRelativeNotificationTime,
  isValidEmail,
  upsertRealtimeNotification,
  validatePasswordStrength,
} from './authLogic.ts';

test('isValidEmail validates standard email addresses and rejects malformed ones', () => {
  assert.equal(isValidEmail('dr.ananya@kumarsmed.com'), true);
  assert.equal(isValidEmail('bad-email'), false);
  assert.equal(isValidEmail('missing@domain'), false);
});

test('validatePasswordStrength enforces minimum 8 characters and scores complexity', () => {
  assert.equal(validatePasswordStrength('short').valid, false);
  const strong = validatePasswordStrength('MedCare2026!');
  assert.equal(strong.valid, true);
  assert.equal(strong.score >= 3, true);
});

test('computeAvatarInitials strips clinical honorifics cleanly', () => {
  assert.equal(computeAvatarInitials('Dr. Ananya Patel'), 'AP');
  assert.equal(computeAvatarInitials('Tariqul Islam'), 'TI');
  assert.equal(computeAvatarInitials('Redoy'), 'RE');
});

test('upsertRealtimeNotification prevents duplicate IDs across WebSocket reconnects', () => {
  const n1: RealtimeNotification = {
    id: 'notif-1',
    category: 'auth',
    title: 'Signed in',
    body: 'Signed in with Google',
    actorName: 'Dr. Patel',
    targetUserId: null,
    linkPath: '/profile',
    severity: 'success',
    createdAt: '2026-12-02T10:00:00Z',
    read: false,
  };
  const merged = upsertRealtimeNotification([n1], { ...n1, read: true });
  assert.equal(merged.length, 1);
  assert.equal(merged[0].read, true);
  assert.equal(countUnreadNotifications(merged), 0);

  const n2: RealtimeNotification = { ...n1, id: 'notif-2', category: 'rx', read: false };
  const both = upsertRealtimeNotification(merged, n2);
  assert.equal(both.length, 2);
  assert.equal(filterNotificationsByCategory(both, 'rx').length, 1);
});

test('formatRelativeNotificationTime formats seconds, minutes, and hours accurately', () => {
  const now = Date.parse('2026-12-02T12:00:00Z');
  assert.equal(formatRelativeNotificationTime('2026-12-02T11:59:55Z', now), 'Just now');
  assert.equal(formatRelativeNotificationTime('2026-12-02T11:55:00Z', now), '5m ago');
  assert.equal(formatRelativeNotificationTime('2026-12-02T09:00:00Z', now), '3h ago');
});
