import React, { useEffect, useMemo, useState } from 'react';
import { Award, Building2, Heart, MessageSquare, ShieldCheck } from 'lucide-react';
import { useAuthNotifications } from '../context/AuthNotificationsContext';
import { usePortal } from '../context/PortalContext';
import {
  canSessionModerateDoctorQa,
  computeDoctorQaStats,
  getDoctorQaThreads,
} from '../utils/doctorQaLogic';
import { ArticleCardHorizontal } from '../components/ArticleCardHorizontal';
import { DoctorQaSection } from '../components/DoctorQaSection';
import { DoctorAvatar } from '../components/MedicalVisuals';

export function DoctorProfilePage({
  slug,
  initialTab,
}: {
  slug: string;
  initialTab?: 'reviewed' | 'written' | 'qa';
}) {
  const {
    navigate,
    hash,
    articles,
    doctors,
    publishedArticles,
    session,
    hasPermission,
  } = usePortal();
  const { authUser } = useAuthNotifications();

  const resolvedInitialTab: 'reviewed' | 'written' | 'qa' =
    initialTab ?? (hash === '#qa' ? 'qa' : 'reviewed');
  const [activeTab, setActiveTab] = useState<'reviewed' | 'written' | 'qa'>(
    resolvedInitialTab
  );

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    } else if (hash === '#qa') {
      setActiveTab('qa');
    }
  }, [initialTab, hash, slug]);

  const doctor = doctors.find((d) => d.slug === slug);

  const canReplyAsDoctor = useMemo(() => {
    if (!doctor) return false;
    return canSessionModerateDoctorQa({
      doctorSlug: doctor.slug,
      session,
      doctors,
      hasPermission,
      authUser,
    });
  }, [doctor, session, doctors, hasPermission, authUser]);

  const qaStats = useMemo(() => {
    if (!doctor) {
      return { totalQuestions: 0, pendingCount: 0, needsReplyCount: 0, answeredCount: 0 };
    }
    const threads = getDoctorQaThreads(articles, doctor, {
      includePending: canReplyAsDoctor,
    });
    return computeDoctorQaStats(threads);
  }, [articles, doctor, canReplyAsDoctor]);

  if (!doctor) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="text-3xl font-editorial font-medium text-stone-900">
          Doctor profile not found
        </h1>
        <p className="mt-2 text-stone-600">
          Explore our editorial medical board on the About page.
        </p>
        <button
          type="button"
          onClick={() => navigate('/about')}
          className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#064E3B] rounded-lg"
        >
          Meet Our Medical Board
        </button>
      </div>
    );
  }

  const reviewedArticles = publishedArticles.filter(
    (a) => a.reviewerSlug === doctor.slug
  );
  const writtenArticles = publishedArticles.filter(
    (a) => a.authorSlug === doctor.slug
  );

  const visibleArticles =
    activeTab === 'reviewed' ? reviewedArticles : writtenArticles;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      {/* Compact Profile Header */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row gap-6 items-start">
          <DoctorAvatar doctor={doctor} sizeClass="w-24 h-24 sm:w-28 sm:h-28" />

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="text-2xl sm:text-3xl font-editorial font-medium text-stone-900">
                  {doctor.name}
                </h1>
                <span className="text-sm font-mono font-medium text-stone-600">
                  {doctor.credentials}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('qa');
                  navigate(`/doctor/${doctor.slug}/qa`);
                  window.setTimeout(() => {
                    document
                      .getElementById('doctor-qa-desk')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 50);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] hover:border-[#064E3B] text-xs font-semibold text-[#064E3B] transition-colors shrink-0"
              >
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Doctor Q&amp;A ({qaStats.totalQuestions})
                </span>
              </button>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-600">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#064E3B]">
                <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{doctor.specialty}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-stone-400 shrink-0" aria-hidden="true" />
                <span>{doctor.affiliation}</span>
              </span>
            </div>

            <p className="mt-4 text-sm sm:text-base text-stone-700 leading-relaxed">
              {doctor.bio}
            </p>

            {/* Quick Stat Metrics (Unboxed typographic row) */}
            <div className="mt-5 pt-4 border-t border-stone-100 flex flex-wrap items-center gap-6 text-xs sm:text-sm text-stone-700 tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                <span>{doctor.reviewedCount} Articles Reviewed</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <MessageSquare className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                <span>
                  {qaStats.answeredCount} Q&amp;A Answered
                  {qaStats.needsReplyCount > 0 ? ` · ${qaStats.needsReplyCount} awaiting` : ''}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Heart className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
                <span>{doctor.helpfulLikes.toLocaleString()} Helpful Likes</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Contributed Articles & Doctor Q&A Tabs */}
      <section className="mt-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl font-editorial font-medium text-stone-900">
            {activeTab === 'qa'
              ? `Q&A with ${doctor.name}`
              : 'Contributed Medical Guides'}
          </h2>

          <div
            className="inline-flex flex-wrap items-center p-1 bg-[#ECFDF5] rounded-lg self-start gap-1"
            role="tablist"
            aria-label="Filter doctor contributions and Q&A"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reviewed'}
              onClick={() => {
                setActiveTab('reviewed');
                if (initialTab === 'qa') navigate(`/doctor/${doctor.slug}`);
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'reviewed'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Medically Reviewed ({reviewedArticles.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'written'}
              onClick={() => {
                setActiveTab('written');
                if (initialTab === 'qa') navigate(`/doctor/${doctor.slug}`);
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'written'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Written By ({writtenArticles.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'qa'}
              onClick={() => {
                setActiveTab('qa');
                navigate(`/doctor/${doctor.slug}/qa`);
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'qa'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Doctor Q&amp;A ({qaStats.totalQuestions})
            </button>
          </div>
        </div>

        {activeTab === 'qa' ? (
          <DoctorQaSection doctor={doctor} mode="public" />
        ) : visibleArticles.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl p-8 text-center">
            <p className="text-sm text-stone-600">
              {doctor.name} serves primarily as a peer clinical reviewer for guides authored
              by our medical writing team.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('reviewed')}
              className="mt-3 text-sm font-medium text-[#064E3B] hover:underline"
            >
              View Medically Reviewed Guides
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleArticles.map((article) => (
              <ArticleCardHorizontal key={article.slug} article={article} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
