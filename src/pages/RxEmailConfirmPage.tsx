import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  MailCheck,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import type { EmailActionPreview, RxRejectionReason } from '../types/rx';
import { BrandWordmark } from '../components/BrandLogo';

const REASONS: RxRejectionReason[] = [
  'TrxID not found',
  'Partial amount sent',
  'Sender number mismatch',
];

export function RxEmailConfirmPage({ token }: { token: string }) {
  const { navigate, search } = usePortal();
  const params = new URLSearchParams(search);
  const code = params.get('code') || '';

  const [preview, setPreview] = useState<EmailActionPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [showRejectPicker, setShowRejectPicker] = useState(false);
  const [rejectReason, setRejectReason] = useState<RxRejectionReason>('TrxID not found');

  const fetchPreview = useCallback(async () => {
    if (!code) {
      setError('Missing verification security code in the email link.');
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(
        `/api/rx/${encodeURIComponent(token)}/email-action?code=${encodeURIComponent(code)}`
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not validate this confirmation link.');
        setPreview(null);
        return;
      }
      setPreview(data as EmailActionPreview);
      setError(null);
    } catch {
      setError('Network error while checking payment confirmation link.');
    } finally {
      setLoading(false);
    }
  }, [token, code]);

  useEffect(() => {
    setLoading(true);
    fetchPreview();
  }, [fetchPreview]);

  const handleConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/rx/${encodeURIComponent(token)}/email-action/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not confirm payment.');
        return;
      }
      setPreview(data as EmailActionPreview);
      setShowRejectPicker(false);
      setActionMessage(
        data.alreadyConfirmed
          ? 'This prescription was already confirmed and unlocked for the patient.'
          : 'Payment accepted and prescription unlocked! The patient link unlocks automatically.'
      );
    } catch {
      setError('Network error while confirming payment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/rx/${encodeURIComponent(token)}/email-action/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, reason: rejectReason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not reject payment.');
        return;
      }
      setPreview(data as EmailActionPreview);
      setShowRejectPicker(false);
      setActionMessage(
        `Rejected TrxID (${rejectReason}). The patient form has been reset so they can resubmit.`
      );
    } catch {
      setError('Network error while rejecting payment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4FBF8] text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="whitespace-nowrap shrink-0"
          >
            <BrandWordmark size="sm" />
          </a>

          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#064E3B] bg-[#ECFDF5] px-2.5 py-1 rounded-lg">
            <MailCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Direct Doctor Email Action</span>
          </span>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {loading && (
          <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-sm text-stone-600">
            Validating secure doctor confirmation link...
          </div>
        )}

        {!loading && error && !preview && (
          <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] text-[#991B1B] flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-editorial font-semibold text-stone-900">
              Invalid Confirmation Link
            </h1>
            <p className="text-sm text-stone-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2.5 text-xs font-semibold text-white bg-[#064E3B] rounded-lg"
            >
              Return to Kumars MED
            </button>
          </div>
        )}

        {!loading && preview && (
          <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
            <div className="flex items-start gap-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  preview.paymentStatus === 'confirmed'
                    ? 'bg-[#064E3B]/10 text-[#064E3B]'
                    : preview.paymentStatus === 'rejected'
                      ? 'bg-[#FEF2F2] text-[#991B1B]'
                      : 'bg-[#FEF3C7] text-[#92400E]'
                }`}
              >
                {preview.paymentStatus === 'confirmed' ? (
                  <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                ) : preview.paymentStatus === 'rejected' ? (
                  <XCircle className="w-6 h-6" aria-hidden="true" />
                ) : (
                  <Clock className="w-6 h-6" aria-hidden="true" />
                )}
              </div>
              <div>
                <div className="text-xs font-semibold text-[#064E3B]">
                  No Portal Login Required · {preview.doctorName}
                </div>
                <h1 className="text-xl sm:text-2xl font-editorial font-semibold text-stone-900 mt-0.5">
                  {preview.paymentStatus === 'confirmed'
                    ? `Prescription ${preview.rxCode} Unlocked`
                    : `Confirm Payment for ${preview.rxCode}`}
                </h1>
                <p className="text-xs text-stone-500 mt-1">
                  Verify the patient&apos;s bKash TrxID below and accept with 1 click.
                </p>
              </div>
            </div>

            {actionMessage && (
              <div
                role="status"
                className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#064E3B] flex items-start gap-2"
              >
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{actionMessage}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
              >
                {error}
              </div>
            )}

            <div className="p-4 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-500">Patient</span>
                <span className="font-semibold text-stone-900">
                  {preview.patientName} ({preview.patientAge} · {preview.patientGender})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-500">Expected Fee</span>
                <span className="font-mono font-bold text-stone-900 text-sm tabular-nums">
                  ৳{preview.feeBdt}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-500">Submitted bKash TrxID</span>
                <span className="font-mono font-bold text-[#9D174D] text-sm">
                  {preview.submittedTrxId || 'Not submitted yet'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-500">Sender bKash Number</span>
                <span className="font-mono font-semibold text-stone-800 tabular-nums">
                  {preview.submittedSenderPhone || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-500">Current Status</span>
                <span className="font-semibold text-stone-900 capitalize">
                  {preview.paymentStatus.replace('_', ' ')}
                </span>
              </div>
            </div>

            {preview.paymentStatus !== 'confirmed' ? (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirm}
                  className="w-full py-3.5 min-h-[48px] px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-xl transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {submitting ? 'Confirming & Unlocking...' : 'Accept & Confirm Payment Now'}
                  </span>
                </button>

                {!showRejectPicker ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setShowRejectPicker(true)}
                    className="w-full py-2.5 min-h-[42px] px-4 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#991B1B] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-xl"
                  >
                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reject TrxID &amp; Ask Patient to Retry</span>
                  </button>
                ) : (
                  <div className="p-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2]/60 space-y-3">
                    <div className="text-xs font-semibold text-stone-800">
                      Select rejection reason:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => setRejectReason(reason)}
                          className={`px-2.5 py-1.5 text-xs rounded-lg border ${
                            rejectReason === reason
                              ? 'bg-[#991B1B] text-white border-[#991B1B]'
                              : 'bg-white text-stone-700 border-stone-300'
                          }`}
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowRejectPicker(false)}
                        className="px-3 py-1.5 text-xs text-stone-600 hover:text-stone-900"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleReject}
                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#991B1B] hover:bg-[#7F1D1D] rounded-lg"
                      >
                        Confirm Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate(`/rx/${preview.token}`)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-3 min-h-[44px] text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-xl"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>View Unlocked Patient Rx</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/studio/prescriptions')}
                  className="px-4 py-3 min-h-[44px] text-xs font-medium text-stone-700 bg-[#F4FBF8] border border-stone-300 rounded-xl hover:border-stone-400"
                >
                  Open Studio Queue
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
