import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Clock,
  Copy,
  Download,
  Lock,
  Phone,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import type { PrescriptionPublicPreview, RxStatusPollResponse } from '../types/rx';
import {
  extractBkashTrxId,
  formatCountdownRemaining,
  getPollingIntervalMs,
  isValidBdPhone,
  normalizeBdPhone,
} from '../utils/rxLogic';
import { BrandWordmark } from '../components/BrandLogo';
import { PrintableRxSheet } from '../components/PrintableRxSheet';
import { QrCodeSvg } from '../components/QrCodeSvg';

const SAMPLE_BKASH_SMS =
  'Cash Out / Send Money Tk 500.00 to 01711223344 successful. Fee Tk 5.00. Balance Tk 4,210.00. TrxID A7N3K9P2M4 at 02/12/2026 14:35.';

export function PrescriptionUnlockPage({ token }: { token: string }) {
  const { navigate } = usePortal();

  const [rx, setRx] = useState<PrescriptionPublicPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [senderPhone, setSenderPhone] = useState('');
  const [rawTrxInput, setRawTrxInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [clipboardHint, setClipboardHint] = useState<string | null>(null);

  const [copiedKey, setCopiedKey] = useState<'number' | 'amount' | null>(null);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [pollElapsedMs, setPollElapsedMs] = useState(0);
  const [nowTickMs, setNowTickMs] = useState(() => Date.now());
  const pollStartedAtRef = useRef<number | null>(null);

  const detectedTrxId = useMemo(() => extractBkashTrxId(rawTrxInput), [rawTrxInput]);

  const fetchFullPrescription = useCallback(async () => {
    try {
      const res = await fetch(`/api/rx/${encodeURIComponent(token)}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setLoadError(body.error || 'Prescription not found.');
        setRx(null);
        return;
      }
      const data = (await res.json()) as PrescriptionPublicPreview;
      setRx(data);
      setLoadError(null);
      if (data.submittedSenderPhone) {
        setSenderPhone((prev) => prev || data.submittedSenderPhone || '');
      }
    } catch {
      setLoadError('Unable to load prescription right now. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    setLoading(true);
    setLoadError(null);
    fetchFullPrescription();
  }, [fetchFullPrescription]);

  // 1-second countdown ticker when pending & 1-hour auto-unlock is enabled
  useEffect(() => {
    if (
      !rx ||
      rx.paymentStatus !== 'pending_verification' ||
      !rx.autoUnlockAfterOneHour ||
      !rx.autoUnlockAtIso
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setNowTickMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [rx?.paymentStatus, rx?.autoUnlockAfterOneHour, rx?.autoUnlockAtIso]);

  // Smart Polling Backoff: 5s for first 3 min, then 15s thereafter
  useEffect(() => {
    if (!rx || rx.paymentStatus !== 'pending_verification' || rx.archived) {
      pollStartedAtRef.current = null;
      setPollElapsedMs(0);
      return;
    }

    if (!pollStartedAtRef.current) {
      pollStartedAtRef.current = Date.now();
    }

    let timeoutId: number;
    let cancelled = false;

    const scheduleNext = () => {
      const elapsed = pollStartedAtRef.current
        ? Date.now() - pollStartedAtRef.current
        : 0;
      setPollElapsedMs(elapsed);
      const interval = getPollingIntervalMs(elapsed);

      timeoutId = window.setTimeout(async () => {
        if (cancelled) return;
        try {
          const res = await fetch(`/api/rx/${encodeURIComponent(token)}/status`);
          if (res.ok) {
            const status = (await res.json()) as RxStatusPollResponse;
            if (status.paymentStatus !== 'pending_verification' || status.archived) {
              await fetchFullPrescription();
              return;
            }
            setRx((prev) =>
              prev
                ? {
                    ...prev,
                    autoUnlockAfterOneHour: status.autoUnlockAfterOneHour,
                    autoUnlockAtIso: status.autoUnlockAtIso,
                  }
                : prev
            );
          }
        } catch {
          // keep polling silently on transient offline hiccup
        }
        if (!cancelled) {
          scheduleNext();
        }
      }, interval);
    };

    scheduleNext();
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [rx?.paymentStatus, rx?.archived, token, fetchFullPrescription]);

  const handleCopyValue = async (key: 'number' | 'amount', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // fallback ignore
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handlePasteFromClipboard = async () => {
    setClipboardHint(null);
    setSubmitError(null);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setRawTrxInput(text.trim());
          return;
        }
      }
      setClipboardHint('Clipboard is empty. Long-press inside the box below to paste your SMS.');
    } catch {
      setClipboardHint('Browser blocked auto-paste. Tap inside the box below and paste manually.');
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const cleanPhone = normalizeBdPhone(senderPhone);
    if (!isValidBdPhone(cleanPhone)) {
      setSubmitError('Enter a valid 11-digit Bangladeshi bKash number (e.g. 017XXXXXXXX).');
      return;
    }
    if (!detectedTrxId) {
      setSubmitError(
        'Could not detect a 10-character TrxID. Paste your full bKash confirmation SMS or type the 10-character TrxID.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/rx/${encodeURIComponent(token)}/submit-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderPhone: cleanPhone,
          rawTrxInput,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(body.error || 'Could not submit payment verification.');
        return;
      }
      setRx(body as PrescriptionPublicPreview);
    } catch {
      setSubmitError('Network error while submitting TrxID. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUseSampleSms = () => {
    if (!senderPhone) setSenderPhone('01712345678');
    setRawTrxInput(SAMPLE_BKASH_SMS);
    setSubmitError(null);
    setClipboardHint(null);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const bkashQrPayload = rx
    ? `bkash://payment?receiver=${rx.bkashNumber}&amount=${rx.feeBdt}&ref=${rx.rxCode}`
    : '';
  const doctorDisplayLabel = rx?.hideDoctorName
    ? 'Verified Clinic Physician'
    : rx?.doctor.name || 'your doctor';

  const isMerchant = rx?.bkashAccountType === 'Merchant';
  const bkashMethodEnglish = isMerchant ? 'Payment' : 'Send Money';
  const bkashMethodBangla = isMerchant ? 'পেমেন্ট' : 'সেন্ড মানি';

  const currentPollSeconds = Math.round(getPollingIntervalMs(pollElapsedMs) / 1000);
  const autoUnlockCountdown = useMemo(
    () =>
      rx?.autoUnlockAfterOneHour && rx?.autoUnlockAtIso
        ? formatCountdownRemaining(rx.autoUnlockAtIso, nowTickMs)
        : null,
    [rx?.autoUnlockAfterOneHour, rx?.autoUnlockAtIso, nowTickMs]
  );

  return (
    <div className="min-h-screen bg-[#F4FBF8] text-stone-900">
      {/* Distraction-free Patient Top Header */}
      <header className="no-print border-b border-stone-200 bg-white/95 backdrop-blur-xs sticky top-0 z-30 pt-safe">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-13 sm:h-14 flex items-center justify-between gap-4">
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

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/studio/prescriptions')}
              className="min-h-[40px] px-2 text-xs font-medium text-stone-600 hover:text-[#064E3B] whitespace-nowrap shrink-0"
            >
              <span className="hidden sm:inline">Doctor </span>Studio
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-stone-700 bg-[#F4FBF8] border border-stone-200 rounded-lg hover:border-stone-300 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Health Library</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 pb-[calc(3rem+env(safe-area-inset-bottom))]">
        {loading && (
          <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-2">
            <div className="text-sm font-medium text-stone-700">
              Loading digital prescription...
            </div>
            <div className="text-xs text-stone-500">
              Checking doctor signature and unlock status
            </div>
          </div>
        )}

        {!loading && loadError && (
          <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-4 max-w-lg mx-auto">
            <div className="w-11 h-11 rounded-xl bg-[#FEF2F2] text-[#991B1B] flex items-center justify-center mx-auto">
              <AlertCircle className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-editorial font-medium text-stone-900">
              Prescription Not Found
            </h1>
            <p className="text-sm text-stone-600">{loadError}</p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
            >
              Return to Kumars MED
            </button>
          </div>
        )}

        {!loading && rx && rx.archived && rx.paymentStatus !== 'confirmed' && (
          <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-4 max-w-lg mx-auto">
            <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center mx-auto">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-editorial font-medium text-stone-900">
              Unpaid Link Expired
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              Unpaid prescription links expire after 7 days to protect your privacy. Please contact{' '}
              {doctorDisplayLabel} to reactivate this link.
            </p>
            <div className="text-xs font-mono text-stone-500">Rx ID: {rx.rxCode}</div>
          </div>
        )}

        {/* UNLOCKED PRINT-READY PRESCRIPTION */}
        {!loading && rx && rx.paymentStatus === 'confirmed' && (
          <div className="space-y-5">
            <div className="no-print bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#064E3B]/10 text-[#064E3B] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-base sm:text-lg font-editorial font-semibold text-stone-900">
                    {rx.isFree || rx.feeBdt === 0
                      ? `Free Prescription Ready · ${rx.rxCode}`
                      : rx.autoUnlocked
                        ? `Prescription Auto-Unlocked · ${rx.rxCode}`
                        : `Prescription Unlocked · ${rx.rxCode}`}
                  </h1>
                  <p className="text-xs text-stone-600">
                    {rx.isFree || rx.feeBdt === 0
                      ? 'Provided free of charge by your doctor. Save or print your A4 PDF below.'
                      : rx.autoUnlocked
                        ? 'Unlocked automatically after the 1-hour grace timer. Save or print your A4 PDF below.'
                        : `Payment verified (${rx.submittedTrxId || 'Confirmed'}). Save or print as a BMDC-compliant A4 PDF below.`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] text-sm font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-xl transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download / Save as PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  aria-label="Print prescription"
                  className="min-w-[48px] min-h-[48px] flex items-center justify-center text-stone-700 bg-[#F4FBF8] border border-stone-300 rounded-xl hover:border-stone-400"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <PrintableRxSheet
              rx={rx}
              verifyBaseUrl={
                typeof window !== 'undefined' ? window.location.origin : 'https://kumarsmed.com'
              }
            />
          </div>
        )}

        {/* LOCKED PREVIEW: SIMPLE-FIRST BKASH SEND MONEY GUIDE + UNLOCK FORM */}
        {!loading &&
          rx &&
          !rx.archived &&
          rx.paymentStatus !== 'confirmed' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-6 items-start">
              {/* Left Column: Simple Doctor & bKash Send Money Guide */}
              <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-5">
                {/* Compact Doctor & Patient Header */}
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-stone-200">
                  <div className="flex items-center gap-3 min-w-0">
                    {!rx.hideDoctorName && rx.doctor.portraitUrl && !avatarFailed ? (
                      <img
                        src={rx.doctor.portraitUrl}
                        alt={doctorDisplayLabel}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarFailed(true)}
                        className="w-12 h-12 rounded-xl object-cover border border-stone-200 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#064E3B] text-white font-editorial text-base font-semibold flex items-center justify-center shrink-0">
                        {rx.hideDoctorName
                          ? 'KM'
                          : rx.doctor.name
                              .replace(/^Dr\.?\s+/i, '')
                              .split(/\s+/)
                              .slice(0, 2)
                              .map((w) => w[0])
                              .join('')}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#064E3B]">
                        {rx.patientName} · {rx.patientAge}
                      </div>
                      <h1 className="text-base sm:text-lg font-editorial font-semibold text-stone-900 truncate">
                        {doctorDisplayLabel}
                      </h1>
                      <div className="text-[11px] font-mono text-stone-500 truncate">
                        {rx.rxCode} · {rx.medicineCount ?? 1} medicine
                        {(rx.medicineCount ?? 1) === 1 ? '' : 's'} ready to unlock
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-stone-500">Fee Due</div>
                    <div className="text-2xl font-editorial font-semibold text-stone-900 tabular-nums">
                      ৳{rx.feeBdt}
                    </div>
                  </div>
                </div>

                {/* Clear Step-by-Step bKash Send Money Guide */}
                <div className="p-4 rounded-xl border border-[#E2136E]/25 bg-[#FFF5F9] space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[#9D174D]">
                        bKash {bkashMethodEnglish} ({bkashMethodBangla}) · {rx.bkashAccountType}
                      </div>
                      <div className="text-xl font-mono font-bold text-stone-900 tracking-wide mt-0.5 tabular-nums">
                        {rx.bkashNumber}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyValue('number', rx.bkashNumber)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[#E2136E] hover:bg-[#C91161] rounded-xl transition-colors whitespace-nowrap"
                      >
                        {copiedKey === 'number' ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copy Number</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* 3 Simple Numbered Steps */}
                  <ol className="space-y-2.5 pt-3 border-t border-[#E2136E]/15 text-xs text-stone-700">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#E2136E] text-white font-semibold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </span>
                      <div className="leading-relaxed">
                        Open <strong>bKash App</strong> (or dial{' '}
                        <a
                          href="tel:*247%23"
                          className="inline-flex items-center gap-1 font-mono font-semibold text-[#9D174D] underline"
                        >
                          <Phone className="w-3 h-3" aria-hidden="true" />
                          *247#
                        </a>
                        ) and tap <strong>&ldquo;{bkashMethodEnglish}&rdquo;</strong> ({bkashMethodBangla}).
                      </div>
                    </li>

                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#E2136E] text-white font-semibold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </span>
                      <div className="leading-relaxed flex flex-wrap items-center gap-x-1.5 gap-y-1">
                        <span>
                          Enter number{' '}
                          <strong className="font-mono text-stone-900">{rx.bkashNumber}</strong> &amp;
                          exact amount{' '}
                          <strong className="font-mono text-stone-900">৳{rx.feeBdt}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyValue('amount', String(rx.feeBdt))}
                          className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-[#9D174D] bg-white border border-[#E2136E]/30 rounded-md hover:bg-[#FFF5F9]"
                        >
                          {copiedKey === 'amount' ? 'Copied ৳' + rx.feeBdt : 'Copy Amount'}
                        </button>
                        <span>then confirm with PIN.</span>
                      </div>
                    </li>

                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#E2136E] text-white font-semibold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                        3
                      </span>
                      <div className="leading-relaxed">
                        Copy the bKash confirmation SMS and tap <strong>Paste SMS</strong>{' '}
                        <span className="lg:hidden font-medium text-stone-900">below</span>
                        <span className="hidden lg:inline">on the right</span>.
                      </div>
                    </li>
                  </ol>

                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('trxid-form-section')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                    className="lg:hidden w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#9D174D] bg-white border border-[#E2136E]/35 rounded-xl hover:bg-[#FFF5F9]"
                  >
                    <span>I&apos;ve Sent Money — Paste TrxID</span>
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Collapsible Advanced / More Options (QR & Demo SMS tucked cleanly away) */}
                <div className="border-t border-stone-200 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedOptions((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-medium text-stone-600 hover:text-stone-900 py-1"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                      <span>Advanced Payment Options (QR Code &amp; Demo Help)</span>
                    </span>
                    {showAdvancedOptions ? (
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>

                  {showAdvancedOptions && (
                    <div className="mt-3 p-3.5 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-3">
                      <div className="flex items-center gap-3.5">
                        <QrCodeSvg
                          value={bkashQrPayload}
                          size={84}
                          label={`bKash payment QR for ${rx.bkashNumber}`}
                          fgColor="#9D174D"
                        />
                        <div className="text-xs text-stone-600 space-y-1">
                          <div className="font-semibold text-stone-900">bKash Payment QR</div>
                          <p className="leading-relaxed">
                            Paying from another phone? Scan this QR or enter{' '}
                            <span className="font-mono font-semibold text-stone-900">
                              {rx.bkashNumber}
                            </span>{' '}
                            manually in bKash.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200 text-xs">
                        <span className="text-stone-500">Testing this flow?</span>
                        <button
                          type="button"
                          onClick={handleUseSampleSms}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#064E3B] bg-white border border-stone-300 rounded-lg hover:border-[#064E3B]"
                        >
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          <span>Fill Sample bKash SMS</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Security Assurance */}
                <div className="flex items-start gap-2 text-xs text-stone-500">
                  <Lock className="w-3.5 h-3.5 text-[#064E3B] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Medicines stay locked until your TrxID is verified by {doctorDisplayLabel}.
                    {rx.autoUnlockAfterOneHour
                      ? ' Auto-unlock after 1 hour is enabled for this prescription.'
                      : ''}
                  </span>
                </div>
              </section>

              {/* Right Column: Simple TrxID Form OR Pending Polling State */}
              <section
                id="trxid-form-section"
                className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-5 scroll-mt-20"
              >
                {rx.paymentStatus === 'pending_verification' ? (
                  <div className="space-y-5" data-testid="pending-verification-panel">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center shrink-0">
                        <Clock className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h2 className="text-lg font-editorial font-semibold text-stone-900">
                          Confirming Your Payment
                        </h2>
                        <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">
                          Your TrxID was sent to {doctorDisplayLabel}. Keep this tab open—it unlocks
                          automatically as soon as confirmed.
                        </p>
                      </div>
                    </div>

                    {rx.autoUnlockAfterOneHour && autoUnlockCountdown && (
                      <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#064E3B] flex items-center justify-between gap-2">
                        <span className="font-medium">
                          1-Hour Grace Auto-Unlock Active (if doctor is busy):
                        </span>
                        <span className="font-mono font-bold tabular-nums shrink-0">
                          {autoUnlockCountdown}
                        </span>
                      </div>
                    )}

                    <div className="p-4 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-stone-500">Submitted TrxID</span>
                        <span className="font-mono font-bold text-stone-900 text-sm">
                          {rx.submittedTrxId}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-stone-500">Your bKash Number</span>
                        <span className="font-mono font-medium text-stone-800 tabular-nums">
                          {rx.submittedSenderPhone}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-stone-500">Amount Sent</span>
                        <span className="font-mono font-medium text-stone-800 tabular-nums">
                          ৳{rx.feeBdt}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 text-xs text-stone-500">
                      <span className="inline-flex items-center gap-1.5">
                        <RefreshCw
                          className="w-3.5 h-3.5 text-[#064E3B] animate-spin"
                          aria-hidden="true"
                        />
                        <span>Checking every {currentPollSeconds}s</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => fetchFullPrescription()}
                        className="px-3 py-2 min-h-[44px] sm:min-h-0 font-medium text-[#064E3B] hover:underline"
                      >
                        Check Now
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitPayment} className="space-y-4">
                    <div>
                      <h2 className="text-lg font-editorial font-semibold text-stone-900">
                        Enter bKash TrxID to Unlock
                      </h2>
                      <p className="text-xs text-stone-600 mt-0.5">
                        Paste your full bKash SMS or type the 10-character TrxID.
                      </p>
                    </div>

                    {rx.paymentStatus === 'rejected' && (
                      <div
                        role="alert"
                        className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-start gap-2.5"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <div className="font-semibold">
                            Previous TrxID Could Not Be Verified
                          </div>
                          <div className="mt-0.5">
                            Reason: <strong>{rx.rejectionReason || 'TrxID not found'}</strong>.
                            Please check your SMS and submit again.
                          </div>
                        </div>
                      </div>
                    )}

                    {submitError && (
                      <div
                        role="alert"
                        className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
                      >
                        {submitError}
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="patient-bkash-sender"
                        className="block text-xs font-medium text-stone-700 mb-1.5"
                      >
                        Your bKash Mobile Number
                      </label>
                      <div className="relative">
                        <Smartphone
                          className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
                          aria-hidden="true"
                        />
                        <input
                          id="patient-bkash-sender"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          value={senderPhone}
                          onChange={(e) => setSenderPhone(e.target.value)}
                          placeholder="017XXXXXXXX"
                          required
                          className="w-full pl-9 pr-3 py-3 sm:py-2.5 min-h-[48px] sm:min-h-0 text-base sm:text-sm font-mono bg-[#F4FBF8] border border-stone-300 rounded-xl text-stone-900 focus:outline-none focus:border-[#064E3B]"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5 gap-2">
                        <label
                          htmlFor="patient-bkash-sms"
                          className="block text-xs font-medium text-stone-700"
                        >
                          bKash Confirmation SMS or TrxID
                        </label>
                        <button
                          type="button"
                          onClick={handlePasteFromClipboard}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-semibold text-[#064E3B] bg-[#ECFDF5] border border-[#064E3B]/25 hover:border-[#064E3B] rounded-lg"
                        >
                          <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Paste SMS</span>
                        </button>
                      </div>
                      <textarea
                        id="patient-bkash-sms"
                        rows={3}
                        value={rawTrxInput}
                        onChange={(e) => setRawTrxInput(e.target.value)}
                        placeholder="Paste full bKash SMS here or type 10-char TrxID (e.g. B9K4X2M8P1)"
                        required
                        className="w-full px-3 py-2.5 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-xl text-stone-900 focus:outline-none focus:border-[#064E3B]"
                      />

                      {clipboardHint && (
                        <div className="mt-1.5 text-[11px] text-[#92400E]">{clipboardHint}</div>
                      )}

                      <div className="mt-2 flex items-center justify-between text-xs min-h-[20px]">
                        {detectedTrxId ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#064E3B]">
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              Detected TrxID: <strong className="font-mono">{detectedTrxId}</strong>
                            </span>
                          </span>
                        ) : (
                          <span className="text-stone-400">
                            Waiting for 10-character TrxID (auto-extracted from SMS)
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 min-h-[48px] px-4 text-sm font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-xl transition-colors"
                    >
                      {submitting ? 'Submitting TrxID...' : 'Submit Payment & Unlock Rx'}
                    </button>
                  </form>
                )}
              </section>
            </div>
          )}
      </main>
    </div>
  );
}
