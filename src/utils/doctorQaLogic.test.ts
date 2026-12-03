import test from 'node:test';
import assert from 'node:assert/strict';
import { MEDICAL_ARTICLES, MEDICAL_DOCTORS } from '../data/medicalData';
import {
  buildDoctorStaffSession,
  canSessionModerateDoctorQa,
  computeDoctorQaStats,
  getDoctorForSession,
  getDoctorQaThreads,
  getDoctorRoleInArticle,
  isArticleAssignedToDoctor,
} from './doctorQaLogic';

test('isArticleAssignedToDoctor matches reviewer and author slugs accurately', () => {
  const patel = MEDICAL_DOCTORS.find((d) => d.slug === 'dr-ananya-patel')!;
  const tanaka = MEDICAL_DOCTORS.find((d) => d.slug === 'dr-kenji-tanaka')!;
  const htn = MEDICAL_ARTICLES.find((a) => a.slug === 'understanding-hypertension')!;

  assert.equal(isArticleAssignedToDoctor(htn, patel), true);
  assert.equal(isArticleAssignedToDoctor(htn, tanaka), false);
  assert.equal(getDoctorRoleInArticle(htn, patel), 'reviewer');

  const diabetes = MEDICAL_ARTICLES.find((a) => a.slug === 'insulin-glucose-type-2-diabetes')!;
  assert.equal(getDoctorRoleInArticle(diabetes, tanaka), 'both');
});

test('getDoctorQaThreads scopes user comments to each doctor and sorts pending/unanswered first', () => {
  const patel = MEDICAL_DOCTORS.find((d) => d.slug === 'dr-ananya-patel')!;
  const dubois = MEDICAL_DOCTORS.find((d) => d.slug === 'dr-claire-dubois')!;

  const sampleArticles = MEDICAL_ARTICLES.map((art) => {
    if (art.slug === 'understanding-hypertension') {
      return {
        ...art,
        editorialStatus: 'published' as const,
        comments: [
          ...art.comments,
          {
            id: 'c-unanswered',
            authorName: 'Maya R.',
            question: 'Should I measure blood pressure on my left or right arm?',
            createdAt: 'Dec 02, 2026',
            status: 'published' as const,
            replies: [],
          },
          {
            id: 'c-pending',
            authorName: 'Tariq H.',
            question: 'Does morning coffee raise systolic blood pressure briefly?',
            createdAt: 'Dec 03, 2026',
            status: 'pending' as const,
            replies: [],
          },
        ],
      };
    }
    if (art.slug === 'asthma-airways-visual-guide') {
      return {
        ...art,
        editorialStatus: 'published' as const,
        comments: [
          {
            id: 'c-asthma-1',
            authorName: 'Nadia S.',
            question: 'Why should I rinse my mouth after a steroid inhaler?',
            createdAt: 'Dec 02, 2026',
            status: 'pending' as const,
            replies: [],
          },
        ],
      };
    }
    return { ...art, editorialStatus: 'published' as const };
  });

  const patelThreads = getDoctorQaThreads(sampleArticles, patel);
  assert.equal(patelThreads.length, 3);
  assert.equal(patelThreads[0].comment.id, 'c-pending');
  assert.equal(patelThreads[1].comment.id, 'c-unanswered');

  const patelPublicOnly = getDoctorQaThreads(sampleArticles, patel, { includePending: false });
  assert.equal(patelPublicOnly.length, 2);

  const patelStats = computeDoctorQaStats(patelThreads);
  assert.deepEqual(patelStats, {
    totalQuestions: 3,
    pendingCount: 1,
    needsReplyCount: 2,
    answeredCount: 1,
  });

  const duboisThreads = getDoctorQaThreads(sampleArticles, dubois);
  assert.equal(duboisThreads.length, 1);
  assert.equal(duboisThreads[0].articleSlug, 'asthma-airways-visual-guide');
});

test('getDoctorForSession and canSessionModerateDoctorQa resolve doctor identity and access', () => {
  const tanakaSession = buildDoctorStaffSession({
    slug: 'dr-kenji-tanaka',
    name: 'Dr. Kenji Tanaka',
  });
  const matched = getDoctorForSession(MEDICAL_DOCTORS, tanakaSession);
  assert.equal(matched?.slug, 'dr-kenji-tanaka');

  assert.equal(
    canSessionModerateDoctorQa({
      doctorSlug: 'dr-kenji-tanaka',
      session: tanakaSession,
      doctors: MEDICAL_DOCTORS,
      hasPermission: () => false,
    }),
    true
  );

  assert.equal(
    canSessionModerateDoctorQa({
      doctorSlug: 'dr-ananya-patel',
      session: tanakaSession,
      doctors: MEDICAL_DOCTORS,
      hasPermission: () => false,
    }),
    false
  );

  assert.equal(
    canSessionModerateDoctorQa({
      doctorSlug: 'dr-ananya-patel',
      session: { name: 'Public Reader', roleId: 'normal-user' },
      doctors: MEDICAL_DOCTORS,
      hasPermission: () => false,
    }),
    false
  );

  assert.equal(
    canSessionModerateDoctorQa({
      doctorSlug: 'dr-elena-rostova',
      session: { name: 'Dr. Rajesh Kumar', roleId: 'superadmin' },
      doctors: MEDICAL_DOCTORS,
      hasPermission: () => true,
    }),
    true
  );
});
