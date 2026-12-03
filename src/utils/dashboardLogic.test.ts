import test from 'node:test';
import assert from 'node:assert/strict';
import type { Article, AuditLogEntry, FeedbackSubmission } from '../types/portal';
import type { Prescription, RxAuditEntry } from '../types/rx';
import { DEFAULT_DOCTOR_RX_PROFILE } from './rxLogic';
import {
  buildUnifiedQueueItems,
  computeDashboardMetrics,
  mergeAndFilterAuditLogs,
} from './dashboardLogic';

const sampleArticles: Article[] = [
  {
    slug: 'bp-guide',
    title: 'Blood Pressure Guide',
    summary: 'Summary',
    topicSlug: 'cardiology',
    topicName: 'Cardiology',
    subTopicSlug: 'hypertension',
    subTopicName: 'Hypertension',
    authorName: 'Hannah Brooks, MS',
    reviewerSlug: 'dr-ananya-patel',
    reviewerName: 'Dr. Ananya Patel',
    reviewerCredentials: 'MD',
    updatedAt: 'Nov 18, 2026',
    updatedIso: '2026-11-18',
    lastReviewedIso: '2026-11-18',
    editorialStatus: 'published',
    readMinutes: 5,
    views: 1200,
    hasInteractiveDiagram: true,
    diagramCaption: 'Heart',
    pins: [],
    featured: true,
    likes: 42,
    commentCount: 0,
    keyTakeaways: [],
    sections: { summary: '', symptoms: [], treatment: '', whenToSeeDoctor: '' },
    steps: [],
    redFlags: [],
    references: [],
    comments: [
      {
        id: 'c1',
        authorName: 'Reader',
        question: 'Question?',
        createdAt: 'Dec 01, 2026',
        status: 'pending',
        replies: [],
      },
    ],
  },
  {
    slug: 'sleep-apnea',
    title: 'Sleep Apnea Guide',
    summary: 'Summary',
    topicSlug: 'pulmonology',
    topicName: 'Pulmonology',
    subTopicSlug: 'sleep-apnea',
    subTopicName: 'Sleep Apnea',
    authorName: 'Hannah Brooks, MS',
    reviewerSlug: 'dr-claire-dubois',
    reviewerName: 'Dr. Claire Dubois',
    reviewerCredentials: 'MD',
    updatedAt: 'Dec 01, 2026',
    updatedIso: '2026-12-01',
    editorialStatus: 'in_review',
    readMinutes: 4,
    views: 0,
    hasInteractiveDiagram: false,
    diagramCaption: '',
    pins: [],
    featured: false,
    likes: 0,
    commentCount: 0,
    keyTakeaways: [],
    sections: { summary: '', symptoms: [], treatment: '', whenToSeeDoctor: '' },
    steps: [],
    redFlags: [],
    references: [],
    comments: [],
  },
];

const samplePrescriptions: Prescription[] = [
  {
    token: 't-pending',
    rxCode: 'KM-RX-101',
    patientName: 'Tariqul Islam',
    patientAge: '34 yrs',
    patientGender: 'Male',
    diagnosis: 'Viral Fever',
    medicines: [],
    advice: '',
    followUpDate: '',
    feeBdt: 500,
    bkashNumber: '01711223344',
    bkashAccountType: 'Personal',
    doctor: DEFAULT_DOCTOR_RX_PROFILE,
    paymentStatus: 'pending_verification',
    submittedSenderPhone: '01715889900',
    submittedTrxId: 'B9K4X2M8P1',
    createdAtIso: '2026-12-02T10:00:00Z',
    expiresAtIso: '2026-12-09T10:00:00Z',
    archived: false,
  },
  {
    token: 't-confirmed',
    rxCode: 'KM-RX-100',
    patientName: 'Kamrul Hasan',
    patientAge: '52 yrs',
    patientGender: 'Male',
    diagnosis: 'HTN',
    medicines: [],
    advice: '',
    followUpDate: '',
    feeBdt: 700,
    bkashNumber: '01711223344',
    bkashAccountType: 'Personal',
    doctor: DEFAULT_DOCTOR_RX_PROFILE,
    paymentStatus: 'confirmed',
    createdAtIso: '2026-12-01T10:00:00Z',
    expiresAtIso: '2026-12-08T10:00:00Z',
    archived: false,
  },
];

const sampleFeedback: FeedbackSubmission[] = [
  {
    id: 'fb-1',
    name: 'Dr. Nina',
    email: 'nina@example.com',
    message: 'Typo note',
    articleTitle: 'Blood Pressure Guide',
    createdAt: 'Dec 01, 2026',
    status: 'open',
  },
];

test('computeDashboardMetrics aggregates editorial views, bKash pending count, and confirmed revenue in one pass', () => {
  const summary = computeDashboardMetrics({
    articles: sampleArticles,
    prescriptions: samplePrescriptions,
    feedbackItems: sampleFeedback,
  });

  assert.equal(summary.publishedCount, 1);
  assert.equal(summary.totalViews, 1200);
  assert.equal(summary.totalLikes, 42);
  assert.equal(summary.pendingPaymentsCount, 1);
  assert.equal(summary.confirmedRxCount, 1);
  assert.equal(summary.confirmedRevenueBdt, 700);
  assert.equal(summary.inReviewCount, 1);
  assert.equal(summary.pendingQaCount, 1);
  assert.equal(summary.openFeedbackCount, 1);
  assert.equal(summary.totalActionableCount, 4);
});

test('buildUnifiedQueueItems prioritizes pending bKash payments first and filters cleanly', () => {
  const all = buildUnifiedQueueItems({
    articles: sampleArticles,
    prescriptions: samplePrescriptions,
    feedbackItems: sampleFeedback,
    filter: 'all',
  });
  assert.equal(all.length, 4);
  assert.equal(all[0].category, 'payments');

  const paymentsOnly = buildUnifiedQueueItems({
    articles: sampleArticles,
    prescriptions: samplePrescriptions,
    feedbackItems: sampleFeedback,
    filter: 'payments',
  });
  assert.equal(paymentsOnly.length, 1);
  assert.equal(paymentsOnly[0].category, 'payments');
});

test('mergeAndFilterAuditLogs merges bKash and editorial logs and filters by query/role', () => {
  const editorialLogs: AuditLogEntry[] = [
    {
      id: 'ed-1',
      actorName: 'Dr. Ananya Patel',
      actorRole: 'Admin',
      action: 'Approved guide',
      target: 'Blood Pressure Guide',
      timestamp: 'Dec 02, 2026',
    },
  ];
  const rxLogs: RxAuditEntry[] = [
    {
      id: 'rx-1',
      token: 't-confirmed',
      rxCode: 'KM-RX-100',
      actorName: 'Dr. Ananya Patel',
      action: 'Confirmed bKash payment',
      details: 'TrxID C4M9P7K2Q8',
      timestampIso: '2026-12-02T10:00:00Z',
    },
  ];

  const merged = mergeAndFilterAuditLogs({
    editorialLogs,
    rxLogs,
    query: 'C4M9P7K2Q8',
    roleFilter: 'all',
  });
  assert.equal(merged.length, 1);
  assert.equal(merged[0].source, 'bKash Rx');
});
