import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  Flag,
  Heart,
  Link2,
  MessageSquare,
  Printer,
  Send,
  ShieldCheck,
  Stethoscope,
  Type,
  X,
} from 'lucide-react';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { usePortal } from '../context/PortalContext';
import {
  canSessionModerateDoctorQa,
  computeDoctorQaStats,
  getDoctorForSession,
  getDoctorQaThreads,
} from '../utils/doctorQaLogic';
import {
  createPendingComment,
  getRelatedArticles,
  validateCommentInput,
  validateFeedbackInput,
} from '../utils/portalLogic';
import { buildArticleJsonLd, convertArticleToBlocks } from '../utils/studioLogic';
import {
  BlockArticleRenderer,
  extractTocFromBlocks,
} from '../components/BlockArticleRenderer';
import { ArticleThumbnail } from '../components/MedicalVisuals';

export function ArticlePage({ slug }: { slug: string }) {
  const {
    articles,
    publishedArticles,
    doctors,
    session,
    hasPermission,
    navigate,
    likedSlugs,
    toggleLike,
    getLikeCount,
    bookmarkedSlugs,
    toggleBookmark,
    getCommentsForArticle,
    addCommentToArticle,
    addDoctorReply,
    approveComment,
    getCommentCount,
    submitFeedback,
  } = usePortal();
  const { authUser } = useAuthNotifications();

  const article = publishedArticles.find((a) => a.slug === slug);

  const [activeToc, setActiveToc] = useState('');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [refsOpen, setRefsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fontScale, setFontScale] = useState<'normal' | 'large'>('normal');
  const [readProgress, setReadProgress] = useState(0);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportName, setReportName] = useState('');
  const [reportEmail, setReportEmail] = useState('');
  const [reportMsg, setReportMsg] = useState('');
  const [reportErrors, setReportErrors] = useState<Record<string, string>>({});
  const [reportSent, setReportSent] = useState(false);

  const [commentName, setCommentName] = useState('');
  const [commentQuestion, setCommentQuestion] = useState('');
  const [commentErrors, setCommentErrors] = useState<Record<string, string>>({});
  const [commentSubmitted, setCommentSubmitted] = useState(false);
  const [doctorReplyDrafts, setDoctorReplyDrafts] = useState<Record<string, string>>({});

  const relatedArticles = useMemo(
    () => (article ? getRelatedArticles(article, publishedArticles, 3) : []),
    [article, publishedArticles]
  );

  const blocks = useMemo(
    () => (article ? article.contentBlocks ?? convertArticleToBlocks(article) : []),
    [article]
  );

  const tocItems = useMemo(() => extractTocFromBlocks(blocks), [blocks]);

  useEffect(() => {
    setRefsOpen(false);
    setCommentSubmitted(false);
    setCommentErrors({});
    setActiveToc(tocItems[0]?.id ?? '');
  }, [slug, tocItems]);

  // Inject dynamic Schema.org JSON-LD (MedicalWebPage, Physician, BreadcrumbList, FAQPage)
  useEffect(() => {
    if (!article) return;
    const schemas = buildArticleJsonLd(
      {
        title: article.metaTitle || article.title,
        slug: article.slug,
        summary: article.metaDescription || article.summary,
        topicName: article.topicName,
        subTopicName: article.subTopicName,
        reviewerName: article.reviewerName,
        reviewerCredentials: article.reviewerCredentials,
        updatedIso: article.updatedIso,
      },
      blocks
    );

    const existingScript = document.getElementById('kumars-med-jsonld');
    const script =
      (existingScript as HTMLScriptElement | null) ?? document.createElement('script');
    script.id = 'kumars-med-jsonld';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schemas);
    if (!existingScript) {
      document.head.appendChild(script);
    }

    const metaDescEl = document.querySelector('meta[name="description"]');
    if (metaDescEl && (article.metaDescription || article.summary)) {
      metaDescEl.setAttribute(
        'content',
        article.metaDescription || article.summary
      );
    }

    return () => {
      const el = document.getElementById('kumars-med-jsonld');
      if (el) el.remove();
    };
  }, [article, blocks]);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable > 0) {
        const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / scrollable) * 100)));
        setReadProgress(pct);
      } else {
        setReadProgress(0);
      }

      if (tocItems.length > 0) {
        for (const item of [...tocItems].reverse()) {
          const el = document.getElementById(item.id);
          if (el) {
            const rect = el.getBoundingClientRect();
            if (rect.top <= 160) {
              setActiveToc(item.id);
              break;
            }
          }
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [tocItems]);

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="text-3xl font-editorial font-medium text-stone-900">
          Guide not found
        </h1>
        <p className="mt-2 text-stone-600">
          We could not find the medical guide you requested.
        </p>
        <button
          type="button"
          onClick={() => navigate('/explore')}
          className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#064E3B] rounded-lg"
        >
          Browse All Guides
        </button>
      </div>
    );
  }

  const isLiked = Boolean(likedSlugs[article.slug]);
  const isBookmarked = Boolean(bookmarkedSlugs[article.slug]);
  const likeCount = getLikeCount(article.slug, article.likes);
  const commentCount = getCommentCount(article.slug, article.commentCount);
  const threadComments = getCommentsForArticle(article.slug, article.comments);

  const reviewerDoctor = doctors.find((d) => d.slug === article.reviewerSlug);
  const activeSessionDoctor = getDoctorForSession(doctors, session, authUser);
  const canReplyOnArticle =
    canSessionModerateDoctorQa({
      doctorSlug: article.reviewerSlug,
      session,
      doctors,
      hasPermission,
      authUser,
    }) ||
    (article.authorSlug
      ? canSessionModerateDoctorQa({
          doctorSlug: article.authorSlug,
          session,
          doctors,
          hasPermission,
          authUser,
        })
      : false);
  const replyingDoctor =
    activeSessionDoctor ?? reviewerDoctor ?? doctors[0];
  const visibleCommentsForViewer = canReplyOnArticle
    ? article.comments
    : threadComments;
  const reviewerQaStats = reviewerDoctor
    ? computeDoctorQaStats(
        getDoctorQaThreads(articles, reviewerDoctor, { includePending: canReplyOnArticle })
      )
    : null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // ignore clipboard errors in headless environments
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: article.title,
          text: `${article.title} — Reviewed by ${article.reviewerName}`,
          url: window.location.href,
        });
        return;
      } catch {
        // user cancelled or unsupported context -> fall back to copy
      }
    }
    await handleCopyLink();
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCommentInput(commentName, commentQuestion);
    if (!check.valid) {
      setCommentErrors(check.errors);
      return;
    }
    setCommentErrors({});
    const item = createPendingComment(commentName, commentQuestion);
    addCommentToArticle(article.slug, item);
    setCommentName('');
    setCommentQuestion('');
    setCommentSubmitted(true);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateFeedbackInput(reportName, reportEmail, reportMsg);
    if (!check.valid) {
      setReportErrors(check.errors);
      return;
    }
    setReportErrors({});
    submitFeedback({
      name: reportName,
      email: reportEmail,
      message: reportMsg,
      articleSlug: article.slug,
      articleTitle: article.title,
    });
    setReportName('');
    setReportEmail('');
    setReportMsg('');
    setReportSent(true);
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-6 sm:py-12">
      {/* Ultra-slim Reading Progress Indicator */}
      <div
        aria-hidden="true"
        className="fixed top-[52px] md:top-16 left-0 right-0 h-[2px] z-20 bg-transparent pointer-events-none print:hidden"
      >
        <div
          className="h-full bg-[#064E3B] transition-[width] duration-75"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[200px_minmax(600px,700px)_150px] gap-8 justify-between items-start">
        {/* Left Zone: Sticky Dynamic Table of Contents (Desktop) */}
        <aside className="hidden lg:block sticky top-24">
          {tocItems.length > 0 && (
            <nav aria-label="Article outline">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-3">
                On this page
              </p>
              <ul className="space-y-2 border-l border-stone-200 pl-3">
                {tocItems.map((item) => {
                  const active = activeToc === item.id;
                  return (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          document
                            .getElementById(item.id)
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className={`block text-xs py-0.5 transition-colors ${
                          active
                            ? 'text-[#064E3B] font-semibold'
                            : 'text-stone-500 hover:text-stone-900'
                        }`}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
        </aside>

        {/* Center Zone: Single-Column Reading Flow */}
        <article className="w-full max-w-[700px] mx-auto break-words">
          {/* Tablet & Mobile Collapsible Table of Contents Dropdown */}
          {tocItems.length > 0 && (
            <div className="lg:hidden mb-5 border border-stone-200 rounded-xl bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => setMobileTocOpen((prev) => !prev)}
                aria-expanded={mobileTocOpen}
                className="w-full px-4 py-3 min-h-[48px] flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-stone-700"
              >
                <span className="truncate text-left">
                  On this page ·{' '}
                  <span className="text-[#064E3B] normal-case font-medium">
                    {tocItems.find((t) => t.id === activeToc)?.label ?? tocItems[0]?.label}
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-stone-500 transition-transform shrink-0 ${
                    mobileTocOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {mobileTocOpen && (
                <nav
                  aria-label="Mobile article outline"
                  className="px-3 pb-3 pt-1.5 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-2 gap-1.5"
                >
                  {tocItems.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setMobileTocOpen(false);
                        document
                          .getElementById(item.id)
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className={`px-3 py-2.5 min-h-[44px] flex items-center rounded-lg text-xs transition-colors ${
                        activeToc === item.id
                          ? 'bg-[#064E3B]/10 text-[#064E3B] font-semibold'
                          : 'text-stone-600 hover:bg-stone-100'
                      }`}
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
              )}
            </div>
          )}

          {/* Breadcrumb & Trust Header */}
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-stone-500 flex flex-wrap items-center gap-1.5"
          >
            <a
              href="/topics"
              onClick={(e) => {
                e.preventDefault();
                navigate('/topics');
              }}
              className="hover:text-[#064E3B]"
            >
              Topics
            </a>
            <span aria-hidden="true">›</span>
            <a
              href={`/explore?topic=${article.topicSlug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/explore?topic=${article.topicSlug}`);
              }}
              className="hover:text-[#064E3B]"
            >
              {article.topicName}
            </a>
            <span aria-hidden="true">›</span>
            <a
              href={`/explore?topic=${article.topicSlug}&sub=${article.subTopicSlug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(
                  `/explore?topic=${article.topicSlug}&sub=${article.subTopicSlug}`
                );
              }}
              className="text-stone-800 font-medium hover:text-[#064E3B]"
            >
              {article.subTopicName}
            </a>
          </nav>

          <h1 className="mt-3 text-3xl sm:text-4xl font-editorial font-medium text-stone-900 leading-tight text-balance">
            {article.title}
          </h1>

          {/* Compact Medical Trust Row + Reading Comfort Controls */}
          <div className="mt-4 py-3 border-y border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-stone-600">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-y-1.5 gap-x-2.5">
              <span>Written by {article.authorName}</span>
              <span className="hidden sm:inline text-stone-300" aria-hidden="true">·</span>
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
                <span>Medically Reviewed by</span>
                <a
                  href={`/doctor/${article.reviewerSlug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/doctor/${article.reviewerSlug}`);
                  }}
                  className="font-semibold text-stone-900 hover:text-[#064E3B] underline decoration-stone-300 underline-offset-2"
                >
                  {article.reviewerName}, {article.reviewerCredentials}
                </a>
              </span>
              <span className="hidden sm:inline text-stone-300" aria-hidden="true">·</span>
              <span className="text-stone-500">
                Updated {article.updatedAt} · {article.readMinutes} min read
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0 print:hidden">
              <button
                type="button"
                onClick={() =>
                  setFontScale((prev) => (prev === 'normal' ? 'large' : 'normal'))
                }
                aria-pressed={fontScale === 'large'}
                aria-label="Toggle larger reading text size"
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-[36px] sm:py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  fontScale === 'large'
                    ? 'bg-[#064E3B] text-white border-[#064E3B]'
                    : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
                }`}
              >
                <Type className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{fontScale === 'large' ? 'Text: Large' : 'A- / A+'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                aria-label="Print or save guide as PDF"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-w-[44px] min-h-[44px] sm:min-h-[36px] sm:py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:border-stone-300"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Print</span>
              </button>
            </div>
          </div>

          {/* Mobile Inline Action Bar (Clears Bottom Navigation cleanly) */}
          <div className="lg:hidden mt-3 grid grid-cols-4 gap-2 print:hidden">
            <button
              type="button"
              onClick={() => toggleLike(article.slug)}
              aria-pressed={isLiked}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl border text-xs font-medium transition-colors ${
                isLiked
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#9A3412]'
                  : 'bg-white border-stone-200 text-stone-700'
              }`}
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#9A3412] text-[#9A3412]' : ''}`} aria-hidden="true" />
              <span className="tabular-nums">{likeCount}</span>
            </button>
            <button
              type="button"
              onClick={() => toggleBookmark(article.slug)}
              aria-pressed={isBookmarked}
              className={`min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl border text-xs font-medium transition-colors ${
                isBookmarked
                  ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#064E3B]'
                  : 'bg-white border-stone-200 text-stone-700'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-[#064E3B] text-[#064E3B]' : ''}`} aria-hidden="true" />
              <span>{isBookmarked ? 'Saved' : 'Save'}</span>
            </button>
            <a
              href="#section-comments"
              onClick={(e) => {
                e.preventDefault();
                document
                  .getElementById('section-comments')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl bg-white border border-stone-200 text-xs font-medium text-stone-700"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span className="tabular-nums">{commentCount}</span>
            </a>
            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-2 rounded-xl bg-white border border-stone-200 text-xs font-medium text-stone-700"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
              ) : (
                <Link2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied' : 'Share'}</span>
            </button>
          </div>

          {/* Dynamic 7-Block Medical Article Renderer */}
          <div className="mt-7">
            <BlockArticleRenderer blocks={blocks} fontScale={fontScale} />
          </div>

          {/* Collapsible References Accordion */}
          <section className="mt-10 border border-stone-200 rounded-xl bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setRefsOpen((prev) => !prev)}
              aria-expanded={refsOpen}
              className="w-full px-5 py-4 min-h-[48px] flex items-center justify-between text-left hover:bg-stone-50 transition-colors"
            >
              <span className="text-sm font-semibold text-stone-900">
                View Clinical Sources ({article.references.length})
              </span>
              <ChevronDown
                className={`w-4 h-4 text-stone-500 transition-transform ${
                  refsOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {refsOpen && (
              <ol className="px-5 pb-5 pt-2 border-t border-stone-100 space-y-2.5 text-xs sm:text-sm text-stone-600 list-decimal pl-9">
                {article.references.map((ref) => (
                  <li key={ref.id} className="leading-relaxed">
                    <span>{ref.citation}</span>{' '}
                    <span className="italic text-stone-500">
                      {ref.source} ({ref.year}).
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* Mobile Clinical Correction Trigger */}
          <div className="lg:hidden mt-4 flex justify-end print:hidden">
            <button
              type="button"
              onClick={() => {
                setReportSent(false);
                setReportErrors({});
                setReportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl bg-white border border-stone-200 text-xs font-medium text-stone-600 hover:border-[#9A3412] hover:text-[#9A3412] transition-colors"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Report Clinical Inaccuracy</span>
            </button>
          </div>

          {/* Bottom Discussion Section (Safe Q&A) */}
          <section
            id="section-comments"
            className="mt-12 pt-10 border-t border-stone-200 scroll-mt-24"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-editorial font-medium text-stone-900">
                  Reader Questions &amp; Doctor Answers ({commentCount})
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  Reviewed by {article.reviewerName} and our medical team before publishing. Please do
                  not share personal identifiers or urgent emergencies here.
                </p>
              </div>
              <a
                href={`/doctor/${article.reviewerSlug}/qa`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/doctor/${article.reviewerSlug}/qa`);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] hover:border-[#064E3B] text-xs font-semibold text-[#064E3B] transition-colors shrink-0 self-start sm:self-auto"
              >
                <Stethoscope className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {article.reviewerName}’s Q&amp;A
                  {reviewerQaStats ? ` (${reviewerQaStats.totalQuestions})` : ''}
                </span>
              </a>
            </div>

            {/* Minimal 2-Field Comment Form */}
            <form
              onSubmit={handleCommentSubmit}
              noValidate
              className="mt-5 bg-white border border-stone-200 rounded-xl p-5 space-y-4"
            >
              <div>
                <label
                  htmlFor="qa-name"
                  className="block text-xs font-semibold text-stone-700 mb-1"
                >
                  Your Name
                </label>
                <input
                  id="qa-name"
                  type="text"
                  value={commentName}
                  onChange={(e) => setCommentName(e.target.value)}
                  placeholder="First name or initials"
                  className="w-full px-3.5 py-2.5 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-sm text-stone-900 focus:outline-none focus:border-[#064E3B]"
                />
                {commentErrors.name && (
                  <p className="mt-1 text-xs text-[#991B1B]" role="alert">
                    {commentErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="qa-question"
                  className="block text-xs font-semibold text-stone-700 mb-1"
                >
                  Your Question or Comment
                </label>
                <textarea
                  id="qa-question"
                  rows={3}
                  value={commentQuestion}
                  onChange={(e) => setCommentQuestion(e.target.value)}
                  placeholder="Ask a general question about this condition or diagram..."
                  className="w-full px-3.5 py-2.5 bg-[#F4FBF8] border border-stone-300 rounded-lg text-base sm:text-sm text-stone-900 focus:outline-none focus:border-[#064E3B]"
                />
                {commentErrors.question && (
                  <p className="mt-1 text-xs text-[#991B1B]" role="alert">
                    {commentErrors.question}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-stone-500">
                  Reviewed by our medical team before publishing.
                </span>
                <button
                  type="submit"
                  className="px-4 py-2.5 min-h-[44px] sm:min-h-0 sm:py-2 text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg transition-colors"
                >
                  Submit Question
                </button>
              </div>

              {commentSubmitted && (
                <div
                  role="status"
                  className="px-3.5 py-2.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46]"
                >
                  Thank you—your question has been submitted and is queued for medical team
                  review.
                </div>
              )}
            </form>

            {/* Thread */}
            <div className="mt-6 space-y-4">
              {visibleCommentsForViewer.length === 0 ? (
                <p className="text-sm text-stone-500">
                  No published questions yet. Ask the first question above.
                </p>
              ) : (
                visibleCommentsForViewer.map((item) => {
                  const replyDraft = doctorReplyDrafts[item.id] ?? '';
                  return (
                    <div
                      key={item.id}
                      className={`bg-white border rounded-xl p-5 ${
                        item.status === 'pending'
                          ? 'border-[#FDE68A]'
                          : 'border-stone-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                        <span className="font-semibold text-stone-900">
                          {item.authorName}
                        </span>
                        <div className="flex items-center gap-2">
                          {item.status === 'pending' && (
                            <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] font-medium">
                              Pending Medical Review
                            </span>
                          )}
                          <span>{item.createdAt}</span>
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-stone-700 leading-relaxed">
                        {item.question}
                      </p>

                      {item.replies.map((reply) => (
                        <div
                          key={reply.id}
                          className="mt-4 ml-4 sm:ml-6 pl-4 border-l border-stone-200 pt-1"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <ShieldCheck
                              className="w-3.5 h-3.5 text-[#064E3B]"
                              aria-hidden="true"
                            />
                            <a
                              href={`/doctor/${reply.doctorSlug}/qa`}
                              onClick={(e) => {
                                e.preventDefault();
                                if (reply.doctorSlug) navigate(`/doctor/${reply.doctorSlug}/qa`);
                              }}
                              className="font-semibold text-stone-900 hover:text-[#064E3B]"
                            >
                              {reply.authorName}
                            </a>
                            <span className="text-[#064E3B] font-medium">
                              Verified Doctor
                            </span>
                            <span className="text-stone-400">· {reply.createdAt}</span>
                          </div>
                          <p className="mt-1.5 text-sm text-stone-700 leading-relaxed">
                            {reply.body}
                          </p>
                        </div>
                      ))}

                      {canReplyOnArticle && replyingDoctor && (
                        <div className="mt-4 pt-3 border-t border-stone-100 flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={replyDraft}
                            onChange={(e) =>
                              setDoctorReplyDrafts((prev) => ({
                                ...prev,
                                [item.id]: e.target.value,
                              }))
                            }
                            aria-label={`Reply to ${item.authorName} as ${replyingDoctor.name}`}
                            placeholder={`Reply as ${replyingDoctor.name}...`}
                            className="flex-1 px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-xs text-stone-900 focus:outline-none focus:border-[#064E3B]"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={!replyDraft.trim()}
                              aria-label={
                                item.status === 'pending'
                                  ? `Approve and reply to ${item.authorName} as ${replyingDoctor.name}`
                                  : `Reply to ${item.authorName} as ${replyingDoctor.name}`
                              }
                              onClick={() => {
                                addDoctorReply(
                                  article.slug,
                                  item.id,
                                  replyDraft,
                                  replyingDoctor.slug
                                );
                                setDoctorReplyDrafts((prev) => ({ ...prev, [item.id]: '' }));
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg disabled:opacity-40 whitespace-nowrap"
                            >
                              <Send className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {item.status === 'pending'
                                  ? `Approve & Reply`
                                  : `Reply as Doctor`}
                              </span>
                            </button>
                            {item.status === 'pending' && (
                              <button
                                type="button"
                                aria-label={`Approve ${item.authorName}'s question`}
                                onClick={() => approveComment(article.slug, item.id)}
                                className="px-2.5 py-2 text-xs font-medium text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg whitespace-nowrap"
                              >
                                Approve
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Related Visual Guides */}
          {relatedArticles.length > 0 && (
            <section className="mt-12 pt-10 border-t border-stone-200">
              <div className="flex items-baseline justify-between gap-4 mb-5">
                <h2 className="text-xl font-editorial font-medium text-stone-900">
                  Related Visual Guides
                </h2>
                <button
                  type="button"
                  onClick={() => navigate(`/explore?topic=${article.topicSlug}`)}
                  className="py-2 min-h-[44px] text-xs font-medium text-[#064E3B] hover:underline whitespace-nowrap shrink-0"
                >
                  More in {article.topicName} →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {relatedArticles.map((rel) => (
                  <a
                    key={rel.slug}
                    href={`/article/${rel.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/article/${rel.slug}`);
                    }}
                    className="group bg-white border border-stone-200 rounded-xl overflow-hidden hover:border-[#064E3B]/60 transition-colors flex flex-col"
                  >
                    <div className="aspect-[4/3] w-full bg-[#ECFDF5] border-b border-stone-100 p-1.5">
                      <ArticleThumbnail article={rel} className="w-full h-full rounded" />
                    </div>
                    <div className="p-3.5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-[11px] font-medium text-[#064E3B]">
                          {rel.subTopicName}
                        </div>
                        <h3 className="mt-1 text-sm font-editorial font-medium text-stone-900 line-clamp-2 group-hover:text-[#064E3B]">
                          {rel.title}
                        </h3>
                      </div>
                      <div className="mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500 truncate">
                        Reviewed by {rel.reviewerName}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Right Zone: Desktop Compact Action Rail */}
        <aside className="hidden lg:flex flex-col gap-2.5 sticky top-24 print:hidden">
          <button
            type="button"
            onClick={() => toggleLike(article.slug)}
            aria-pressed={isLiked}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
              isLiked
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#9A3412]'
                : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Heart
                className={`w-4 h-4 ${isLiked ? 'fill-[#9A3412] text-[#9A3412]' : ''}`}
                aria-hidden="true"
              />
              <span>Helpful</span>
            </span>
            <span className="tabular-nums font-semibold">{likeCount}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleBookmark(article.slug)}
            aria-pressed={isBookmarked}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
              isBookmarked
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#064E3B]'
                : 'bg-white border-stone-200 text-stone-700 hover:border-stone-300'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Bookmark
                className={`w-4 h-4 ${isBookmarked ? 'fill-[#064E3B] text-[#064E3B]' : ''}`}
                aria-hidden="true"
              />
              <span>{isBookmarked ? 'Saved' : 'Save Guide'}</span>
            </span>
          </button>

          <a
            href="#section-comments"
            onClick={(e) => {
              e.preventDefault();
              document
                .getElementById('section-comments')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-xs font-medium text-stone-700 hover:border-stone-300 transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>Q&A</span>
            </span>
            <span className="tabular-nums font-semibold">{commentCount}</span>
          </a>

          <button
            type="button"
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-xs font-medium text-stone-700 hover:border-stone-300 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                <span className="text-[#064E3B]">Link copied</span>
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4" aria-hidden="true" />
                <span>Copy Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setReportSent(false);
              setReportErrors({});
              setReportOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-xs font-medium text-stone-600 hover:border-[#9A3412] hover:text-[#9A3412] transition-colors"
          >
            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Report Inaccuracy</span>
          </button>
        </aside>
      </div>

      {/* Report Clinical Inaccuracy Modal (Android Bottom Sheet on Mobile) */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Report medical inaccuracy"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReportOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-[#F4FBF8] border border-stone-200 rounded-t-3xl sm:rounded-2xl shadow-2xl p-6 pb-safe space-y-4 animate-sheet-up sm:animate-none">
            <div className="sm:hidden w-10 h-1 bg-stone-300 rounded-full mx-auto -mt-2" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-editorial font-medium text-stone-900">
                  Report Clinical Correction
                </h3>
                <p className="text-xs text-stone-600 mt-0.5 line-clamp-1">
                  Guide: {article.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close report dialog"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reportSent ? (
              <div className="space-y-4">
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46]"
                >
                  Thank you. Your clinical correction note has been logged in our editorial
                  review inbox.
                </div>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="w-full py-2.5 min-h-[44px] text-xs font-semibold text-white bg-[#064E3B] rounded-lg"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} noValidate className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={reportName}
                    onChange={(e) => setReportName(e.target.value)}
                    placeholder="Reader or clinician name"
                    className="w-full px-3 py-2.5 sm:py-2 bg-white border border-stone-300 rounded-lg text-base sm:text-sm"
                  />
                  {reportErrors.name && (
                    <p className="mt-1 text-xs text-[#991B1B]" role="alert">
                      {reportErrors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={reportEmail}
                    onChange={(e) => setReportEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2.5 sm:py-2 bg-white border border-stone-300 rounded-lg text-base sm:text-sm"
                  />
                  {reportErrors.email && (
                    <p className="mt-1 text-xs text-[#991B1B]" role="alert">
                      {reportErrors.email}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    What should our medical board review?
                  </label>
                  <textarea
                    rows={3}
                    value={reportMsg}
                    onChange={(e) => setReportMsg(e.target.value)}
                    placeholder="Cite pin number, figure, or guideline threshold..."
                    className="w-full px-3 py-2.5 sm:py-2 bg-white border border-stone-300 rounded-lg text-base sm:text-sm"
                  />
                  {reportErrors.message && (
                    <p className="mt-1 text-xs text-[#991B1B]" role="alert">
                      {reportErrors.message}
                    </p>
                  )}
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="px-3.5 py-2.5 min-h-[44px] sm:min-h-0 sm:py-2 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2.5 min-h-[44px] sm:min-h-0 sm:py-2 text-xs font-semibold text-white bg-[#9A3412] rounded-lg"
                  >
                    Send to Editorial Desk
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {copied && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-6 right-4 sm:right-6 z-50 px-4 py-2.5 rounded-lg bg-stone-900 text-white text-xs font-medium shadow-lg flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
          <span>Link copied to clipboard</span>
        </div>
      )}
    </div>
  );
}
