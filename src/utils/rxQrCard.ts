import QRCode from 'qrcode';
import type { Prescription } from '../types/rx';

export interface RxQrCardMetadata {
  title: string;
  subtitle: string;
  qrKindBadge: string;
  qrKindLabel: string;
  qrKindTone: 'free' | 'confirmed' | 'payment';
  rxCode: string;
  patientLabel: string;
  paymentLabel: string;
  prescriberLabel: string;
  scanUrl: string;
  footerNote: string;
  fileName: string;
  shareTitle: string;
  shareText: string;
}

export function buildRxQrCardMetadata(
  rx: Pick<
    Prescription,
    | 'token'
    | 'rxCode'
    | 'patientName'
    | 'patientAge'
    | 'patientGender'
    | 'feeBdt'
    | 'isFree'
    | 'bkashNumber'
    | 'bkashAccountType'
    | 'paymentStatus'
    | 'autoUnlocked'
    | 'hideDoctorName'
    | 'doctor'
  >,
  originUrl: string
): RxQrCardMetadata {
  const cleanOrigin = (originUrl || 'https://kumarsmed.com').replace(/\/+$/, '');
  const scanUrl = `${cleanOrigin}/rx/${encodeURIComponent(rx.token)}`;
  const isFreeRx = Boolean(rx.isFree || rx.feeBdt === 0);

  let qrKindTone: RxQrCardMetadata['qrKindTone'] = 'payment';
  let qrKindBadge = 'bKash UNLOCK QR';
  let qrKindLabel = `bKash UNLOCK QR · FEE ৳${rx.feeBdt}`;
  let paymentLabel = `bKash ${rx.bkashAccountType}: ${rx.bkashNumber} · Fee ৳${rx.feeBdt}`;

  if (isFreeRx) {
    qrKindTone = 'free';
    qrKindBadge = 'FREE PRESCRIPTION QR';
    qrKindLabel = 'FREE PRESCRIPTION QR · ৳0 INSTANT UNLOCK';
    paymentLabel = 'Free Consultation (৳0 — No Payment Required)';
  } else if (rx.paymentStatus === 'confirmed') {
    qrKindTone = 'confirmed';
    qrKindBadge = 'VERIFIED RX QR';
    qrKindLabel = rx.autoUnlocked
      ? 'VERIFIED RX QR · AUTO-UNLOCKED'
      : 'VERIFIED RX QR · PAYMENT CONFIRMED';
    paymentLabel = `Paid ৳${rx.feeBdt} · Unlocked Digital Rx`;
  } else if (rx.paymentStatus === 'pending_verification') {
    qrKindTone = 'payment';
    qrKindBadge = 'bKash VERIFYING QR';
    qrKindLabel = `bKash VERIFYING QR · FEE ৳${rx.feeBdt}`;
  } else if (rx.paymentStatus === 'rejected') {
    qrKindTone = 'payment';
    qrKindBadge = 'bKash RETRY QR';
    qrKindLabel = `bKash PAYMENT RETRY QR · FEE ৳${rx.feeBdt}`;
  }

  const prescriberLabel = rx.hideDoctorName
    ? 'Prescriber: Verified Clinic Physician'
    : `Prescriber: ${rx.doctor.name}${rx.doctor.specialty ? ` · ${rx.doctor.specialty}` : ''}`;

  const patientAgeGender = [rx.patientAge, rx.patientGender].filter(Boolean).join(', ');
  const patientLabel = patientAgeGender
    ? `Patient: ${rx.patientName} (${patientAgeGender})`
    : `Patient: ${rx.patientName}`;

  const fileName = `${rx.rxCode || 'kumarsmed-rx'}-qr-card.png`;
  const shareTitle = `${rx.rxCode} · ${rx.patientName} (${qrKindBadge})`;
  const shareText = `${qrKindLabel} — ${rx.rxCode} for ${rx.patientName}. Open link: ${scanUrl}`;

  return {
    title: 'Kumars MED · Verified Digital Prescription',
    subtitle: 'Scan QR with your phone camera to open or verify prescription',
    qrKindBadge,
    qrKindLabel,
    qrKindTone,
    rxCode: rx.rxCode,
    patientLabel,
    paymentLabel,
    prescriberLabel,
    scanUrl,
    footerNote: scanUrl.replace(/^https?:\/\//, ''),
    fileName,
    shareTitle,
    shareText,
  };
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
      lineCount += 1;
      if (lineCount >= maxLines - 1) {
        const remaining = [line, ...words.slice(i + 1)].join(' ');
        const clipped =
          remaining.length > 58 ? `${remaining.slice(0, 55)}...` : remaining;
        ctx.fillText(clipped, x, currentY);
        return currentY + lineHeight;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    return currentY + lineHeight;
  }
  return currentY;
}

export async function renderRxQrCardPngBlob(
  rx: Prescription,
  originUrl: string
): Promise<Blob> {
  const meta = buildRxQrCardMetadata(rx, originUrl);
  const width = 760;
  const height = 940;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Outer soft background
  ctx.fillStyle = '#F4FBF8';
  ctx.fillRect(0, 0, width, height);

  // Main card container
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#D6D3D1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(32, 32, width - 64, height - 64, 28);
  ctx.fill();
  ctx.stroke();

  // Top emerald header band
  ctx.fillStyle = '#064E3B';
  ctx.beginPath();
  ctx.roundRect(32, 32, width - 64, 148, [28, 28, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#A7F3D0';
  ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('KUMARS MED · DIGITAL RX CARD', 68, 84);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 32px Georgia, serif';
  ctx.fillText(meta.rxCode, 68, 128);

  // QR Kind Badge pill on header right
  const badgeBg =
    meta.qrKindTone === 'free'
      ? '#ECFDF5'
      : meta.qrKindTone === 'confirmed'
        ? '#D1FAE5'
        : '#FEF3C7';
  const badgeFg = meta.qrKindTone === 'payment' ? '#92400E' : '#064E3B';
  ctx.font = '700 17px ui-sans-serif, system-ui, sans-serif';
  const badgeTextWidth = ctx.measureText(meta.qrKindBadge).width;
  const badgeW = badgeTextWidth + 32;
  const badgeX = width - 68 - badgeW;
  ctx.fillStyle = badgeBg;
  ctx.beginPath();
  ctx.roundRect(badgeX, 78, badgeW, 40, 12);
  ctx.fill();
  ctx.fillStyle = badgeFg;
  ctx.fillText(meta.qrKindBadge, badgeX + 16, 104);

  // Sub-banner identifying exact QR kind
  ctx.fillStyle = meta.qrKindTone === 'payment' ? '#FFFBEB' : '#ECFDF5';
  ctx.fillRect(34, 180, width - 68, 52);
  ctx.fillStyle = meta.qrKindTone === 'payment' ? '#92400E' : '#065F46';
  ctx.font = '600 19px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(meta.qrKindLabel, width / 2, 213);
  ctx.textAlign = 'left';

  // Render crisp QR code onto temporary canvas
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, meta.scanUrl, {
    width: 396,
    margin: 2,
    color: {
      dark: '#064E3B',
      light: '#FFFFFF',
    },
  });

  const qrBoxSize = 424;
  const qrBoxX = (width - qrBoxSize) / 2;
  const qrBoxY = 256;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E7E5E4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 22);
  ctx.fill();
  ctx.stroke();

  ctx.drawImage(qrCanvas, qrBoxX + 14, qrBoxY + 14, 396, 396);

  // Identifying patient, payment, prescriber details
  let textY = 718;
  ctx.fillStyle = '#1C1917';
  ctx.font = '700 22px ui-sans-serif, system-ui, sans-serif';
  textY = wrapCanvasText(ctx, meta.patientLabel, 68, textY, width - 136, 30, 1);

  ctx.fillStyle = '#064E3B';
  ctx.font = '600 19px ui-sans-serif, system-ui, sans-serif';
  textY = wrapCanvasText(ctx, meta.paymentLabel, 68, textY + 6, width - 136, 26, 2);

  ctx.fillStyle = '#57534E';
  ctx.font = '500 18px ui-sans-serif, system-ui, sans-serif';
  textY = wrapCanvasText(ctx, meta.prescriberLabel, 68, textY + 4, width - 136, 24, 1);

  // Footer instruction & URL
  ctx.strokeStyle = '#E7E5E4';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(68, 848);
  ctx.lineTo(width - 68, 848);
  ctx.stroke();

  ctx.fillStyle = '#78716C';
  ctx.font = '500 15px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(meta.subtitle, 68, 876);

  ctx.fillStyle = '#064E3B';
  ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  const shortUrl =
    meta.footerNote.length > 62 ? `${meta.footerNote.slice(0, 59)}...` : meta.footerNote;
  ctx.fillText(shortUrl, 68, 900);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Failed to generate QR PNG blob'));
      }
    }, 'image/png');
  });
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

export async function downloadRxQrCardPng(
  rx: Prescription,
  originUrl: string
): Promise<boolean> {
  try {
    const meta = buildRxQrCardMetadata(rx, originUrl);
    const blob = await renderRxQrCardPngBlob(rx, originUrl);
    triggerBlobDownload(blob, meta.fileName);
    return true;
  } catch {
    return false;
  }
}

export async function shareRxQrCardImage(
  rx: Prescription,
  originUrl: string
): Promise<{ mode: 'shared_image' | 'copied_image' | 'downloaded' | 'cancelled' }> {
  const meta = buildRxQrCardMetadata(rx, originUrl);
  const blob = await renderRxQrCardPngBlob(rx, originUrl);
  const file = new File([blob], meta.fileName, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: meta.shareTitle,
        text: meta.shareText,
      });
      return { mode: 'shared_image' };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { mode: 'cancelled' };
      }
      // continue to clipboard/download fallback
    }
  }

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      triggerBlobDownload(blob, meta.fileName);
      return { mode: 'copied_image' };
    } catch {
      // fall through to download
    }
  }

  triggerBlobDownload(blob, meta.fileName);
  return { mode: 'downloaded' };
}
