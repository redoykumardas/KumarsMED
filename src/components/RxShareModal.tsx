import React, { useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  MessageCircle,
  QrCode,
  Share2,
  X,
} from 'lucide-react';
import type { Prescription } from '../types/rx';
import { buildRxSharePayload } from '../utils/mobileAppLogic';
import { buildWhatsAppShareUrl } from '../utils/rxLogic';
import {
  buildRxQrCardMetadata,
  downloadRxQrCardPng,
  shareRxQrCardImage,
} from '../utils/rxQrCard';
import { QrCodeSvg } from './QrCodeSvg';

export async function downloadRxQrPng(unlockUrl: string, rxCode: string) {
  try {
    const dataUrl = await QRCode.toDataURL(unlockUrl, {
      width: 640,
      margin: 2,
      color: {
        dark: '#064E3B',
        light: '#FFFFFF',
      },
    });
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${rxCode}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch {
    // ignore download error
  }
}

export function RxShareModal({
  rx,
  originUrl,
  onClose,
  onOpenPatientView,
}: {
  rx: Prescription;
  originUrl: string;
  onClose: () => void;
  onOpenPatientView: (token: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [qrActionStatus, setQrActionStatus] = useState<string | null>(null);
  const [busyQr, setBusyQr] = useState(false);

  const meta = buildRxQrCardMetadata(rx, originUrl);
  const unlockUrl = meta.scanUrl;
  const isFreeRx = Boolean(rx.isFree || rx.feeBdt === 0);

  const setTransientStatus = (msg: string) => {
    setQrActionStatus(msg);
    window.setTimeout(() => setQrActionStatus(null), 3200);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(unlockUrl);
    } catch {
      // ignore
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadQrImage = async () => {
    setBusyQr(true);
    try {
      const ok = await downloadRxQrCardPng(rx, originUrl);
      if (ok) {
        setTransientStatus(`Downloaded branded ${meta.qrKindBadge} card (${meta.fileName})`);
      }
    } finally {
      setBusyQr(false);
    }
  };

  const handleShareQrImage = async () => {
    setBusyQr(true);
    try {
      const result = await shareRxQrCardImage(rx, originUrl);
      if (result.mode === 'shared_image') {
        setTransientStatus('QR card image shared.');
      } else if (result.mode === 'copied_image') {
        setTransientStatus('QR image copied & downloaded — paste directly in WhatsApp or chat.');
      } else if (result.mode === 'downloaded') {
        setTransientStatus(`QR card image downloaded (${meta.fileName}) — ready to send.`);
      }
    } finally {
      setBusyQr(false);
    }
  };

  const handleNativeShareLink = async () => {
    const payload = buildRxSharePayload({
      patientName: rx.patientName,
      doctorName: rx.doctor.name,
      hideDoctorName: rx.hideDoctorName,
      feeBdt: rx.feeBdt,
      isFree: isFreeRx,
      bkashNumber: rx.bkashNumber,
      unlockUrl,
    });
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(payload);
        return;
      } catch {
        // fallback to copy
      }
    }
    handleCopyLink();
  };

  const toneClass =
    meta.qrKindTone === 'payment'
      ? 'bg-[#FFFBEB] text-[#92400E] border-[#FCD34D]'
      : 'bg-[#ECFDF5] text-[#064E3B] border-[#A7F3D0]';

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[1px] overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Share link and QR code for ${rx.rxCode}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-stone-200 rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064E3B]">
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Share Prescription &amp; Identified QR Image</span>
            </div>
            <h3 className="text-lg font-editorial font-semibold text-stone-900 mt-0.5">
              {rx.patientName} · <span className="font-mono text-base">{rx.rxCode}</span>
            </h3>
            <div className="mt-1">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold ${toneClass}`}
              >
                {meta.qrKindLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Branded QR Preview Card showing exact details embedded in PNG */}
        <div className="p-4 rounded-xl bg-[#F4FBF8] border border-stone-200 flex flex-col sm:flex-row items-center gap-4">
          <div className="bg-white p-2.5 rounded-xl border border-stone-200 shrink-0 text-center space-y-1.5">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#064E3B]">
              {meta.qrKindBadge}
            </div>
            <QrCodeSvg
              value={unlockUrl}
              size={140}
              fgColor="#064E3B"
              label={`Patient unlock QR code for ${rx.rxCode}`}
            />
            <div className="text-[10px] font-mono font-semibold text-stone-700">{rx.rxCode}</div>
          </div>

          <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
            <div className="text-xs font-semibold text-stone-900">
              Included on QR Image Card
            </div>
            <div className="space-y-1 text-[11px] text-stone-700">
              <div className="truncate font-medium">{meta.patientLabel}</div>
              <div className="text-[#064E3B] font-medium">{meta.paymentLabel}</div>
              <div className="truncate text-stone-500">{meta.prescriberLabel}</div>
            </div>

            <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <button
                type="button"
                disabled={busyQr}
                onClick={handleShareQrImage}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-lg whitespace-nowrap"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Share QR Image</span>
              </button>

              <button
                type="button"
                disabled={busyQr}
                onClick={handleDownloadQrImage}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold text-[#064E3B] bg-white border border-[#064E3B]/30 hover:border-[#064E3B] disabled:opacity-60 rounded-lg whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download QR</span>
              </button>
            </div>
          </div>
        </div>

        {qrActionStatus && (
          <div
            role="status"
            className="px-3 py-2 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#064E3B]"
          >
            {qrActionStatus}
          </div>
        )}

        <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2">
          <div className="font-mono text-xs text-stone-800 truncate">{unlockUrl}</div>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold text-stone-800 bg-white border border-stone-300 rounded-lg hover:border-stone-400 shrink-0 whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleNativeShareLink}
            className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-xl whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Share Link</span>
          </button>

          <a
            href={buildWhatsAppShareUrl({
              whatsappPhone: rx.patientWhatsapp,
              patientName: rx.patientName,
              doctorName: rx.doctor.name,
              hideDoctorName: rx.hideDoctorName,
              feeBdt: rx.feeBdt,
              isFree: isFreeRx,
              bkashNumber: rx.bkashNumber,
              unlockUrl,
            })}
            target="_blank"
            rel="noreferrer"
            className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-xl whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPatientView(rx.token);
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-[#064E3B] bg-[#ECFDF5] border border-[#064E3B]/25 hover:border-[#064E3B] rounded-xl whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Patient View</span>
          </button>
        </div>
      </div>
    </div>
  );
}
