import type { Prescription } from '../types/rx';

export const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.readonly',
] as const;

export interface GmailHeaderEntry {
  name?: string;
  value?: string;
}

export interface GmailMessagePayloadPart {
  mimeType?: string;
  body?: { data?: string; size?: number };
  parts?: GmailMessagePayloadPart[];
  headers?: GmailHeaderEntry[];
}

export interface RawGmailApiMessage {
  id: string;
  threadId?: string;
  labelIds?: string[];
  snippet?: string;
  internalDate?: string;
  payload?: GmailMessagePayloadPart;
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  isUnread: boolean;
}

export interface GmailMessageDetail extends GmailMessageSummary {
  plainBody: string;
}

export interface GmailComposeInput {
  to: string;
  subject: string;
  textBody: string;
  fromName?: string;
}

const SIMPLE_EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function sanitizeEmailHeaderValue(value: string): string {
  return String(value || '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

export function isValidGmailRecipient(email: string): boolean {
  const clean = sanitizeEmailHeaderValue(email);
  return clean.length > 3 && clean.length <= 254 && SIMPLE_EMAIL_RE.test(clean);
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeBase64Std(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(bytes).toString('base64');
}

export function decodeBase64UrlUtf8(encoded: string): string {
  if (!encoded) return '';
  const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLength);
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(padded, 'base64').toString('utf8');
  }
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeRfc2047Subject(subject: string): string {
  const clean = sanitizeEmailHeaderValue(subject);
  if (!clean) return '(No Subject)';
  // Use pure ASCII as-is; encode Unicode subjects cleanly with UTF-8 Base64
  if (/^[\x20-\x7E]+$/.test(clean)) return clean;
  return `=?UTF-8?B?${encodeBase64Std(clean)}?=`;
}

export function buildRawRfc2822Email(
  input: GmailComposeInput
): { ok: true; raw: string; to: string; subject: string } | { ok: false; error: string } {
  const to = sanitizeEmailHeaderValue(input.to);
  const subject = sanitizeEmailHeaderValue(input.subject);
  const textBody = String(input.textBody || '').trim();
  const fromName = sanitizeEmailHeaderValue(input.fromName || '');

  if (!isValidGmailRecipient(to)) {
    return { ok: false, error: 'Please enter a valid recipient email address.' };
  }
  if (!subject) {
    return { ok: false, error: 'Email subject cannot be empty.' };
  }
  if (!textBody) {
    return { ok: false, error: 'Email message body cannot be empty.' };
  }

  const lines: string[] = [];
  if (fromName) {
    lines.push(`X-Sender-Label: ${encodeRfc2047Subject(fromName)}`);
  }
  lines.push(`To: ${to}`);
  lines.push(`Subject: ${encodeRfc2047Subject(subject)}`);
  lines.push('MIME-Version: 1.0');
  lines.push('Content-Type: text/plain; charset="UTF-8"');
  lines.push('Content-Transfer-Encoding: 8bit');
  lines.push('');
  lines.push(textBody.replace(/\r?\n/g, '\r\n'));

  return {
    ok: true,
    raw: encodeBase64Url(lines.join('\r\n')),
    to,
    subject,
  };
}

export function extractGmailHeader(
  headers: GmailHeaderEntry[] | undefined,
  headerName: string
): string {
  if (!Array.isArray(headers)) return '';
  const target = headerName.toLowerCase();
  const match = headers.find((h) => String(h?.name || '').toLowerCase() === target);
  return String(match?.value || '').trim();
}

export function parseGmailMessageSummary(raw: RawGmailApiMessage): GmailMessageSummary {
  const headers = raw.payload?.headers;
  const subject = extractGmailHeader(headers, 'Subject') || '(No Subject)';
  const from = extractGmailHeader(headers, 'From') || 'Unknown Sender';
  const to = extractGmailHeader(headers, 'To') || '';
  const date = extractGmailHeader(headers, 'Date') || '';
  const isUnread = Array.isArray(raw.labelIds) && raw.labelIds.includes('UNREAD');

  return {
    id: String(raw.id || ''),
    threadId: String(raw.threadId || ''),
    subject,
    from,
    to,
    date,
    snippet: String(raw.snippet || ''),
    isUnread,
  };
}

function stripHtmlTagsToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function collectPartText(
  part: GmailMessagePayloadPart | undefined,
  preferredMime: 'text/plain' | 'text/html'
): string | null {
  if (!part) return null;
  if (part.mimeType === preferredMime && part.body?.data) {
    const decoded = decodeBase64UrlUtf8(part.body.data);
    return preferredMime === 'text/html' ? stripHtmlTagsToText(decoded) : decoded.trim();
  }
  if (Array.isArray(part.parts)) {
    for (const child of part.parts) {
      const found = collectPartText(child, preferredMime);
      if (found) return found;
    }
  }
  return null;
}

export function extractGmailPlainTextBody(raw: RawGmailApiMessage): string {
  const plain = collectPartText(raw.payload, 'text/plain');
  if (plain) return plain;
  const htmlFallback = collectPartText(raw.payload, 'text/html');
  if (htmlFallback) return htmlFallback;
  if (raw.payload?.body?.data) {
    return decodeBase64UrlUtf8(raw.payload.body.data).trim();
  }
  return String(raw.snippet || '').trim();
}

export function buildPrescriptionGmailDraft(
  rx: Pick<
    Prescription,
    | 'rxCode'
    | 'patientName'
    | 'medicines'
    | 'feeBdt'
    | 'isFree'
    | 'bkashNumber'
    | 'hideDoctorName'
    | 'paymentStatus'
  > & {
    doctor: Pick<Prescription['doctor'], 'name' | 'affiliation'>;
  },
  shareUrl: string
): { subject: string; textBody: string } {
  const clinicName = rx.doctor.affiliation || 'Kumars MED Clinic';
  const prescriber = rx.hideDoctorName
    ? `${clinicName} Verification Desk`
    : rx.doctor.name;
  const isFreeOrUnlocked = rx.isFree || rx.feeBdt === 0 || rx.paymentStatus === 'confirmed';
  const medCount = rx.medicines.length;

  const subject = isFreeOrUnlocked
    ? `Your Kumars MED Digital Prescription (${rx.rxCode})`
    : `Your Kumars MED Prescription Link & bKash Unlock (${rx.rxCode})`;

  const paymentLine = isFreeOrUnlocked
    ? 'Status: Ready to view and download (no payment required).'
    : `Consultation Fee: ৳${rx.feeBdt} via bKash Send Money to ${rx.bkashNumber}`;

  const textBody = [
    `Hello ${rx.patientName},`,
    '',
    `Your digital prescription (${rx.rxCode}, ${medCount} medicine${medCount === 1 ? '' : 's'}) has been issued by ${prescriber}.`,
    paymentLine,
    '',
    `Open or unlock your prescription here:`,
    shareUrl,
    '',
    'Regards,',
    clinicName,
  ].join('\n');

  return { subject, textBody };
}
