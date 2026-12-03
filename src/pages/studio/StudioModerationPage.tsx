import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flag,
  MessageSquare,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useAuthNotifications } from '../../context/AuthNotificationsContext';
import { usePortal } from '../../context/PortalContext';
import {
  computeDoctorQaStats,
  getDoctorForSession,
  getDoctorQaThreads,
} from '../../utils/doctorQaLogic';
import {
  filterFeedbackForViewer,
  filterStudioArticlesForViewer,
  getStudioActorId,
} from '../../utils/studioLogic';
import { DoctorQaSection } from '../../components/DoctorQaSection';
import { DoctorAvatar } from '../../components/MedicalVisuals';
import { StudioShell } from '../../components/StudioShell';

export function StudioModerationPage() {
  const {
    articles,
    doctors,
    feedbackItems,
    session,
    approveComment,
    rejectComment,
    addDoctorReply,
    toggleDoctorVerified,
    addDoctor,
    updateDoctor,
    resolveFeedback,
    hasPermission,
    navigate,
  } = usePortal();
  const { authUser } = useAuthNotifications();

  const viewerId = getStudioActorId(session, authUser);
  const viewerName = authUser?.fullName || session.name;
  const scopedArticles = useMemo(
    () =>
      filterStudioArticlesForViewer(articles, {
        viewerId,
        viewerName,
        roleId: session.roleId,
      }),
    [articles, viewerId, viewerName, session.roleId]
  );
  const scopedFeedbackItems = useMemo(() => {
    const ownedSlugs = new Set(scopedArticles.map((a) => a.slug));
    return filterFeedbackForViewer(feedbackItems, ownedSlugs, session.roleId);
  }, [feedbackItems, scopedArticles, session.roleId]);

  const canModerate = hasPermission('moderate_comments');
  const canVerifyDoctors = hasPermission('verify_doctors');

  const [tab, setTab] = useState<'qa' | 'doctor_qa' | 'feedback' | 'doctors'>(() =>
    canModerate ? 'qa' : 'doctors'
  );
  const effectiveTab: 'qa' | 'doctor_qa' | 'feedback' | 'doctors' =
    tab === 'doctors' && !canVerifyDoctors
      ? 'qa'
      : (tab === 'qa' || tab === 'doctor_qa' || tab === 'feedback') && !canModerate
        ? 'doctors'
        : tab;

  const activeDoctor = getDoctorForSession(doctors, session, authUser);
  const [selectedDoctorSlug, setSelectedDoctorSlug] = useState<string>(
    () => activeDoctor?.slug ?? doctors[0]?.slug ?? ''
  );
  const selectedDoctor =
    doctors.find((d) => d.slug === selectedDoctorSlug) ?? doctors[0];

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [regInputs, setRegInputs] = useState<Record<string, string>>({});
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);

  const [showAddDoc, setShowAddDoc] = useState(false);
  const [newDocName, setNewDocName] = useState('');
  const [newDocCreds, setNewDocCreds] = useState('MD');
  const [newDocSpec, setNewDocSpec] = useState('');
  const [newDocAffil, setNewDocAffil] = useState('');
  const [newDocBio, setNewDocBio] = useState('');

  const [editingDocSlug, setEditingDocSlug] = useState<string | null>(null);
  const [editDocCreds, setEditDocCreds] = useState('');
  const [editDocSpec, setEditDocSpec] = useState('');
  const [editDocAffil, setEditDocAffil] = useState('');
  const [editDocBio, setEditDocBio] = useState('');

  const allComments = scopedArticles.flatMap((art) =>
    art.comments.map((comment) => ({
      articleSlug: art.slug,
      articleTitle: art.title,
      comment,
    }))
  );
  const pendingComments = allComments.filter((item) => item.comment.status === 'pending');
  const publishedComments = allComments.filter(
    (item) => item.comment.status === 'published'
  );
  const openFeedback = scopedFeedbackItems.filter((f) => f.status === 'open');

  const handleAddDoctorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim()) return;
    addDoctor({
      name: newDocName,
      credentials: newDocCreds,
      specialty: newDocSpec,
      affiliation: newDocAffil,
      bio: newDocBio,
    });
    setNewDocName('');
    setNewDocCreds('MD');
    setNewDocSpec('');
    setNewDocAffil('');
    setNewDocBio('');
    setShowAddDoc(false);
  };

  return (
    <StudioShell
      title="Safe Q&A, Corrections & Medical Board"
      subtitle="Pre-publication screening for reader questions, clinical correction reports, and physician credentials"
    >
      <div className="space-y-6">
        <div
          className="inline-flex flex-wrap p-1 bg-[#ECFDF5] rounded-xl gap-1"
          role="tablist"
          aria-label="Moderation section"
        >
          {canModerate && (
            <>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'qa'}
                onClick={() => setTab('qa')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                  effectiveTab === 'qa' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600'
                }`}
              >
                <MessageSquare className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                <span>Safe Q&amp;A Queue ({pendingComments.length} pending)</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'doctor_qa'}
                onClick={() => setTab('doctor_qa')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                  effectiveTab === 'doctor_qa'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-600'
                }`}
              >
                <Stethoscope className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                <span>By Doctor Q&amp;A ({doctors.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === 'feedback'}
                onClick={() => setTab('feedback')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                  effectiveTab === 'feedback'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-600'
                }`}
              >
                <Flag className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
                <span>Feedback &amp; Corrections ({openFeedback.length} open)</span>
              </button>
            </>
          )}

          {canVerifyDoctors && (
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === 'doctors'}
              onClick={() => setTab('doctors')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                effectiveTab === 'doctors'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-600'
              }`}
            >
              <UserCheck className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
              <span>Medical Board Credentials ({doctors.length})</span>
            </button>
          )}
        </div>

        {effectiveTab === 'qa' && canModerate && (
          <div className="space-y-6">
            {/* Pending Review Queue */}
            <section className="space-y-3">
              <h2 className="text-lg font-editorial font-medium text-stone-900">
                Pending Pre-Publication Screening ({pendingComments.length})
              </h2>

              {pendingComments.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-sm text-stone-500">
                  All reader questions have been screened. Submit a new question on any
                  article page to test the pre-publication queue.
                </div>
              ) : (
                pendingComments.map(({ articleSlug, articleTitle, comment }) => {
                  const key = `${articleSlug}:${comment.id}`;
                  const draft = replyDrafts[key] ?? '';
                  return (
                    <div
                      key={key}
                      className="bg-white border border-[#FDE68A] rounded-2xl p-5 space-y-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] font-medium">
                            Pending Review
                          </span>
                          <span className="font-semibold text-stone-900">
                            {comment.authorName}
                          </span>
                          <span className="text-stone-400">· {comment.createdAt}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/article/${articleSlug}`)}
                          className="text-xs font-medium text-[#064E3B] hover:underline"
                        >
                          On: {articleTitle}
                        </button>
                      </div>

                      <p className="text-sm text-stone-800 leading-relaxed bg-[#F4FBF8] p-3.5 rounded-xl border border-stone-200/80">
                        “{comment.question}”
                      </p>

                      {canModerate && (
                        <div className="space-y-3 pt-1">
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
                              placeholder="Optional Verified Doctor reply to attach on publish..."
                              className="flex-1 px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-xs"
                            />
                            <button
                              type="button"
                              disabled={!draft.trim()}
                              onClick={() => {
                                addDoctorReply(articleSlug, comment.id, draft);
                                setReplyDrafts((prev) => ({ ...prev, [key]: '' }));
                              }}
                              className="px-3.5 py-2 text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg disabled:opacity-40 whitespace-nowrap"
                            >
                              Approve & Reply as Doctor
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => approveComment(articleSlug, comment.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Approve & Publish</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => rejectComment(articleSlug, comment.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </section>

            {/* Published Threads (Collapsed under Advanced Options) */}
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
                    · Published Q&amp;A thread archive ({publishedComments.length})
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
                <section className="p-5 border-t border-stone-100 bg-[#F4FBF8]/50 space-y-3">
                  <h2 className="text-lg font-editorial font-medium text-stone-900">
                    Published Q&amp;A Threads ({publishedComments.length})
                  </h2>
                  <div className="space-y-3">
                {publishedComments.map(({ articleSlug, articleTitle, comment }) => {
                  const key = `${articleSlug}:${comment.id}`;
                  const draft = replyDrafts[key] ?? '';
                  return (
                    <div
                      key={key}
                      className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-semibold text-stone-900">
                            {comment.authorName}
                          </span>
                          <span className="text-stone-400"> · {comment.createdAt}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/article/${articleSlug}`)}
                          className="text-[#064E3B] hover:underline font-medium"
                        >
                          {articleTitle}
                        </button>
                      </div>
                      <p className="text-sm text-stone-700">{comment.question}</p>

                      {comment.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className="ml-4 pl-3.5 border-l border-stone-200 text-xs space-y-1"
                        >
                          <div className="flex items-center gap-1.5 font-semibold text-[#064E3B]">
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{rep.authorName}</span>
                          </div>
                          <p className="text-stone-700">{rep.body}</p>
                        </div>
                      ))}

                      {canModerate && (
                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={draft}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }))
                            }
                            placeholder="Add Verified Doctor reply..."
                            className="flex-1 px-3 py-1.5 bg-[#F4FBF8] border border-stone-300 rounded-lg text-xs"
                          />
                          <button
                            type="button"
                            disabled={!draft.trim()}
                            onClick={() => {
                              addDoctorReply(articleSlug, comment.id, draft);
                              setReplyDrafts((prev) => ({ ...prev, [key]: '' }));
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-[#064E3B] rounded-lg disabled:opacity-40"
                          >
                            Post Doctor Reply
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                  </div>
                </section>
              )}
            </div>
          </div>
        )}

        {effectiveTab === 'doctor_qa' && canModerate && selectedDoctor && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {doctors.map((doc) => {
                const stats = computeDoctorQaStats(
                  getDoctorQaThreads(articles, doc, { includePending: true })
                );
                const active = doc.slug === selectedDoctor.slug;
                return (
                  <button
                    key={doc.slug}
                    type="button"
                    onClick={() => setSelectedDoctorSlug(doc.slug)}
                    aria-pressed={active}
                    className={`text-left rounded-xl p-3.5 border transition-colors flex items-center justify-between gap-3 ${
                      active
                        ? 'bg-[#ECFDF5] border-[#064E3B] shadow-2xs'
                        : 'bg-white border-stone-200 hover:border-[#064E3B]/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <DoctorAvatar doctor={doc} sizeClass="w-10 h-10" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-stone-900 truncate">
                          {doc.name}
                        </div>
                        <div className="text-[11px] text-stone-500 truncate">
                          {doc.specialty}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-mono font-semibold text-[#064E3B] tabular-nums">
                        {stats.totalQuestions} Q&amp;A
                      </div>
                      {stats.needsReplyCount > 0 && (
                        <div className="text-[10px] font-medium text-[#9A3412] tabular-nums">
                          {stats.needsReplyCount} awaiting
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <DoctorQaSection doctor={selectedDoctor} mode="studio" />
          </div>
        )}

        {effectiveTab === 'feedback' && canModerate && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-editorial font-medium text-stone-900">
                Reader Feedback &amp; Medical Corrections Inbox ({scopedFeedbackItems.length})
              </h2>
            </div>

            {scopedFeedbackItems.length === 0 ? (
              <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-sm text-stone-500">
                No correction reports yet. Reader notes submitted via the About page or an
                article’s “Report Inaccuracy” dialog appear here.
              </div>
            ) : (
              <div className="space-y-3">
                {scopedFeedbackItems.map((item) => (
                  <div
                    key={item.id}
                    className={`bg-white border rounded-2xl p-5 space-y-3 ${
                      item.status === 'open'
                        ? 'border-[#FECACA]'
                        : 'border-stone-200 opacity-85'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-medium ${
                            item.status === 'open'
                              ? 'bg-[#FEF2F2] text-[#991B1B]'
                              : 'bg-[#ECFDF5] text-[#065F46]'
                          }`}
                        >
                          {item.status === 'open' ? 'Open Review' : 'Resolved'}
                        </span>
                        <span className="font-semibold text-stone-900">{item.name}</span>
                        <span className="text-stone-400 font-mono">({item.email})</span>
                      </div>
                      <span className="text-stone-400">{item.createdAt}</span>
                    </div>

                    {item.articleTitle && (
                      <div className="text-xs font-medium text-[#064E3B]">
                        Guide Referenced: {item.articleTitle}
                      </div>
                    )}

                    <p className="text-sm text-stone-800 bg-[#F4FBF8] p-3.5 rounded-xl border border-stone-200/80 leading-relaxed">
                      {item.message}
                    </p>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {item.articleSlug && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/studio/articles/edit/${encodeURIComponent(item.articleSlug!)}`
                            )
                          }
                          className="px-3 py-1.5 text-xs font-medium text-stone-700 bg-[#F4FBF8] border border-stone-300 rounded-lg hover:border-[#064E3B]"
                        >
                          Open Guide in Editor
                        </button>
                      )}
                      {canModerate && item.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => resolveFeedback(item.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Mark Resolved</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {effectiveTab === 'doctors' && canVerifyDoctors && (
          <div className="space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                aria-expanded={showAdvancedOptions}
                onClick={() => setShowAdvancedOptions((v) => !v)}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-stone-800 hover:text-[#064E3B]"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                <span>Advanced Options</span>
                <span className="text-xs font-normal text-stone-500 hidden sm:inline">
                  · Registration IDs &amp; profile edits
                </span>
                {showAdvancedOptions ? (
                  <ChevronUp className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                )}
              </button>

              {canVerifyDoctors && (
                <button
                  type="button"
                  onClick={() => setShowAddDoc((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>{showAddDoc ? 'Cancel' : '+ Add Medical Board Physician'}</span>
                </button>
              )}
            </div>

            {showAddDoc && canVerifyDoctors && (
              <form
                onSubmit={handleAddDoctorSubmit}
                className="bg-white border border-[#064E3B]/40 rounded-2xl p-5 space-y-3"
              >
                <h2 className="text-base font-editorial font-medium text-stone-900">
                  Add Licensed Physician Reviewer
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={newDocName}
                    onChange={(e) => setNewDocName(e.target.value)}
                    placeholder="Full Name (e.g., Dr. Priya Nair)"
                    className="px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm"
                  />
                  <input
                    type="text"
                    value={newDocCreds}
                    onChange={(e) => setNewDocCreds(e.target.value)}
                    placeholder="Credentials (MD, FACP)"
                    className="px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm"
                  />
                  <input
                    type="text"
                    value={newDocSpec}
                    onChange={(e) => setNewDocSpec(e.target.value)}
                    placeholder="Specialty (e.g., Ophthalmology)"
                    className="px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm"
                  />
                  <input
                    type="text"
                    value={newDocAffil}
                    onChange={(e) => setNewDocAffil(e.target.value)}
                    placeholder="Hospital / Institution"
                    className="px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={newDocBio}
                  onChange={(e) => setNewDocBio(e.target.value)}
                  placeholder="Short clinical biography..."
                  className="w-full px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-sm"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#064E3B] rounded-lg"
                  >
                    Add & Verify Physician
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {doctors.map((doc) => {
                const regValue = regInputs[doc.slug] ?? doc.registrationId ?? '';
                const isEditingDoc = editingDocSlug === doc.slug;
                return (
                  <div
                    key={doc.slug}
                    className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <DoctorAvatar doctor={doc} sizeClass="w-12 h-12" />
                        <div className="min-w-0">
                          <h3 className="text-base font-editorial font-medium text-stone-900 truncate">
                            {doc.name}
                          </h3>
                          <div className="text-xs font-mono text-stone-500">
                            {doc.credentials} · {doc.specialty}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {canVerifyDoctors && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditingDoc) {
                                setEditingDocSlug(null);
                              } else {
                                setEditingDocSlug(doc.slug);
                                setEditDocCreds(doc.credentials);
                                setEditDocSpec(doc.specialty);
                                setEditDocAffil(doc.affiliation);
                                setEditDocBio(doc.bio);
                              }
                            }}
                            aria-label={`Edit profile for ${doc.name}`}
                            className="p-1.5 rounded-md text-stone-400 hover:text-[#064E3B]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <span
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-md ${
                            doc.verified
                              ? 'bg-[#ECFDF5] text-[#065F46]'
                              : 'bg-stone-100 text-stone-600'
                          }`}
                        >
                          {doc.verified ? 'Verified MD' : 'Pending Check'}
                        </span>
                      </div>
                    </div>

                    {isEditingDoc ? (
                      <div className="space-y-2 p-3 rounded-xl bg-[#F4FBF8] border border-stone-200">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={editDocCreds}
                            onChange={(e) => setEditDocCreds(e.target.value)}
                            placeholder="Credentials"
                            className="px-2.5 py-1.5 bg-white border border-stone-300 rounded text-xs"
                          />
                          <input
                            type="text"
                            value={editDocSpec}
                            onChange={(e) => setEditDocSpec(e.target.value)}
                            placeholder="Specialty"
                            className="px-2.5 py-1.5 bg-white border border-stone-300 rounded text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          value={editDocAffil}
                          onChange={(e) => setEditDocAffil(e.target.value)}
                          placeholder="Hospital Affiliation"
                          className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded text-xs"
                        />
                        <textarea
                          rows={2}
                          value={editDocBio}
                          onChange={(e) => setEditDocBio(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-white border border-stone-300 rounded text-xs"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingDocSlug(null)}
                            className="px-2.5 py-1 text-xs text-stone-600"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateDoctor(doc.slug, {
                                credentials: editDocCreds,
                                specialty: editDocSpec,
                                affiliation: editDocAffil,
                                bio: editDocBio,
                              });
                              setEditingDocSlug(null);
                            }}
                            className="px-3 py-1 text-xs font-medium text-white bg-[#064E3B] rounded"
                          >
                            Save Profile
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-stone-600">{doc.affiliation}</p>
                    )}

                    <div className="pt-2 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      {showAdvancedOptions ? (
                        <input
                          type="text"
                          value={regValue}
                          onChange={(e) =>
                            setRegInputs((prev) => ({ ...prev, [doc.slug]: e.target.value }))
                          }
                          aria-label={`Registration ID for ${doc.name}`}
                          placeholder="Medical Board Registration ID"
                          className="flex-1 px-3 py-1.5 bg-[#F4FBF8] border border-stone-300 rounded-lg text-xs font-mono"
                        />
                      ) : (
                        <span className="text-xs font-mono text-stone-500 truncate">
                          {doc.registrationId ? `Reg: ${doc.registrationId}` : 'Board credential ready'}
                        </span>
                      )}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/studio/doctor-qa?doctor=${encodeURIComponent(doc.slug)}`)
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#064E3B] bg-[#ECFDF5] border border-[#A7F3D0] hover:border-[#064E3B] rounded-lg whitespace-nowrap"
                        >
                          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Doctor Q&amp;A</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/doctor/${doc.slug}/qa`)}
                          aria-label={`Open public Q&A for ${doc.name}`}
                          className="p-1.5 text-stone-500 hover:text-[#064E3B] border border-stone-200 rounded-lg"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        {canVerifyDoctors && (
                          <button
                            type="button"
                            onClick={() => toggleDoctorVerified(doc.slug, regValue)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg whitespace-nowrap"
                          >
                            {doc.verified ? 'Revoke Verification' : 'Verify Credentials'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </StudioShell>
  );
}

