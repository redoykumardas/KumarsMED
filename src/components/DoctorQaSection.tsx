import React, { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { usePortal } from '../context/PortalContext';
import type { Doctor } from '../types/portal';
import {
  buildDoctorStaffSession,
  canSessionModerateDoctorQa,
  computeDoctorQaStats,
  getDoctorQaThreads,
  isArticleAssignedToDoctor,
  type DoctorQaFilter,
} from '../utils/doctorQaLogic';
import { createPendingComment, validateCommentInput } from '../utils/portalLogic';

export function DoctorQaSection({
  doctor,
  mode = 'public',
}: {
  doctor: Doctor;
  mode?: 'public' | 'studio';
}) {
  const {
    articles,
    publishedArticles,
    doctors,
    session,
    switchSession,
    hasPermission,
    addDoctorReply,
    approveComment,
    rejectComment,
    addCommentToArticle,
    navigate,
  } = usePortal();
  const { authUser } = useAuthNotifications();

  const canReplyAsDoctor = canSessionModerateDoctorQa({
    doctorSlug: doctor.slug,
    session,
    doctors,
    hasPermission,
    authUser,
  });

  const [filter, setFilter] = useState<DoctorQaFilter>('all');
  const [articleFilter, setArticleFilter] = useState('');
  const [query, setQuery] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [openFollowUpKeys, setOpenFollowUpKeys] = useState<Record<string, boolean>>({});

  // Reader "Ask this doctor" form state (public mode)
  const assignedArticles = useMemo(
    () =>
      publishedArticles.filter((art) => isArticleAssignedToDoctor(art, doctor)),
    [publishedArticles, doctor]
  );
  const [askArticleSlug, setAskArticleSlug] = useState('');
  const [askName, setAskName] = useState('');
  const [askQuestion, setAskQuestion] = useState('');
  const [askErrors, setAskErrors] = useState<Record<string, string>>({});
  const [askSubmitted, setAskSubmitted] = useState(false);

  const effectiveAskSlug =
    askArticleSlug && assignedArticles.some((a) => a.slug === askArticleSlug)
      ? askArticleSlug
      : assignedArticles[0]?.slug ?? '';

  const allDoctorThreads = useMemo(
    () =>
      getDoctorQaThreads(articles, doctor, {
        includePending: canReplyAsDoctor,
      }),
    [articles, doctor, canReplyAsDoctor]
  );

  const stats = useMemo(
    () => computeDoctorQaStats(allDoctorThreads),
    [allDoctorThreads]
  );

  const filteredThreads = useMemo(
    () =>
      getDoctorQaThreads(articles, doctor, {
        filter,
        includePending: canReplyAsDoctor,
        articleSlug: articleFilter,
        query,
      }),
    [articles, doctor, filter, canReplyAsDoctor, articleFilter, query]
  );

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveAskSlug) return;
    const check = validateCommentInput(askName, askQuestion);
    if (!check.valid) {
      setAskErrors(check.errors);
      return;
    }
    setAskErrors({});
    const pending = createPendingComment(askName, askQuestion);
    addCommentToArticle(effectiveAskSlug, pending);
    setAskName('');
    setAskQuestion('');
    setAskSubmitted(true);
  };

  const handleReplySubmit = (articleSlug: string, commentId: string, key: string) => {
    const draft = (replyDrafts[key] ?? '').trim();
    if (!draft) return;
    addDoctorReply(articleSlug, commentId, draft, doctor.slug);
    setReplyDrafts((prev) => ({ ...prev, [key]: '' }));
    setOpenFollowUpKeys((prev) => ({ ...prev, [key]: false }));
  };

  return (
    <div id="doctor-qa-desk" className="space-y-6 scroll-mt-24">
      {/* Doctor Q&A Summary Bar */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-editorial font-medium text-stone-900">
              {doctor.name}’s Article Q&amp;A Desk
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-stone-600">
              Reader questions from medical guides reviewed or authored by {doctor.name} (
              {assignedArticles.length}{' '}
              {assignedArticles.length === 1 ? 'guide' : 'guides'}).
            </p>
          </div>

          {canReplyAsDoctor ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-semibold text-[#065F46] self-start sm:self-auto whitespace-nowrap shrink-0">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Replying as {doctor.name}</span>
            </span>
          ) : (
            mode === 'public' && (
              <button
                type="button"
                onClick={() => switchSession(buildDoctorStaffSession(doctor))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] hover:border-[#064E3B] text-xs font-semibold text-[#064E3B] transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
              >
                <Stethoscope className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Reply as {doctor.name} (Physician Mode)</span>
              </button>
            )
          )}
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="rounded-xl bg-[#F4FBF8] border border-stone-200/80 p-3">
            <div className="text-[11px] font-medium text-stone-500">Total Questions</div>
            <div className="mt-1 text-xl font-editorial font-medium text-stone-900 tabular-nums">
              {stats.totalQuestions}
            </div>
          </div>
          <div className="rounded-xl bg-[#F4FBF8] border border-stone-200/80 p-3">
            <div className="text-[11px] font-medium text-stone-500">Needs Reply</div>
            <div className="mt-1 text-xl font-editorial font-medium text-[#9A3412] tabular-nums">
              {stats.needsReplyCount}
            </div>
          </div>
          {canReplyAsDoctor && (
            <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-3">
              <div className="text-[11px] font-medium text-[#92400E]">Pending Screening</div>
              <div className="mt-1 text-xl font-editorial font-medium text-[#92400E] tabular-nums">
                {stats.pendingCount}
              </div>
            </div>
          )}
          <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3">
            <div className="text-[11px] font-medium text-[#065F46]">Answered</div>
            <div className="mt-1 text-xl font-editorial font-medium text-[#065F46] tabular-nums">
              {stats.answeredCount}
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap max-w-full items-center p-1 bg-[#ECFDF5] rounded-xl gap-1 shrink-0"
            role="tablist"
            aria-label={`Filter ${doctor.name} Q&A questions`}
          >
            {(
              [
                { key: 'all', label: `All (${stats.totalQuestions})`, show: true },
                {
                  key: 'needs_reply',
                  label: `Needs Reply (${stats.needsReplyCount})`,
                  show: true,
                },
                {
                  key: 'pending',
                  label: `Pending (${stats.pendingCount})`,
                  show: canReplyAsDoctor,
                },
                {
                  key: 'answered',
                  label: `Answered (${stats.answeredCount})`,
                  show: true,
                },
              ] as const
            )
              .filter((t) => t.show)
              .map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === t.key}
                  onClick={() => setFilter(t.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    filter === t.key
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {assignedArticles.length > 1 && (
              <select
                aria-label={`Filter Q&A by ${doctor.name}'s article`}
                value={articleFilter}
                onChange={(e) => setArticleFilter(e.target.value)}
                className="px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-xs text-stone-800 max-w-full sm:max-w-[230px]"
              >
                <option value="">All assigned articles ({assignedArticles.length})</option>
                {assignedArticles.map((art) => (
                  <option key={art.slug} value={art.slug}>
                    {art.title}
                  </option>
                ))}
              </select>
            )}

            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={`Search ${doctor.name} Q&A`}
                placeholder="Search questions..."
                className="w-full sm:w-48 pl-8 pr-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 bg-[#F4FBF8] border border-stone-300 rounded-lg text-xs text-stone-900 focus:outline-none focus:border-[#064E3B]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Public Reader Ask-a-Question Form targeting one of this doctor's articles */}
      {mode === 'public' && assignedArticles.length > 0 && (
        <form
          onSubmit={handleAskSubmit}
          noValidate
          className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
            <h3 className="text-base font-editorial font-medium text-stone-900">
              Ask {doctor.name} About a Guide
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`doctor-qa-article-${doctor.slug}`}
                className="block text-xs font-semibold text-stone-700 mb-1"
              >
                Medical Guide
              </label>
              <select
                id={`doctor-qa-article-${doctor.slug}`}
                value={effectiveAskSlug}
                onChange={(e) => setAskArticleSlug(e.target.value)}
                className="w-full px-3 py-2.5 sm:py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:border-[#064E3B]"
              >
                {assignedArticles.map((art) => (
                  <option key={art.slug} value={art.slug}>
                    {art.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={`doctor-qa-name-${doctor.slug}`}
                className="block text-xs font-semibold text-stone-700 mb-1"
              >
                Your Name
              </label>
              <input
                id={`doctor-qa-name-${doctor.slug}`}
                type="text"
                value={askName}
                onChange={(e) => setAskName(e.target.value)}
                placeholder="First name or initials"
                className="w-full px-3 py-2.5 sm:py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:border-[#064E3B]"
              />
              {askErrors.name && (
                <p className="mt-1 text-xs text-[#991B1B]" role="alert">
                  {askErrors.name}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor={`doctor-qa-question-${doctor.slug}`}
              className="block text-xs font-semibold text-stone-700 mb-1"
            >
              Your Question for {doctor.name}
            </label>
            <textarea
              id={`doctor-qa-question-${doctor.slug}`}
              rows={2}
              value={askQuestion}
              onChange={(e) => setAskQuestion(e.target.value)}
              placeholder={`Ask ${doctor.name} a general educational question about this guide...`}
              className="w-full px-3 py-2.5 sm:py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:border-[#064E3B]"
            />
            {askErrors.question && (
              <p className="mt-1 text-xs text-[#991B1B]" role="alert">
                {askErrors.question}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-stone-500">
              Questions appear in {doctor.name}’s review queue before public posting.
            </span>
            <button
              type="submit"
              className="px-4 py-2.5 min-h-[40px] text-xs sm:text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg transition-colors"
            >
              Send to {doctor.name}’s Q&amp;A
            </button>
          </div>

          {askSubmitted && (
            <div
              role="status"
              className="px-3.5 py-2.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46]"
            >
              Question sent! {doctor.name} can now review and reply to it in this Q&amp;A desk.
            </div>
          )}
        </form>
      )}

      {/* Q&A Thread List */}
      {filteredThreads.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-2">
          <MessageSquare className="w-6 h-6 text-stone-400 mx-auto" aria-hidden="true" />
          <p className="text-sm font-medium text-stone-900">
            No reader questions match this filter
          </p>
          <p className="text-xs text-stone-500">
            Reader questions submitted on {doctor.name}’s medical guides appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredThreads.map((item) => {
            const { articleSlug, articleTitle, topicName, doctorRole, comment } = item;
            const key = `${articleSlug}:${comment.id}`;
            const draft = replyDrafts[key] ?? '';
            const isPending = comment.status === 'pending';
            const showReplyComposer =
              canReplyAsDoctor &&
              (comment.replies.length === 0 || Boolean(openFollowUpKeys[key]));

            return (
              <div
                key={key}
                className={`bg-white border rounded-2xl p-5 space-y-3.5 ${
                  isPending ? 'border-[#FDE68A]' : 'border-stone-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    {isPending ? (
                      <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] font-medium">
                        Pending Review
                      </span>
                    ) : comment.replies.length === 0 ? (
                      <span className="px-2 py-0.5 rounded bg-[#FEF2F2] text-[#9A3412] font-medium">
                        Awaiting Doctor Reply
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-[#ECFDF5] text-[#065F46] font-medium">
                        Answered
                      </span>
                    )}
                    <span className="font-semibold text-stone-900">{comment.authorName}</span>
                    <span className="text-stone-400">· {comment.createdAt}</span>
                  </div>

                  <a
                    href={`/article/${articleSlug}#section-comments`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/article/${articleSlug}#section-comments`);
                    }}
                    className="inline-flex items-center gap-1 text-[#064E3B] hover:underline font-medium"
                  >
                    <span>
                      {topicName}: {articleTitle}
                    </span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>

                <div className="text-[11px] font-medium text-stone-500">
                  {doctor.name}’s role on this article:{' '}
                  <span className="text-stone-700">
                    {doctorRole === 'both'
                      ? 'Author & Medical Reviewer'
                      : doctorRole === 'author'
                        ? 'Author'
                        : 'Medical Reviewer'}
                  </span>
                </div>

                <p className="text-sm text-stone-800 leading-relaxed bg-[#F4FBF8] p-3.5 rounded-xl border border-stone-200/80">
                  “{comment.question}”
                </p>

                {/* Existing Doctor Replies */}
                {comment.replies.map((rep) => (
                  <div
                    key={rep.id}
                    className="ml-3 sm:ml-5 pl-4 border-l-2 border-[#A7F3D0] space-y-1 py-0.5"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <ShieldCheck
                        className="w-3.5 h-3.5 text-[#064E3B]"
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-stone-900">{rep.authorName}</span>
                      <span className="text-[#064E3B] font-medium">Verified Doctor</span>
                      <span className="text-stone-400">· {rep.createdAt}</span>
                    </div>
                    <p className="text-sm text-stone-700 leading-relaxed">{rep.body}</p>
                  </div>
                ))}

                {/* Inline Doctor Reply Composer */}
                {canReplyAsDoctor && (
                  <div className="pt-1 space-y-2.5">
                    {showReplyComposer ? (
                      <div className="space-y-2">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={draft}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && draft.trim()) {
                                e.preventDefault();
                                handleReplySubmit(articleSlug, comment.id, key);
                              }
                            }}
                            aria-label={`Reply to ${comment.authorName} as ${doctor.name}`}
                            placeholder={`Write ${doctor.name}'s clinical reply to ${comment.authorName}...`}
                            className="flex-1 px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#064E3B]"
                          />
                          <button
                            type="button"
                            disabled={!draft.trim()}
                            aria-label={
                              isPending
                                ? `Approve and reply to ${comment.authorName} as ${doctor.name}`
                                : `Reply to ${comment.authorName} as ${doctor.name}`
                            }
                            onClick={() => handleReplySubmit(articleSlug, comment.id, key)}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg disabled:opacity-40 whitespace-nowrap"
                          >
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {isPending
                                ? `Approve & Reply`
                                : `Reply as Doctor`}
                            </span>
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {isPending && (
                            <>
                              <button
                                type="button"
                                aria-label={`Approve ${comment.authorName}'s question without reply`}
                                onClick={() => approveComment(articleSlug, comment.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Approve Only</span>
                              </button>
                              <button
                                type="button"
                                aria-label={`Reject ${comment.authorName}'s question`}
                                onClick={() => rejectComment(articleSlug, comment.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}
                          {comment.replies.length > 0 && (
                            <button
                              type="button"
                              aria-label={`Cancel follow-up reply to ${comment.authorName}`}
                              onClick={() =>
                                setOpenFollowUpKeys((prev) => ({ ...prev, [key]: false }))
                              }
                              className="px-2.5 py-1.5 text-xs text-stone-500 hover:text-stone-800"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Add follow-up reply to ${comment.authorName} as ${doctor.name}`}
                          onClick={() =>
                            setOpenFollowUpKeys((prev) => ({ ...prev, [key]: true }))
                          }
                          className="text-xs font-medium text-[#064E3B] hover:underline"
                        >
                          + Add follow-up reply as {doctor.name}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
