import test from 'node:test';
import assert from 'node:assert/strict';
import { MEDICAL_ARTICLES, MEDICAL_TOPICS } from '../data/medicalData';
import {
  computeTopicsWithLiveCounts,
  createPendingComment,
  filterAndSortArticles,
  filterTopics,
  formatDisplayDate,
  formatIsoDate,
  getNextPinIndex,
  getPrevPinIndex,
  getPublishedCommentCount,
  getRelatedArticles,
  getVisiblePublicComments,
  groupTopicsAlphabetically,
  searchPortal,
  tokenizeInlineFormatting,
  validateCommentInput,
  validateFeedbackInput,
} from './portalLogic';

test('searchPortal returns grouped topics, sub-topics, and articles for matching query', () => {
  const result = searchPortal('hypertension', MEDICAL_TOPICS, MEDICAL_ARTICLES);
  assert.ok(result.topics.some((t) => t.slug === 'cardiology'));
  assert.ok(result.subTopics.some((s) => s.subTopic.slug === 'hypertension'));
  assert.ok(result.articles.some((a) => a.slug === 'understanding-hypertension'));
});

test('searchPortal returns empty groups for whitespace-only query', () => {
  const result = searchPortal('   ', MEDICAL_TOPICS, MEDICAL_ARTICLES);
  assert.equal(result.topics.length, 0);
  assert.equal(result.subTopics.length, 0);
  assert.equal(result.articles.length, 0);
});

test('filterTopics narrows down matching sub-topics and topics live', () => {
  const heartTopics = filterTopics(MEDICAL_TOPICS, 'arrhythmia');
  assert.equal(heartTopics.length, 1);
  assert.equal(heartTopics[0].slug, 'cardiology');
  assert.equal(heartTopics[0].subTopics.length, 1);
  assert.equal(heartTopics[0].subTopics[0].slug, 'arrhythmia');
});

test('groupTopicsAlphabetically creates sorted letter groups', () => {
  const groups = groupTopicsAlphabetically(MEDICAL_TOPICS);
  assert.ok(groups.length >= 5);
  assert.equal(groups[0].letter, 'A');
  assert.ok(groups.every((g, idx) => idx === 0 || groups[idx - 1].letter < g.letter));
});

test('filterAndSortArticles filters by topic, subTopic, interactiveOnly, and sorts properly', () => {
  const cardioOnly = filterAndSortArticles(MEDICAL_ARTICLES, {
    topic: 'cardiology',
    subTopic: null,
    interactiveOnly: false,
    query: '',
    sortBy: 'liked',
  });
  assert.equal(cardioOnly.length, 2);
  assert.ok(cardioOnly[0].likes >= cardioOnly[1].likes);

  const cardioInteractive = filterAndSortArticles(MEDICAL_ARTICLES, {
    topic: 'cardiology',
    subTopic: null,
    interactiveOnly: true,
    query: '',
    sortBy: 'recent',
  });
  assert.equal(cardioInteractive.length, 1);
  assert.equal(cardioInteractive[0].slug, 'understanding-hypertension');
});

test('pin stepping wraps cleanly in both directions', () => {
  assert.equal(getNextPinIndex(0, 4), 1);
  assert.equal(getNextPinIndex(3, 4), 0);
  assert.equal(getPrevPinIndex(0, 4), 3);
  assert.equal(getPrevPinIndex(2, 4), 1);
});

test('validateCommentInput rejects short/empty fields and accepts valid input', () => {
  const invalid = validateCommentInput('', 'hi');
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.question);

  const valid = validateCommentInput('Maya', 'How often should I test my morning blood pressure?');
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});

  const pending = createPendingComment('Maya', 'How often should I test my morning blood pressure?');
  assert.equal(pending.status, 'pending');
  assert.equal(pending.authorName, 'Maya');
});

test('validateFeedbackInput enforces name, valid email, and detailed message', () => {
  const bad = validateFeedbackInput('A', 'not-an-email', 'short');
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.message);

  const good = validateFeedbackInput('Maya Patel', 'maya@example.com', 'Please update reference year on Figure 1.');
  assert.equal(good.valid, true);
});

test('computeTopicsWithLiveCounts derives exact counts from published articles', () => {
  const computed = computeTopicsWithLiveCounts(MEDICAL_TOPICS, MEDICAL_ARTICLES);
  const cardio = computed.find((t) => t.slug === 'cardiology');
  assert.ok(cardio);
  assert.equal(cardio.totalGuides, 2);
  const htn = cardio.subTopics.find((s) => s.slug === 'hypertension');
  assert.equal(htn?.articleCount, 1);
});

test('getVisiblePublicComments and getPublishedCommentCount hide pending comments', () => {
  const mixed = [
    {
      id: 'p1',
      authorName: 'Pending User',
      question: 'Pending question',
      createdAt: 'Just now',
      status: 'pending' as const,
      replies: [],
    },
    {
      id: 'ok1',
      authorName: 'Approved User',
      question: 'Published question',
      createdAt: 'Dec 01, 2026',
      status: 'published' as const,
      replies: [],
    },
  ];
  assert.equal(getVisiblePublicComments(mixed).length, 1);
  assert.equal(getVisiblePublicComments(mixed)[0].id, 'ok1');
  assert.equal(getPublishedCommentCount(mixed), 1);
});

test('getRelatedArticles prioritizes same sub-topic and topic while excluding current guide', () => {
  const current = MEDICAL_ARTICLES[0];
  const related = getRelatedArticles(current, MEDICAL_ARTICLES, 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((r) => r.slug !== current.slug));
  assert.equal(related[0].topicSlug, current.topicSlug);
});

test('tokenizeInlineFormatting handles bold, italic, safe links, and neutralizes javascript: links', () => {
  const tokens = tokenizeInlineFormatting(
    'Measure **morning** pressure *slowly* via [AHA Guide](https://heart.org) or [Bad](javascript:alert(1)).'
  );
  assert.ok(tokens.some((t) => t.type === 'bold' && t.text === 'morning'));
  assert.ok(tokens.some((t) => t.type === 'italic' && t.text === 'slowly'));
  assert.ok(tokens.some((t) => t.type === 'link' && t.href === 'https://heart.org'));
  assert.ok(!tokens.some((t) => t.type === 'link' && t.href?.includes('javascript:')));
});

test('formatDisplayDate and formatIsoDate format deterministic dates properly', () => {
  const d = new Date('2026-12-02T12:00:00Z');
  assert.equal(formatIsoDate(d).slice(0, 4), '2026');
  assert.ok(formatDisplayDate(d).includes('2026'));
});
