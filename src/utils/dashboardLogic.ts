import type {
  Article,
  AuditLogEntry,
  FeedbackSubmission,
} from '../types/portal';
import type { Prescription, RxAuditEntry } from '../types/rx';
import { isFreshnessReviewDue } from './studioLogic';

export type QueueFilterCategory = 'all' | 'payments' | 'editorial' | 'community';

export type DashboardQueueItem =
  | {
      id: string;
      category: 'payments';
      priority: 1;
      badge: string;
      meta: string;
      title: string;
      subtitle: string;
      token: string;
      trxId?: string;
      feeBdt: number;
    }
  | {
      id: string;
      category: 'editorial';
      priority: 2 | 3 | 4;
      kind: 'changes_requested' | 'in_review' | 'freshness_due';
      badge: string;
      meta: string;
      title: string;
      subtitle: string;
      articleKey: string;
    }
  | {
      id: string;
      category: 'community';
      priority: 5 | 6;
      kind: 'pending_qa' | 'open_feedback';
      badge: string;
      meta: string;
      title: string;
      subtitle: string;
    };

export interface DashboardMetricsSummary {
  publishedCount: number;
  totalViews: number;
  totalLikes: number;
  pendingPaymentsCount: number;
  confirmedRxCount: number;
  confirmedRevenueBdt: number;
  inReviewCount: number;
  pendingQaCount: number;
  openFeedbackCount: number;
  freshnessDueCount: number;
  totalActionableCount: number;
}

export function computeDashboardMetrics(input: {
  articles: Article[];
  prescriptions: Prescription[];
  feedbackItems: FeedbackSubmission[];
}): DashboardMetricsSummary {
  let publishedCount = 0;
  let totalViews = 0;
  let totalLikes = 0;
  let inReviewCount = 0;
  let freshnessDueCount = 0;
  let pendingQaCount = 0;

  for (const art of input.articles) {
    const status = art.editorialStatus ?? 'published';
    if (status === 'published') {
      publishedCount += 1;
      totalViews += art.views ?? 0;
      totalLikes += art.likes;
      if (isFreshnessReviewDue(art.lastReviewedIso ?? art.updatedIso)) {
        freshnessDueCount += 1;
      }
    } else if (status === 'in_review') {
      inReviewCount += 1;
    }

    for (const c of art.comments) {
      if (c.status === 'pending') {
        pendingQaCount += 1;
      }
    }
  }

  let pendingPaymentsCount = 0;
  let confirmedRxCount = 0;
  let confirmedRevenueBdt = 0;

  for (const rx of input.prescriptions) {
    if (!rx.archived && rx.paymentStatus === 'pending_verification') {
      pendingPaymentsCount += 1;
    } else if (rx.paymentStatus === 'confirmed') {
      confirmedRxCount += 1;
      confirmedRevenueBdt += rx.feeBdt;
    }
  }

  let openFeedbackCount = 0;
  for (const fb of input.feedbackItems) {
    if (fb.status === 'open') {
      openFeedbackCount += 1;
    }
  }

  return {
    publishedCount,
    totalViews,
    totalLikes,
    pendingPaymentsCount,
    confirmedRxCount,
    confirmedRevenueBdt,
    inReviewCount,
    pendingQaCount,
    openFeedbackCount,
    freshnessDueCount,
    totalActionableCount:
      pendingPaymentsCount +
      inReviewCount +
      freshnessDueCount +
      pendingQaCount +
      openFeedbackCount,
  };
}

export function buildUnifiedQueueItems(input: {
  articles: Article[];
  prescriptions: Prescription[];
  feedbackItems: FeedbackSubmission[];
  filter: QueueFilterCategory;
}): DashboardQueueItem[] {
  const items: DashboardQueueItem[] = [];

  for (const rx of input.prescriptions) {
    if (!rx.archived && rx.paymentStatus === 'pending_verification') {
      items.push({
        id: `rx-${rx.token}`,
        category: 'payments',
        priority: 1,
        badge: 'bKash Payment Check',
        meta: `${rx.rxCode} · ৳${rx.feeBdt}`,
        title: `${rx.patientName} — TrxID ${rx.submittedTrxId ?? 'Pending'}`,
        subtitle: `Sender ${rx.submittedSenderPhone ?? 'Unknown'} · ${rx.medicines.length} medicines`,
        token: rx.token,
        trxId: rx.submittedTrxId,
        feeBdt: rx.feeBdt,
      });
    }
  }

  const pendingComments: { articleTitle: string }[] = [];
  for (const art of input.articles) {
    const status = art.editorialStatus ?? 'published';
    if (status === 'changes_requested') {
      items.push({
        id: `chg-${art.slug}`,
        category: 'editorial',
        priority: 2,
        kind: 'changes_requested',
        badge: 'Changes Requested',
        meta: art.topicName,
        title: art.title,
        subtitle: art.reviewerNote || `Assigned to ${art.authorName}`,
        articleKey: art.id ?? art.slug,
      });
    } else if (status === 'in_review') {
      items.push({
        id: `rev-${art.slug}`,
        category: 'editorial',
        priority: 3,
        kind: 'in_review',
        badge: 'In Medical Review',
        meta: art.topicName,
        title: art.title,
        subtitle: `Assigned Reviewer: ${art.reviewerName}`,
        articleKey: art.id ?? art.slug,
      });
    } else if (
      status === 'published' &&
      isFreshnessReviewDue(art.lastReviewedIso ?? art.updatedIso)
    ) {
      items.push({
        id: `fresh-${art.slug}`,
        category: 'editorial',
        priority: 4,
        kind: 'freshness_due',
        badge: '12-Month Review Due',
        meta: art.topicName,
        title: art.title,
        subtitle: `Last verified ${art.updatedAt} · ${art.reviewerName}`,
        articleKey: art.id ?? art.slug,
      });
    }

    for (const c of art.comments) {
      if (c.status === 'pending') {
        pendingComments.push({ articleTitle: art.title });
      }
    }
  }

  if (pendingComments.length > 0) {
    items.push({
      id: 'qa-pending-summary',
      category: 'community',
      priority: 5,
      kind: 'pending_qa',
      badge: `${pendingComments.length} Safe Q&A Pending`,
      meta: 'Reader Questions',
      title: `Latest on “${pendingComments[0].articleTitle}”`,
      subtitle: 'Screen & publish with Verified Doctor reply',
    });
  }

  const openFeedback = input.feedbackItems.filter((f) => f.status === 'open');
  if (openFeedback.length > 0) {
    items.push({
      id: 'fb-open-summary',
      category: 'community',
      priority: 6,
      kind: 'open_feedback',
      badge: `${openFeedback.length} Reader Correction${openFeedback.length === 1 ? '' : 's'}`,
      meta: 'Medical Trust Inbox',
      title: openFeedback[0].articleTitle || 'Clinical Feedback',
      subtitle: `Submitted by ${openFeedback[0].name}`,
    });
  }

  const sorted = items.sort((a, b) => a.priority - b.priority);
  if (input.filter === 'all') return sorted;
  return sorted.filter((item) => item.category === input.filter);
}

export interface UnifiedAuditLogRow {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  target: string;
  timestamp: string;
  source: 'Editorial' | 'bKash Rx';
}

export function mergeAndFilterAuditLogs(input: {
  editorialLogs: AuditLogEntry[];
  rxLogs: RxAuditEntry[];
  query: string;
  roleFilter: string;
}): UnifiedAuditLogRow[] {
  const combined: UnifiedAuditLogRow[] = [
    ...input.rxLogs.map((r) => ({
      id: r.id,
      actorName: r.actorName,
      actorRole: 'Clinical Rx',
      action: r.action,
      target: `${r.rxCode} · ${r.details}`,
      timestamp: new Date(r.timestampIso).toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
      source: 'bKash Rx' as const,
    })),
    ...input.editorialLogs.map((e) => ({
      ...e,
      source: 'Editorial' as const,
    })),
  ];

  const q = input.query.trim().toLowerCase();
  return combined.filter((row) => {
    if (input.roleFilter !== 'all' && row.actorRole !== input.roleFilter) {
      return false;
    }
    if (!q) return true;
    return (
      row.actorName.toLowerCase().includes(q) ||
      row.action.toLowerCase().includes(q) ||
      row.target.toLowerCase().includes(q)
    );
  });
}
