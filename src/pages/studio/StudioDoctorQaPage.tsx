import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, ExternalLink, MessageSquare, SlidersHorizontal } from 'lucide-react';
import { useAuthNotifications } from '../../context/AuthNotificationsContext';
import { usePortal } from '../../context/PortalContext';
import {
  computeDoctorQaStats,
  getDoctorForSession,
  getDoctorQaThreads,
} from '../../utils/doctorQaLogic';
import { isPrivilegedAdminRole } from '../../utils/studioLogic';
import { DoctorQaSection } from '../../components/DoctorQaSection';
import { DoctorAvatar } from '../../components/MedicalVisuals';
import { StudioShell } from '../../components/StudioShell';

export function StudioDoctorQaPage() {
  const { articles, doctors, session, search, navigate } = usePortal();
  const { authUser } = useAuthNotifications();

  const isPrivileged = isPrivilegedAdminRole(authUser?.roleId || session.roleId);
  const activeDoctor = useMemo(
    () => getDoctorForSession(doctors, session, authUser),
    [doctors, session, authUser]
  );

  const requestedSlug = useMemo(() => {
    const params = new URLSearchParams(search);
    return params.get('doctor') || '';
  }, [search]);

  const [selectedSlug, setSelectedSlug] = useState<string>(() => {
    if (requestedSlug && doctors.some((d) => d.slug === requestedSlug)) {
      return requestedSlug;
    }
    return activeDoctor?.slug ?? doctors[0]?.slug ?? '';
  });
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [copiedQaLink, setCopiedQaLink] = useState(false);

  useEffect(() => {
    if (requestedSlug && doctors.some((d) => d.slug === requestedSlug)) {
      setSelectedSlug(requestedSlug);
    } else if (!isPrivileged && activeDoctor) {
      setSelectedSlug(activeDoctor.slug);
    } else if (activeDoctor && !requestedSlug) {
      setSelectedSlug(activeDoctor.slug);
    }
  }, [requestedSlug, doctors, isPrivileged, activeDoctor]);

  const selectedDoctor = useMemo(() => {
    if (!isPrivileged && activeDoctor) return activeDoctor;
    return doctors.find((d) => d.slug === selectedSlug) ?? activeDoctor ?? doctors[0];
  }, [isPrivileged, activeDoctor, doctors, selectedSlug]);

  if (!selectedDoctor) {
    return (
      <StudioShell
        title="Doctor Q&A Desk"
        subtitle="No Medical Board physician profile found"
      >
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-sm text-stone-600">
          Add a physician profile in Q&amp;A &amp; Doctors to manage per-doctor Q&amp;A threads.
        </div>
      </StudioShell>
    );
  }

  return (
    <StudioShell
      title={isPrivileged ? 'Doctor Q&A Desks' : `${selectedDoctor.name} — Q&A Desk`}
      subtitle={
        isPrivileged
          ? 'Select any Medical Board physician to review and reply to reader comments from their articles'
          : 'Reply directly to reader questions from articles you reviewed or authored'
      }
      actions={
        <button
          type="button"
          onClick={() => navigate(`/doctor/${selectedDoctor.slug}/qa`)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#064E3B] bg-white border border-[#064E3B]/30 hover:border-[#064E3B] rounded-lg transition-colors whitespace-nowrap"
        >
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
          <span>Public Q&amp;A Page</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* Doctor Selector Strip (All doctors for Admins; personal card for individual doctor) */}
        {isPrivileged ? (
          <section aria-label="Select physician Q&A desk" className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Medical Board Q&amp;A Desks ({doctors.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {doctors.map((doc) => {
                const threads = getDoctorQaThreads(articles, doc, { includePending: true });
                const stats = computeDoctorQaStats(threads);
                const active = doc.slug === selectedDoctor.slug;
                return (
                  <button
                    key={doc.slug}
                    type="button"
                    onClick={() => setSelectedSlug(doc.slug)}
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
                      <div className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[#064E3B] tabular-nums">
                        <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{stats.totalQuestions}</span>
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
          </section>
        ) : null}

        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <button
            type="button"
            aria-expanded={showAdvancedOptions}
            onClick={() => setShowAdvancedOptions((v) => !v)}
            className="w-full px-5 py-3 min-h-[44px] flex items-center justify-between gap-3 text-left hover:bg-[#F4FBF8] transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-stone-900">
              <SlidersHorizontal className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
              <span>Advanced Options</span>
              <span className="text-xs font-normal text-stone-500 hidden sm:inline">
                · Public Q&amp;A link &amp; physician thread metrics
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

          {showAdvancedOptions && (() => {
            const selectedStats = computeDoctorQaStats(
              getDoctorQaThreads(articles, selectedDoctor, { includePending: true })
            );
            const publicQaUrl =
              typeof window !== 'undefined'
                ? `${window.location.origin}/doctor/${selectedDoctor.slug}/qa`
                : `/doctor/${selectedDoctor.slug}/qa`;
            return (
              <div className="px-5 py-3.5 border-t border-stone-100 bg-[#F4FBF8]/60 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-4 text-stone-700 font-mono tabular-nums">
                  <span>Total: {selectedStats.totalQuestions}</span>
                  <span className="text-[#065F46]">Answered: {selectedStats.answeredCount}</span>
                  <span className="text-[#9A3412]">Awaiting: {selectedStats.needsReplyCount}</span>
                  <span>Pending: {selectedStats.pendingCount}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator !== 'undefined' && navigator.clipboard) {
                      void navigator.clipboard.writeText(publicQaUrl);
                    }
                    setCopiedQaLink(true);
                    window.setTimeout(() => setCopiedQaLink(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:border-[#064E3B] text-xs font-medium text-stone-800 whitespace-nowrap"
                >
                  {copiedQaLink ? (
                    <Check className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                  )}
                  <span>{copiedQaLink ? 'Copied Public Q&A URL' : 'Copy Public Q&A Link'}</span>
                </button>
              </div>
            );
          })()}
        </div>

        <DoctorQaSection doctor={selectedDoctor} mode="studio" />
      </div>
    </StudioShell>
  );
}
