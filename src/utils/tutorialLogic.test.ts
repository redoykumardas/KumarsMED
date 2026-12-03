import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTutorialRoleGuide, resolveTutorialRoleVariant } from './tutorialLogic';

test('normal-user (Reader) receives reader-focused tutorial with zero Studio/editor creation copy', () => {
  const guide = resolveTutorialRoleGuide('normal-user', []);
  assert.equal(guide.variant, 'reader');
  assert.equal(guide.showEditorCompareControls, false);
  assert.equal(guide.primaryCta.path, '/explore');
  assert.equal(guide.secondaryCta.path, '/profile');
  assert.equal(guide.heroTitle.includes('How to Build & Review'), false);
  assert.equal(guide.primaryCta.path.startsWith('/studio'), false);
});

test('author, special-author, and admin roles receive tailored guides', () => {
  const authorGuide = resolveTutorialRoleGuide('author', ['create_article', 'edit_own_article', 'submit_for_review']);
  assert.equal(authorGuide.variant, 'author');
  assert.equal(authorGuide.primaryCta.path, '/studio/articles/new?example=asthma');

  const doctorGuide = resolveTutorialRoleGuide('special-author', [
    'publish_article',
    'manage_prescriptions',
  ]);
  assert.equal(doctorGuide.variant, 'doctor');
  assert.equal(doctorGuide.primaryCta.path, '/studio/prescriptions');
  assert.equal(doctorGuide.secondaryCta.path, '/studio/doctor-qa');

  const adminGuide = resolveTutorialRoleGuide('admin', ['review_approve_article', 'manage_users']);
  assert.equal(adminGuide.variant, 'admin');
  assert.equal(adminGuide.primaryCta.path, '/studio/articles');
});

test('custom roles infer appropriate tutorial variant from permissions', () => {
  assert.equal(resolveTutorialRoleVariant('role-custom-rx', ['manage_prescriptions']), 'doctor');
  assert.equal(resolveTutorialRoleVariant('role-custom-reviewer', ['review_approve_article']), 'admin');
  assert.equal(resolveTutorialRoleVariant('role-custom-writer', ['create_article']), 'author');
  assert.equal(resolveTutorialRoleVariant('role-custom-reader', []), 'reader');
});
