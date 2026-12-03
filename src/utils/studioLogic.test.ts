import test from 'node:test';
import assert from 'node:assert/strict';
import { MEDICAL_ARTICLES } from '../data/medicalData';
import { INITIAL_ROLES, INITIAL_MEDIA_ASSETS, INITIAL_AUDIT_LOGS } from '../data/studioSeedData';
import {
  buildArticleJsonLd,
  buildStudioRequestHeaders,
  canAccessArticleInStudio,
  canAccessStudioModule,
  canAccessStudioWorkspace,
  canEditArticleRecord,
  clampPinPercent,
  convertArticleToBlocks,
  createBlockByType,
  createRevisionSnapshot,
  evaluateSeoChecklist,
  filterAuditLogsForViewer,
  filterFeedbackForViewer,
  filterMediaAssetsForViewer,
  filterStudioArticlesForViewer,
  getDefaultStudioPath,
  getDefaultUserIdForRole,
  getRequiredModuleForPath,
  getStudioActorId,
  insertBlockAfter,
  isFreshnessReviewDue,
  isPrivilegedAdminRole,
  moveBlock,
  slugifyTitle,
} from './studioLogic';

test('slugifyTitle generates clean SEO URL slugs', () => {
  assert.equal(slugifyTitle('Early Signs of Migraine!'), 'early-signs-of-migraine');
  assert.equal(slugifyTitle('  Type 2 Diabetes & A1C  '), 'type-2-diabetes-a1c');
});

test('clampPinPercent keeps responsive coordinates safely within 5%..95%', () => {
  assert.equal(clampPinPercent(-10), 5);
  assert.equal(clampPinPercent(104), 95);
  assert.equal(clampPinPercent(34.26), 34.3);
});

test('block creation, insertion, and reordering maintain order accurately', () => {
  const b1 = createBlockByType('rich_text');
  const b2 = createBlockByType('red_flag');
  const afterInsert = insertBlockAfter([b1, b2], 0, 'faq');
  assert.equal(afterInsert.length, 3);
  assert.equal(afterInsert[1].type, 'faq');

  const moved = moveBlock(afterInsert, 1, 'up');
  assert.equal(moved[0].type, 'faq');
  assert.equal(moved[1].type, 'rich_text');
});

test('evaluateSeoChecklist scores H2, alt-text, topic, reviewer, title, and meta description', () => {
  const blocks = [
    createBlockByType('rich_text'),
    createBlockByType('pinned_diagram'),
  ];
  const perfect = evaluateSeoChecklist({
    title: 'How High Blood Pressure Affects Heart Health',
    metaDescription:
      'Learn how elevated blood pressure affects your heart and arteries with interactive doctor-reviewed diagrams and practical steps.',
    slug: 'high-blood-pressure-heart',
    topicSlug: 'cardiology',
    reviewerSlug: 'dr-ananya-patel',
    blocks,
  });
  assert.equal(perfect.score, 100);
  assert.ok(perfect.checks.every((c) => c.passed));

  const weak = evaluateSeoChecklist({
    title: 'Short',
    metaDescription: 'Too short',
    slug: 'a',
    topicSlug: '',
    reviewerSlug: '',
    blocks: [
      createBlockByType('red_flag'),
      { ...(createBlockByType('image_split') as Extract<ReturnType<typeof createBlockByType>, { type: 'image_split' }>), altText: '' },
    ],
  });
  assert.equal(weak.score, 0);
});

test('buildArticleJsonLd includes MedicalWebPage, BreadcrumbList, Physician, and FAQPage', () => {
  const blocks = [createBlockByType('rich_text'), createBlockByType('faq')];
  const schemas = buildArticleJsonLd(
    {
      title: 'Migraine Guide',
      slug: 'migraine-guide',
      summary: 'Plain-language migraine guide.',
      topicName: 'Neurology',
      subTopicName: 'Migraine',
      reviewerName: 'Dr. Samir Haddad',
      reviewerCredentials: 'MD, PhD',
      updatedIso: '2026-10-21',
    },
    blocks
  );
  const types = schemas.map((s) => s['@type']);
  assert.ok(types.includes('MedicalWebPage'));
  assert.ok(types.includes('BreadcrumbList'));
  assert.ok(types.includes('FAQPage'));
});

test('convertArticleToBlocks converts seeded medical articles cleanly', () => {
  const converted = convertArticleToBlocks(MEDICAL_ARTICLES[0]);
  assert.ok(converted.some((b) => b.type === 'key_takeaways'));
  assert.ok(converted.some((b) => b.type === 'pinned_diagram'));
  assert.ok(converted.some((b) => b.type === 'step_procedure'));
  assert.ok(converted.some((b) => b.type === 'red_flag'));
});

test('isFreshnessReviewDue flags articles older than 365 days', () => {
  assert.equal(isFreshnessReviewDue('2025-11-01', '2026-12-02'), true);
  assert.equal(isFreshnessReviewDue('2026-11-18', '2026-12-02'), false);
});

test('RBAC guards restrict Readers and enforce edit_own vs edit_any rules with ownerId', () => {
  assert.equal(canAccessStudioWorkspace(() => false), false);
  assert.equal(canAccessStudioWorkspace((p) => p === 'create_article'), true);

  assert.equal(
    canEditArticleRecord('Hannah Brooks, MS', 'Hannah Brooks, MS', (p) => p === 'edit_own_article', 'usr-author', 'usr-author'),
    true
  );
  assert.equal(
    canEditArticleRecord('Hannah Brooks, MS', 'Hannah Brooks, MS', (p) => p === 'edit_own_article', 'usr-special-author', 'usr-author'),
    false
  );
  assert.equal(
    canEditArticleRecord('Other Writer', 'Dr. Ananya Patel', (p) => p === 'edit_any_article', 'usr-author', 'usr-admin'),
    true
  );
});

test('createRevisionSnapshot records block count, pin count, and status metadata', () => {
  const snap = createRevisionSnapshot(
    { ...MEDICAL_ARTICLES[0], contentBlocks: convertArticleToBlocks(MEDICAL_ARTICLES[0]) },
    'Dr. Ananya Patel',
    'Verified clinical pins',
    new Date('2026-12-02T14:30:00Z')
  );
  assert.equal(snap.actorName, 'Dr. Ananya Patel');
  assert.equal(snap.summaryNote, 'Verified clinical pins');
  assert.ok(snap.blockCount >= 4);
  assert.ok(snap.pinCount >= 1);
});

test('5-role hierarchy assigns exact permissions for Superadmin, Admin, Senior Medical Author, Author, and Reader', () => {
  assert.equal(INITIAL_ROLES.length, 5);
  assert.deepEqual(
    INITIAL_ROLES.map((r) => r.id),
    ['superadmin', 'admin', 'special-author', 'author', 'normal-user']
  );

  const getPermChecker = (roleId: string) => {
    const role = INITIAL_ROLES.find((r) => r.id === roleId);
    return (perm: string) => Boolean(role?.permissions.includes(perm as never));
  };

  // 5th Role: Reader (zero Studio access)
  const readerCan = getPermChecker('normal-user');
  assert.equal(canAccessStudioWorkspace(readerCan), false);
  assert.equal(canAccessStudioModule('dashboard', readerCan), false);
  assert.equal(canAccessStudioModule('users', readerCan), false);

  // 4th Role: Author (needs review, own workspace only, no direct publish, no users/roles/moderation)
  const authorCan = getPermChecker('author');
  assert.equal(authorCan('submit_for_review'), true);
  assert.equal(authorCan('publish_article'), false);
  assert.equal(authorCan('review_approve_article'), false);
  assert.equal(authorCan('manage_users'), false);
  assert.equal(canAccessStudioModule('dashboard', authorCan), true);
  assert.equal(canAccessStudioModule('articles', authorCan), true);
  assert.equal(canAccessStudioModule('media', authorCan), true);
  assert.equal(canAccessStudioModule('prescriptions', authorCan), true);
  assert.equal(canAccessStudioModule('patients', authorCan), true);
  assert.equal(canAccessStudioModule('moderation', authorCan), false);
  assert.equal(canAccessStudioModule('users', authorCan), false);
  assert.equal(canAccessStudioModule('roles', authorCan), false);

  // 3rd Role: Senior Medical Author (can publish directly without review, cannot approve others or manage users)
  const specialCan = getPermChecker('special-author');
  assert.equal(specialCan('publish_article'), true);
  assert.equal(specialCan('submit_for_review'), false);
  assert.equal(specialCan('review_approve_article'), false);
  assert.equal(specialCan('edit_any_article'), false);
  assert.equal(specialCan('manage_users'), false);
  assert.equal(canAccessStudioModule('articles', specialCan), true);
  assert.equal(canAccessStudioModule('prescriptions', specialCan), true);
  assert.equal(canAccessStudioModule('patients', specialCan), true);
  assert.equal(canAccessStudioModule('users', specialCan), false);
  assert.equal(canAccessStudioModule('roles', specialCan), false);

  // 2nd Role: Admin (manages users & reviews/accepts articles, no technical RBAC manage_roles)
  const adminCan = getPermChecker('admin');
  assert.equal(adminCan('manage_users'), true);
  assert.equal(adminCan('review_approve_article'), true);
  assert.equal(adminCan('publish_article'), true);
  assert.equal(adminCan('manage_roles'), false);
  assert.equal(canAccessStudioModule('users', adminCan), true);
  assert.equal(canAccessStudioModule('moderation', adminCan), true);
  assert.equal(canAccessStudioModule('prescriptions', adminCan), true);
  assert.equal(canAccessStudioModule('patients', adminCan), true);
  assert.equal(canAccessStudioModule('roles', adminCan), false);

  // 1st Role: Superadmin (full technical & clinical permissions)
  const superCan = getPermChecker('superadmin');
  assert.equal(canAccessStudioModule('roles', superCan), true);
  assert.equal(canAccessStudioModule('users', superCan), true);
  assert.equal(superCan('manage_roles'), true);
  assert.equal(superCan('manage_users'), true);

  assert.equal(getRequiredModuleForPath('/studio/users'), 'users');
  assert.equal(getRequiredModuleForPath('/studio/roles'), 'roles');
  assert.equal(getRequiredModuleForPath('/studio/prescriptions/new'), 'prescriptions');
  assert.equal(getRequiredModuleForPath('/studio/patients'), 'patients');
  assert.equal(getDefaultStudioPath((p) => p === 'manage_media'), '/studio/media');
  assert.equal(getDefaultStudioPath(() => false), '/');
});

test('Per-user Studio ownership isolation hides other users records except for Admin and Superadmin', () => {
  assert.equal(isPrivilegedAdminRole('superadmin'), true);
  assert.equal(isPrivilegedAdminRole('admin'), true);
  assert.equal(isPrivilegedAdminRole('special-author'), false);
  assert.equal(isPrivilegedAdminRole('author'), false);
  assert.equal(isPrivilegedAdminRole('normal-user'), false);

  assert.equal(getDefaultUserIdForRole('special-author'), 'usr-special-author');
  assert.equal(
    getStudioActorId({ roleId: 'author', name: 'Hannah Brooks, MS' }, { id: 'usr-custom-99' }),
    'usr-custom-99'
  );

  const sampleArticles = [
    { ...MEDICAL_ARTICLES[0], id: 'art-1', slug: 'slug-1', ownerId: 'usr-author', authorName: 'Hannah Brooks, MS' },
    { ...MEDICAL_ARTICLES[0], id: 'art-2', slug: 'slug-2', ownerId: 'usr-special-author', authorName: 'Dr. Claire Dubois' },
  ];

  const authorVisible = filterStudioArticlesForViewer(sampleArticles, {
    viewerId: 'usr-author',
    viewerName: 'Hannah Brooks, MS',
    roleId: 'author',
  });
  assert.deepEqual(authorVisible.map((a) => a.id), ['art-1']);

  const specialVisible = filterStudioArticlesForViewer(sampleArticles, {
    viewerId: 'usr-special-author',
    viewerName: 'Dr. Claire Dubois',
    roleId: 'special-author',
  });
  assert.deepEqual(specialVisible.map((a) => a.id), ['art-2']);

  assert.equal(
    canAccessArticleInStudio(sampleArticles[1], {
      viewerId: 'usr-author',
      viewerName: 'Hannah Brooks, MS',
      roleId: 'author',
    }),
    false
  );
  assert.equal(
    filterStudioArticlesForViewer(sampleArticles, {
      viewerId: 'usr-admin',
      viewerName: 'Dr. Ananya Patel',
      roleId: 'admin',
    }).length,
    2
  );

  const authorMedia = filterMediaAssetsForViewer(INITIAL_MEDIA_ASSETS, {
    viewerId: 'usr-author',
    viewerName: 'Hannah Brooks, MS',
    roleId: 'author',
  });
  assert.ok(authorMedia.every((m) => m.ownerId === 'usr-author'));
  assert.equal(
    filterMediaAssetsForViewer(INITIAL_MEDIA_ASSETS, {
      viewerId: 'usr-admin',
      viewerName: 'Dr. Ananya Patel',
      roleId: 'admin',
    }).length,
    INITIAL_MEDIA_ASSETS.length
  );

  const authorLogs = filterAuditLogsForViewer(INITIAL_AUDIT_LOGS, {
    viewerId: 'usr-author',
    viewerName: 'Hannah Brooks, MS',
    roleId: 'author',
  });
  assert.ok(authorLogs.every((l) => l.actorId === 'usr-author'));

  const feedback = [
    {
      id: 'fb-1',
      name: 'Reader One',
      email: 'reader1@example.com',
      message: 'Helpful',
      articleSlug: 'slug-1',
      createdAt: '2026-12-01',
      status: 'open' as const,
    },
    {
      id: 'fb-2',
      name: 'Reader Two',
      email: 'reader2@example.com',
      message: 'Good',
      articleSlug: 'slug-2',
      createdAt: '2026-12-01',
      status: 'open' as const,
    },
  ];
  const authorFeedback = filterFeedbackForViewer(feedback, new Set(['slug-1']), 'author');
  assert.deepEqual(authorFeedback.map((f) => f.id), ['fb-1']);
  assert.equal(filterFeedbackForViewer(feedback, new Set(['slug-1']), 'admin').length, 2);

  const headers = buildStudioRequestHeaders({
    authToken: 'tok-123',
    authUser: { id: 'usr-author', fullName: 'Hannah Brooks, MS' },
    session: { roleId: 'author', name: 'Hannah Brooks, MS' },
    activeRolePermissions: ['create_article'],
    json: true,
  });
  assert.equal(headers['x-studio-user-id'], 'usr-author');
  assert.equal(headers['x-studio-role'], 'author');
  assert.equal(headers.Authorization, 'Bearer tok-123');
});

