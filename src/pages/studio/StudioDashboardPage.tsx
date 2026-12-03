import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Eye,
  Flag,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
} from 'lucide-react';
import { useAuthNotifications } from '../../context/AuthNotificationsContext';
import { usePortal } from '../../context/PortalContext';
import type { Prescription, RxAuditEntry } from '../../types/rx';
import {
  buildUnifiedQueueItems,
  computeDashboardMetrics,
  mergeAndFilterAuditLogs,
  type QueueFilterCategory,
} from '../../utils/dashboardLogic';
import {
  buildStudioRequestHeaders,
  canAccessStudioModule,
  filterAuditLogsForViewer,
  filterFeedbackForViewer,
  filterStudioArticlesForViewer,
  getStudioActorId,
  isPrivilegedAdminRole,
} from '../../utils/studioLogic';
import { StudioShell } from '../../components/StudioShell';

export function StudioDashboardPage() {
  const {
    articles,
    publishedArticles,
    topics,
    auditLogs,
    feedbackItems,
    session,
    navigate,
    hasPermission,
    activeRolePermissions,
  } = usePortal();
  const { authUser, authToken } = useAuthNotifications();

  const viewerId = getStudioActorId(session, authUser);
  const viewerName = authUser?.fullName || session.name;
  const viewerScope = useMemo(
    () => ({ viewerId, viewerName, roleId: session.roleId }),
    [viewerId, viewerName, session.roleId]
  );
  const isAdminScope = isPrivilegedAdminRole(session.roleId);

  const scopedArticles = useMemo(
    () => filterStudioArticlesForViewer(articles, viewerScope),
    [articles, viewerScope]
  );
  const scopedPublishedArticles = useMemo(
    () => filterStudioArticlesForViewer(publishedArticles, viewerScope),
    [publishedArticles, viewerScope]
  );
  const scopedAuditLogs = useMemo(
    () => filterAuditLogsForViewer(auditLogs, viewerScope),
    [auditLogs, viewerScope]
  );
  const scopedFeedbackItems = useMemo(() => {
    const ownedSlugs = new Set(scopedArticles.map((a) => a.slug));
    return filterFeedbackForViewer(feedbackItems, ownedSlugs, session.roleId);
  }, [feedbackItems, scopedArticles, session.roleId]);

  const canAccessRx = canAccessStudioModule('prescriptions', hasPermission);
  const canAccessArticles = canAccessStudioModule('articles', hasPermission);
  const canModerateQa = hasPermission('moderate_comments');
  const canManageTopics = hasPermission('manage_topics');
  const canViewAuditLogs = hasPermission('view_audit_logs');

  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [rxAuditLogs, setRxAuditLogs] = useState<RxAuditEntry[]>([]);
  const [rxLoading, setRxLoading] = useState(canAccessRx);
  const [confirmingToken, setConfirmingToken] = useState<string | null>(null);

  const [queueFilter, setQueueFilter] = useState<QueueFilterCategory>('all');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [logQuery, setLogQuery] = useState('');
  const [logRoleFilter, setLogRoleFilter] = useState('all');

  const fetchRxSnapshot = useCallback(async () => {
    if (!canAccessRx) {
      setPrescriptions([]);
      setRxAuditLogs([]);
      setRxLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/studio/rx', {
        headers: buildStudioRequestHeaders({
          authToken,
          authUser,
          session,
          activeRolePermissions,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setPrescriptions(data.prescriptions ?? []);
      setRxAuditLogs(data.auditLogs ?? []);
    } finally {
      setRxLoading(false);
    }
  }, [canAccessRx, authToken, authUser, session, activeRolePermissions]);

  useEffect(() => {
    fetchRxSnapshot();
    if (!canAccessRx) return;
    const timer = window.setInterval(fetchRxSnapshot, 8000);
    return () => window.clearInterval(timer);
  }, [fetchRxSnapshot, canAccessRx]);

  const metrics = useMemo(
    () =>
      computeDashboardMetrics({
        articles: scopedArticles,
        prescriptions,
        feedbackItems: scopedFeedbackItems,
      }),
    [scopedArticles, prescriptions, scopedFeedbackItems]
  );

  const queueItems = useMemo(
    () =>
      buildUnifiedQueueItems({
        articles: canAccessArticles ? scopedArticles : [],
        prescriptions: canAccessRx ? prescriptions : [],
        feedbackItems: canModerateQa ? scopedFeedbackItems : [],
        filter: queueFilter,
      }).filter((item) => {
        if (item.category === 'payments') return canAccessRx;
        if (item.category === 'editorial') return canAccessArticles;
        if (item.category === 'community') return canModerateQa;
        return true;
      }),
    [
      scopedArticles,
      prescriptions,
      scopedFeedbackItems,
      queueFilter,
      canAccessRx,
      canAccessArticles,
      canModerateQa,
    ]
  );

  const topGuides = useMemo(
    () =>
      [...scopedPublishedArticles]
        .sort((a, b) => (b.views ?? 0) + b.likes * 10 - ((a.views ?? 0) + a.likes * 10))
        .slice(0, 4),
    [scopedPublishedArticles]
  );

  const unifiedLogs = useMemo(
    () =>
      mergeAndFilterAuditLogs({
        editorialLogs: scopedAuditLogs,
        rxLogs: rxAuditLogs,
        query: logQuery,
        roleFilter: logRoleFilter,
      }),
    [scopedAuditLogs, rxAuditLogs, logQuery, logRoleFilter]
  );

  const uniqueLogRoles = useMemo(() => {
    const rolesSet = new Set<string>();
    for (const l of scopedAuditLogs) rolesSet.add(l.actorRole);
    if (rxAuditLogs.length > 0) rolesSet.add('Clinical Rx');
    return Array.from(rolesSet);
  }, [scopedAuditLogs, rxAuditLogs.length]);

  const handleQuickConfirmPayment = async (token: string) => {
    setConfirmingToken(token);
    try {
      const res = await fetch(`/api/studio/rx/${encodeURIComponent(token)}/verify`, {
        method: 'POST',
        headers: buildStudioRequestHeaders({
          authToken,
          authUser,
          session,
          activeRolePermissions,
          json: true,
        }),
      });
      if (res.ok) {
        await fetchRxSnapshot();
      }
    } finally {
      setConfirmingToken(null);
    }
  };

  const handleExportLogsCsv = () => {
    const header = ['Source', 'Staff Member', 'Role', 'Action', 'Target', 'Timestamp'];
    const rows = unifiedLogs.map((l) =>
      [l.source, l.actorName, l.actorRole, l.action, l.target, l.timestamp]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kumars-med-unified-audit-log.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const maxTopicGuides = Math.max(1, ...topics.map((t) => t.totalGuides));

  return (
    <StudioShell
      title={`Welcome, ${viewerName}`}
      subtitle={`${session.roleName} · ${
        isAdminScope
          ? 'Admin View: Managing All Users’ Clinical & Editorial Data'
          : 'Personal Workspace: Showing Only Your Own Content & Records'
      }`}
      actions={
        <div className="flex items-center gap-2">
          {canAccessRx && (
            <button
              type="button"
              onClick={() => navigate('/studio/prescriptions')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#064E3B] bg-white border border-[#064E3B]/30 hover:border-[#064E3B] rounded-lg transition-colors whitespace-nowrap"
            >
              <Stethoscope className="w-4 h-4" aria-hidden="true" />
              <span>Digital Rx & bKash</span>
            </button>
          )}
          {hasPermission('create_article') && (
            <button
              type="button"
              onClick={() => navigate('/studio/articles/new')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Visual Guide</span>
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-6 min-w-0">
        {/* Top KPI Clinical & Editorial Strip */}
        <section
          className={`grid grid-cols-2 ${canAccessRx ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-3 sm:gap-4`}
        >
          {canAccessRx && (
            <button
              type="button"
              onClick={() => navigate('/studio/prescriptions')}
              className="text-left bg-white border border-stone-200 hover:border-[#064E3B] rounded-xl p-4 sm:p-5 transition-colors"
            >
              <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
                <span>bKash Rx Revenue</span>
                <Banknote className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
              </div>
              <div className="mt-2 text-xl sm:text-2xl font-editorial font-medium text-stone-900 tabular-nums">
                {rxLoading ? '—' : `৳${metrics.confirmedRevenueBdt.toLocaleString()}`}
              </div>
              <div className="mt-1 text-[11px] sm:text-xs text-stone-500 tabular-nums">
                {metrics.confirmedRxCount} unlocked · {metrics.pendingPaymentsCount} pending
              </div>
            </button>
          )}

          {canAccessArticles ? (
            <button
              type="button"
              onClick={() => navigate('/studio/articles')}
              className="text-left bg-white border border-stone-200 hover:border-[#064E3B] rounded-xl p-4 sm:p-5 transition-colors"
            >
              <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
                <span>Published Guides</span>
                <BookOpen className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
              </div>
              <div className="mt-2 text-xl sm:text-2xl font-editorial font-medium text-stone-900 tabular-nums">
                {metrics.publishedCount}
              </div>
              <div className="mt-1 text-[11px] sm:text-xs text-stone-500 tabular-nums">
                {topics.length} specialties
              </div>
            </button>
          ) : (
            <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
                <span>Published Guides</span>
                <BookOpen className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
              </div>
              <div className="mt-2 text-xl sm:text-2xl font-editorial font-medium text-stone-900 tabular-nums">
                {metrics.publishedCount}
              </div>
              <div className="mt-1 text-[11px] sm:text-xs text-stone-500 tabular-nums">
                {topics.length} specialties
              </div>
            </div>
          )}

          <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
              <span>Reader Reach</span>
              <Eye className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-editorial font-medium text-stone-900 tabular-nums">
              {metrics.totalViews.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] sm:text-xs text-stone-500 tabular-nums">
              {metrics.totalLikes.toLocaleString()} helpful
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
              <span>Action Queue</span>
              <Clock className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-editorial font-medium text-stone-900 tabular-nums">
              {(canAccessRx ? metrics.pendingPaymentsCount : 0) +
                (canAccessArticles ? metrics.inReviewCount + metrics.freshnessDueCount : 0) +
                (canModerateQa ? metrics.pendingQaCount + metrics.openFeedbackCount : 0)}
            </div>
            <div className="mt-1 text-[11px] sm:text-xs text-stone-500 tabular-nums">
              {[
                canAccessRx ? `${metrics.pendingPaymentsCount} bKash` : null,
                canAccessArticles ? `${metrics.inReviewCount} review` : null,
                canModerateQa ? `${metrics.pendingQaCount} Q&A` : null,
              ]
                .filter(Boolean)
                .join(' · ') || 'Scoped to role'}
            </div>
          </div>
        </section>

        {/* Prioritized Action Queue (Primary Focus) */}
        <section className="min-w-0 bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-editorial font-medium text-stone-900">
                  Prioritized Action Queue
                </h2>
                <p className="text-xs text-stone-500">
                  bKash unlocks, medical peer reviews, and reader Q&A ordered by urgency
                </p>
              </div>

              <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-[#ECFDF5] rounded-lg w-full sm:w-auto">
                {(
                  [
                    { key: 'all', label: 'All', visible: true },
                    {
                      key: 'payments',
                      label: `bKash (${metrics.pendingPaymentsCount})`,
                      visible: canAccessRx,
                    },
                    {
                      key: 'editorial',
                      label: `Editorial (${metrics.inReviewCount + metrics.freshnessDueCount})`,
                      visible: canAccessArticles,
                    },
                    {
                      key: 'community',
                      label: `Q&A (${metrics.pendingQaCount + metrics.openFeedbackCount})`,
                      visible: canModerateQa,
                    },
                  ] as const
                )
                  .filter((t) => t.visible)
                  .map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setQueueFilter(tab.key)}
                      className={`px-2.5 py-2 sm:py-1 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        queueFilter === tab.key
                          ? 'bg-white text-stone-900 shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
              </div>
            </div>

            {queueItems.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-stone-200 rounded-xl bg-[#F4FBF8] space-y-2">
                <CheckCircle2 className="w-6 h-6 text-[#064E3B] mx-auto" aria-hidden="true" />
                <div className="text-sm font-medium text-stone-900">Queue is clear</div>
                <p className="text-xs text-stone-500">
                  No pending items in this filter. Create a digital prescription or draft a guide.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-200 border border-stone-200 rounded-xl overflow-hidden">
                {queueItems.map((item) => {
                  if (item.category === 'payments') {
                    return (
                      <div
                        key={item.id}
                        className="p-4 bg-[#FFFBEB]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-semibold text-[#92400E]">{item.badge}</span>
                            <span aria-hidden="true" className="text-stone-300">
                              ·
                            </span>
                            <span className="font-mono text-stone-600 tabular-nums">
                              {item.meta}
                            </span>
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-stone-900 truncate">
                            {item.title}
                          </div>
                          <div className="text-xs text-stone-600 font-mono truncate">
                            {item.subtitle}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={confirmingToken === item.token}
                            onClick={() => handleQuickConfirmPayment(item.token)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-lg whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {confirmingToken === item.token ? 'Unlocking...' : 'Confirm & Unlock'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('/studio/prescriptions')}
                            className="px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:border-stone-400 whitespace-nowrap"
                          >
                            Inspect
                          </button>
                        </div>
                      </div>
                    );
                  }

                  if (item.category === 'editorial') {
                    const isUrgent = item.kind === 'changes_requested';
                    return (
                      <div
                        key={item.id}
                        className="p-4 bg-white hover:bg-[#F4FBF8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs">
                            <span
                              className={`font-semibold inline-flex items-center gap-1 ${
                                isUrgent ? 'text-[#991B1B]' : 'text-[#064E3B]'
                              }`}
                            >
                              {item.kind === 'freshness_due' && (
                                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>{item.badge}</span>
                            </span>
                            <span aria-hidden="true" className="text-stone-300">
                              ·
                            </span>
                            <span className="text-stone-500">{item.meta}</span>
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-stone-900 truncate">
                            {item.title}
                          </div>
                          <div className="text-xs text-stone-500 truncate">{item.subtitle}</div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            item.kind === 'freshness_due'
                              ? navigate('/studio/articles')
                              : navigate(
                                  `/studio/articles/edit/${encodeURIComponent(item.articleKey)}`
                                )
                          }
                          className="px-3 py-1.5 text-xs font-medium text-stone-800 bg-[#F4FBF8] border border-stone-300 hover:border-[#064E3B] rounded-lg shrink-0 whitespace-nowrap"
                        >
                          {item.kind === 'freshness_due' ? 'Review Freshness' : 'Open Editor'}
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={item.id}
                      className="p-4 bg-white hover:bg-[#F4FBF8] flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        {item.kind === 'pending_qa' ? (
                          <MessageSquare
                            className="w-4 h-4 text-[#064E3B] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <Flag
                            className="w-4 h-4 text-[#9A3412] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-semibold text-stone-800">{item.badge}</span>
                            <span aria-hidden="true" className="text-stone-300">
                              ·
                            </span>
                            <span className="text-stone-500">{item.meta}</span>
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-stone-900 truncate">
                            {item.title}
                          </div>
                          <div className="text-xs text-stone-500 truncate">{item.subtitle}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/studio/moderation')}
                        className="px-3 py-1.5 text-xs font-medium text-[#064E3B] bg-white border border-stone-300 hover:border-[#064E3B] rounded-lg shrink-0 whitespace-nowrap"
                      >
                        {item.kind === 'pending_qa' ? 'Moderate Q&A' : 'Open Inbox'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
        </section>

        {/* Collapsible Advanced Options: Specialty Coverage, Top Guides & Unified Audit Log */}
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <button
            type="button"
            aria-expanded={showAdvancedOptions}
            onClick={() => setShowAdvancedOptions((v) => !v)}
            className="w-full px-5 py-3.5 min-h-[48px] flex items-center justify-between gap-3 text-left hover:bg-[#F4FBF8] transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
              <SlidersHorizontal className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
              <span>Advanced Options</span>
              <span className="text-xs font-normal text-stone-500 hidden sm:inline">
                · Specialty coverage, top guides{canViewAuditLogs ? ' & audit log' : ''}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] whitespace-nowrap shrink-0">
              <span>{showAdvancedOptions ? 'Hide' : 'Show'}</span>
              {showAdvancedOptions ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </button>

          {showAdvancedOptions && (
            <div className="p-5 sm:p-6 pt-2 border-t border-stone-100 space-y-6 bg-[#F4FBF8]/50">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start min-w-0">
                <section className="min-w-0 bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-editorial font-medium text-stone-900 min-w-0 truncate">
                      Live Specialty Coverage
                    </h2>
                    {canManageTopics && (
                      <button
                        type="button"
                        onClick={() => navigate('/studio/topics')}
                        className="text-xs font-medium text-[#064E3B] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <span>Manage Tree</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <div className="space-y-3">
                    {topics.slice(0, 6).map((topic) => (
                      <div key={topic.slug} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-stone-800 truncate">{topic.name}</span>
                          <span className="font-mono text-stone-500 tabular-nums shrink-0">
                            {topic.totalGuides} {topic.totalGuides === 1 ? 'guide' : 'guides'} ·{' '}
                            {topic.subTopics.length} sub-topics
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#ECFDF5] overflow-hidden">
                          <div
                            className="h-full bg-[#064E3B] rounded-full"
                            style={{
                              width: `${Math.round((topic.totalGuides / maxTopicGuides) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="min-w-0 bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
                  <h2 className="text-lg font-editorial font-medium text-stone-900">
                    Top Performing Visual Guides
                  </h2>
                  <div className="divide-y divide-stone-100">
                    {topGuides.map((g) => (
                      <button
                        key={g.slug}
                        type="button"
                        onClick={() => navigate(`/article/${g.slug}`)}
                        className="w-full text-left py-2.5 first:pt-0 last:pb-0 hover:text-[#064E3B] flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-stone-900 truncate">
                            {g.title}
                          </div>
                          <div className="text-[11px] text-stone-500 truncate">{g.subTopicName}</div>
                        </div>
                        <div className="text-right font-mono text-[11px] text-stone-600 shrink-0 tabular-nums">
                          <div>{(g.views ?? 0).toLocaleString()} views</div>
                          <div className="text-[#9A3412]">♥ {g.likes}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              </div>

              {/* Unified Clinical Rx & Editorial Audit Log */}
              {canViewAuditLogs && (
                <section className="min-w-0 bg-white border border-stone-200 rounded-2xl p-5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
              <h2 className="text-lg font-editorial font-medium text-stone-900">
                Unified Clinical & Editorial Audit Log ({unifiedLogs.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search
                  className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={logQuery}
                  onChange={(e) => setLogQuery(e.target.value)}
                  placeholder="Search TrxID, guide, staff..."
                  className="w-full pl-8 pr-3 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs"
                />
              </div>

              <select
                aria-label="Filter audit logs by role"
                value={logRoleFilter}
                onChange={(e) => setLogRoleFilter(e.target.value)}
                className="flex-1 sm:flex-none px-3 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-xs"
              >
                <option value="all">All Roles</option>
                {uniqueLogRoles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleExportLogsCsv}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium text-stone-800 bg-[#F4FBF8] border border-stone-300 rounded-lg hover:border-[#064E3B]"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Mobile Stacked Audit Cards */}
          <div className="md:hidden space-y-2.5">
            {unifiedLogs.slice(0, 12).map((log) => (
              <div
                key={log.id}
                className="p-3.5 rounded-xl border border-stone-200 bg-[#F4FBF8] space-y-1 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#064E3B]">
                    {log.source} · {log.actorRole}
                  </span>
                  <span className="font-mono text-[11px] text-stone-500 tabular-nums shrink-0">
                    {log.timestamp}
                  </span>
                </div>
                <div className="font-medium text-stone-900">
                  {log.actorName} — <span className="text-stone-700">{log.action}</span>
                </div>
                <div className="text-stone-600 break-words">{log.target}</div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500">
                  <th className="py-2.5 pr-4 font-semibold">Stream</th>
                  <th className="py-2.5 pr-4 font-semibold">Staff Member</th>
                  <th className="py-2.5 pr-4 font-semibold">Role</th>
                  <th className="py-2.5 pr-4 font-semibold">Action</th>
                  <th className="py-2.5 pr-4 font-semibold">Target</th>
                  <th className="py-2.5 font-semibold text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {unifiedLogs.slice(0, 12).map((log) => (
                  <tr key={log.id} className="hover:bg-[#F4FBF8]">
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-stone-500 whitespace-nowrap">
                      {log.source}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-stone-900 whitespace-nowrap">
                      {log.actorName}
                    </td>
                    <td className="py-2.5 pr-4 text-stone-600 whitespace-nowrap">
                      {log.actorRole}
                    </td>
                    <td className="py-2.5 pr-4 text-stone-800">{log.action}</td>
                    <td className="py-2.5 pr-4 text-stone-600 max-w-xs truncate">
                      {log.target}
                    </td>
                    <td className="py-2.5 text-stone-500 font-mono text-right whitespace-nowrap tabular-nums">
                      {log.timestamp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </StudioShell>
  );
}
