import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRxSharePayload,
  computeStickyViewportPercent,
  getPortalMobileTopBarMeta,
  getSafeBackAction,
  resolvePortalBottomTab,
  resolveStudioBottomTab,
} from './mobileAppLogic';

test('resolvePortalBottomTab maps portal routes to 5 mobile thumb destinations', () => {
  assert.equal(resolvePortalBottomTab('/'), 'home');
  assert.equal(resolvePortalBottomTab('/explore'), 'explore');
  assert.equal(resolvePortalBottomTab('/article/understanding-hypertension'), 'explore');
  assert.equal(resolvePortalBottomTab('/topics'), 'topics');
  assert.equal(resolvePortalBottomTab('/profile'), 'saved');
  assert.equal(resolvePortalBottomTab('/auth', true), 'saved');
  assert.equal(resolvePortalBottomTab('/auth', false), 'account');
  assert.equal(resolvePortalBottomTab('/studio'), 'studio');
  assert.equal(resolvePortalBottomTab('/studio/prescriptions'), 'studio');
});

test('resolveStudioBottomTab maps studio routes accurately', () => {
  assert.equal(resolveStudioBottomTab('/studio'), 'dashboard');
  assert.equal(resolveStudioBottomTab('/studio/prescriptions'), 'rx');
  assert.equal(resolveStudioBottomTab('/studio/patients'), 'patients');
  assert.equal(resolveStudioBottomTab('/studio/articles/new'), 'articles');
  assert.equal(resolveStudioBottomTab('/studio/media'), 'more');
  assert.equal(resolveStudioBottomTab('/studio/roles'), 'more');
});

test('getPortalMobileTopBarMeta shows back navigation only on sub-pages', () => {
  assert.deepEqual(getPortalMobileTopBarMeta('/'), {
    showBack: false,
    backPath: '/',
    title: 'Kumars MED',
  });
  assert.deepEqual(getPortalMobileTopBarMeta('/article/asthma-guide'), {
    showBack: true,
    backPath: '/explore',
    title: 'Medical Guide',
  });
  assert.deepEqual(getPortalMobileTopBarMeta('/auth'), {
    showBack: true,
    backPath: '/',
    title: 'Account',
  });
});

test('getSafeBackAction uses browser history when internal depth > 0 else fallback', () => {
  assert.equal(getSafeBackAction(2, '/explore'), 'history');
  assert.equal(getSafeBackAction(0, '/explore'), '/explore');
});

test('buildRxSharePayload formats clean native share sheet payload', () => {
  const payload = buildRxSharePayload({
    patientName: 'Tariqul Islam',
    doctorName: 'Dr. Ananya Patel',
    feeBdt: 500,
    bkashNumber: '01711223344',
    unlockUrl: 'https://kumarsmed.com/rx/abc123',
  });
  assert.equal(payload.title, 'Digital Prescription — Tariqul Islam');
  assert.match(payload.text, /৳500/);
  assert.match(payload.text, /01711223344/);
  assert.equal(payload.url, 'https://kumarsmed.com/rx/abc123');
});

test('computeStickyViewportPercent keeps mobile chrome under 15% cap', () => {
  // 52px top bar + 56px bottom nav on 844px mobile viewport = 12.8%
  const pct = computeStickyViewportPercent([52, 56], 844);
  assert.equal(pct, 12.8);
  assert.ok(pct <= 15);
});
