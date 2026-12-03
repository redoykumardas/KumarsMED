import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  PenSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useAuthNotifications } from '../../context/AuthNotificationsContext';
import { usePortal } from '../../context/PortalContext';
import type { EditorialStatus } from '../../types/portal';
import {
  canEditArticleRecord,
  filterStudioArticlesForViewer,
  getStudioActorId,
  isFreshnessReviewDue,
  isPrivilegedAdminRole,
  isRecordOwnedByViewer,
} from '../../utils/studioLogic';
import { StudioShell } from '../../components/StudioShell';

const STATUS_TABS: { key: 'all' | EditorialStatus; label: string }[] = [
  { key: 'all', label: 'All Guides' },
  { key: 'draft', label: 'Drafts' },
  { key: 'in_review', label: 'In Medical Review' },
  { key: 'changes_requested', label: 'Changes Requested' },
  { key: 'published', label: 'Published' },
];

export function StudioArticlesPage() {
  const {
    articles,
    session,
    navigate,
    hasPermission,
    updateArticleStatus,
    reverifyArticleFreshness,
    deleteArticle,
  } = usePortal();
  const { authUser } = useAuthNotifications();

  const viewerId = getStudioActorId(session, authUser);
  const viewerName = authUser?.fullName || session.name;
  const isAdminScope = isPrivilegedAdminRole(session.roleId);
  const canReviewApprove = hasPermission('review_approve_article');
  const canDirectPublish = hasPermission('publish_article') && !canReviewApprove;

  const scopedArticles = useMemo(
    () =>
      filterStudioArticlesForViewer(articles, {
        viewerId,
        viewerName,
        roleId: session.roleId,
      }),
    [articles, viewerId, viewerName, session.roleId]
  );

  const [statusFilter, setStatusFilter] = useState<'all' | EditorialStatus>('all');
  const [query, setQuery] = useState('');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [freshnessOnly, setFreshnessOnly] = useState(false);
  const [showExtraMeta, setShowExtraMeta] = useState(false);

  const freshnessDueCount = useMemo(
    () =>
      scopedArticles.filter(
        (a) =>
          (a.editorialStatus ?? 'published') === 'published' &&
          isFreshnessReviewDue(a.lastReviewedIso ?? a.updatedIso)
      ).length,
    [scopedArticles]
  );

  const filtered = scopedArticles.filter((a) => {
    const st = a.editorialStatus ?? 'published';
    if (statusFilter !== 'all' && st !== statusFilter) return false;
    if (
      freshnessOnly &&
      !(st === 'published' && isFreshnessReviewDue(a.lastReviewedIso ?? a.updatedIso))
    ) {
      return false;
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.topicName.toLowerCase().includes(q) ||
        a.reviewerName.toLowerCase().includes(q) ||
        a.authorName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const badgeForStatus = (status: EditorialStatus = 'published') => {
    switch (status) {
      case 'published':
        return 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]';
      case 'in_review':
        return 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';
      case 'changes_requested':
        return 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]';
      case 'draft':
        return 'bg-stone-100 text-stone-700 border-stone-200';
    }
  };

  return (
    <StudioShell
      title="Articles & Medical Review Workflow"
      subtitle={
        isAdminScope
          ? 'Admin View: Reviewing & managing all users’ medical guides across every stage'
          : canDirectPublish
            ? 'Personal Workspace: Your own guides — Senior Medical Authors can publish directly without review'
            : 'Personal Workspace: Your own guides — Authors submit drafts for Admin review before publishing'
      }
      actions={
        hasPermission('create_article') ? (
          <button
            type="button"
            onClick={() => navigate('/studio/articles/new')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Visual Guide</span>
          </button>
        ) : undefined
      }
    >
      <div className="space-y-5">
        <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {STATUS_TABS.map((tab) => {
                const count =
                  tab.key === 'all'
                    ? scopedArticles.length
                    : scopedArticles.filter((a) => (a.editorialStatus ?? 'published') === tab.key)
                        .length;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      statusFilter === tab.key
                        ? 'bg-[#064E3B] text-white'
                        : 'bg-[#ECFDF5] text-stone-700 hover:bg-stone-200/70'
                    }`}
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search
                  className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter articles, topics, or doctors..."
                  className="w-full pl-9 pr-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-xs focus:outline-none focus:border-[#064E3B]"
                />
              </div>

              <button
                type="button"
                aria-expanded={showAdvancedOptions}
                onClick={() => setShowAdvancedOptions((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-stone-300 bg-white hover:border-[#064E3B] text-xs font-medium text-stone-700 whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                <span>Advanced Options</span>
                {showAdvancedOptions ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {showAdvancedOptions && (
            <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 cursor-pointer text-stone-700 font-medium">
                  <input
                    type="checkbox"
                    checked={freshnessOnly}
                    onChange={(e) => setFreshnessOnly(e.target.checked)}
                    className="accent-[#064E3B] w-3.5 h-3.5"
                  />
                  <span>Annual Review Due (&gt;12 mos) only ({freshnessDueCount})</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer text-stone-700 font-medium">
                  <input
                    type="checkbox"
                    checked={showExtraMeta}
                    onChange={(e) => setShowExtraMeta(e.target.checked)}
                    className="accent-[#064E3B] w-3.5 h-3.5"
                  />
                  <span>Show URL Slug &amp; Revision Details</span>
                </label>
              </div>

              {(freshnessOnly || statusFilter !== 'all' || query.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    setQuery('');
                    setFreshnessOnly(false);
                  }}
                  className="text-xs font-medium text-[#064E3B] hover:underline whitespace-nowrap"
                >
                  Reset Filters
                </button>
              )}
            </div>
          )}
        </div>

        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center text-sm text-stone-500">
              No articles found in your workspace for this workflow stage.
            </div>
          ) : (
            filtered.map((art) => {
              const status = art.editorialStatus ?? 'published';
              const needsFreshnessCheck =
                status === 'published' &&
                isFreshnessReviewDue(art.lastReviewedIso ?? art.updatedIso);
              const canEditThis = canEditArticleRecord(
                art.authorName,
                viewerName,
                hasPermission,
                art.ownerId,
                viewerId
              );
              const canDeleteThisDraft =
                status === 'draft' &&
                (hasPermission('edit_any_article') ||
                  (hasPermission('edit_own_article') &&
                    isRecordOwnedByViewer(art.ownerId, art.authorName, viewerId, viewerName)));

              return (
                <article
                  key={art.slug}
                  className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 text-[11px] font-medium rounded-md border ${badgeForStatus(
                          status
                        )}`}
                      >
                        {status.replace('_', ' ').toUpperCase()}
                      </span>
                      <span className="text-xs font-medium text-[#064E3B]">
                        {art.topicName} › {art.subTopicName}
                      </span>
                      {needsFreshnessCheck && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md bg-[#FFFBEB] text-[#92400E] border border-[#FCD34D]">
                          <AlertCircle className="w-3 h-3" aria-hidden="true" />
                          <span>Annual Review Due (&gt;12 mos)</span>
                        </span>
                      )}
                    </div>

                    <h2 className="text-base sm:text-lg font-editorial font-medium text-stone-900">
                      {art.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
                      <span>Reviewer: {art.reviewerName}</span>
                      <span>·</span>
                      <span>Updated {art.updatedAt}</span>
                      <span>·</span>
                      <span className="font-mono">
                        {art.pins.length} {art.pins.length === 1 ? 'diagram pin' : 'diagram pins'}
                      </span>
                    </div>

                    {showExtraMeta && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-stone-500">
                        <span>Author: {art.authorName}</span>
                        <span>·</span>
                        <span>/article/{art.slug}</span>
                        {art.revisions && (
                          <>
                            <span>·</span>
                            <span>{art.revisions.length} revisions</span>
                          </>
                        )}
                      </div>
                    )}

                    {art.reviewerNote && status !== 'published' && (
                      <p className="text-xs text-[#92400E] bg-[#FFFBEB] px-3 py-1.5 rounded-lg border border-[#FDE68A] inline-block">
                        Note: {art.reviewerNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/studio/articles/edit/${encodeURIComponent(art.id ?? art.slug)}`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-800 bg-[#F4FBF8] border border-stone-300 rounded-lg hover:border-[#064E3B]"
                    >
                      <PenSquare className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{canEditThis ? 'Edit Blocks' : 'Inspect'}</span>
                    </button>

                    {status === 'draft' && hasPermission('submit_for_review') && !canDirectPublish && (
                      <button
                        type="button"
                        onClick={() => updateArticleStatus(art.slug, 'in_review')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#064E3B] bg-[#064E3B]/10 rounded-lg"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Submit for Review</span>
                      </button>
                    )}

                    {status !== 'published' && canDirectPublish && (
                      <button
                        type="button"
                        onClick={() => updateArticleStatus(art.slug, 'published')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Publish Directly</span>
                      </button>
                    )}

                    {(status === 'in_review' || status === 'changes_requested') &&
                      canReviewApprove && (
                        <button
                          type="button"
                          onClick={() => updateArticleStatus(art.slug, 'published')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Approve &amp; Publish</span>
                        </button>
                      )}

                    {needsFreshnessCheck && canReviewApprove && (
                      <button
                        type="button"
                        onClick={() => reverifyArticleFreshness(art.slug)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#92400E] bg-[#FEF3C7] border border-[#FCD34D] rounded-lg hover:bg-[#FDE68A]"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Re-Verify Today</span>
                      </button>
                    )}

                    {status === 'published' && (
                      <button
                        type="button"
                        onClick={() => navigate(`/article/${art.slug}`)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-stone-600 hover:text-[#064E3B]"
                      >
                        <span>View</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}

                    {canDeleteThisDraft && (
                      <button
                        type="button"
                        onClick={() => deleteArticle(art.slug)}
                        aria-label={`Delete draft ${art.title}`}
                        className="p-1.5 text-[#991B1B] hover:bg-[#FEF2F2] rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </StudioShell>
  );
}
