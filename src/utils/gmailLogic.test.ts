import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GMAIL_SCOPES,
  buildPrescriptionGmailDraft,
  buildRawRfc2822Email,
  decodeBase64UrlUtf8,
  extractGmailPlainTextBody,
  isValidGmailRecipient,
  parseGmailMessageSummary,
  sanitizeEmailHeaderValue,
} from './gmailLogic.ts';

test('GMAIL_SCOPES stays minimal with send and readonly scopes only', () => {
  assert.deepEqual(GMAIL_SCOPES, [
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/gmail.readonly',
  ]);
});

test('sanitizeEmailHeaderValue strips CR/LF to prevent email header injection', () => {
  const dirty = 'patient@example.com\r\nBcc: attacker@evil.com';
  const clean = sanitizeEmailHeaderValue(dirty);
  assert.equal(clean.includes('\r'), false);
  assert.equal(clean.includes('\n'), false);
  assert.equal(isValidGmailRecipient(dirty), false);
  assert.equal(isValidGmailRecipient('patient@example.com'), true);
});

test('buildRawRfc2822Email creates valid base64url RFC2822 payload with UTF-8 subject', () => {
  const result = buildRawRfc2822Email({
    to: 'patient@example.com',
    subject: 'Your Rx ৳500 Link',
    textBody: 'Hello patient,\nOpen your Rx.',
    fromName: 'Dr. Ananya Patel',
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;

  const decoded = decodeBase64UrlUtf8(result.raw);
  assert.match(decoded, /^X-Sender-Label: Dr\. Ananya Patel\r\nTo: patient@example\.com/m);
  assert.match(decoded, /Subject: =\?UTF-8\?B\?/);
  assert.match(decoded, /Content-Type: text\/plain; charset="UTF-8"/);
  assert.match(decoded, /Hello patient,\r\nOpen your Rx\./);
});

test('parseGmailMessageSummary and extractGmailPlainTextBody parse metadata and plain-text safely', () => {
  const rawBody = Buffer.from('TrxID B9K4X2M8P1 sent for KM-RX-26041', 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const rawMsg = {
    id: 'msg-123',
    threadId: 'thr-456',
    labelIds: ['INBOX', 'UNREAD'],
    snippet: 'TrxID B9K4X2M8P1...',
    payload: {
      headers: [
        { name: 'Subject', value: 'bKash Payment Sent' },
        { name: 'From', value: 'Tariqul <tariqul@example.com>' },
        { name: 'To', value: 'doctor@kumarsmed.com' },
        { name: 'Date', value: 'Thu, 03 Dec 2026 10:00:00 +0600' },
      ],
      mimeType: 'multipart/alternative',
      parts: [
        {
          mimeType: 'text/plain',
          body: { data: rawBody },
        },
        {
          mimeType: 'text/html',
          body: { data: Buffer.from('<script>alert(1)</script><p>Hi</p>').toString('base64url') },
        },
      ],
    },
  };

  const summary = parseGmailMessageSummary(rawMsg);
  assert.equal(summary.subject, 'bKash Payment Sent');
  assert.equal(summary.from, 'Tariqul <tariqul@example.com>');
  assert.equal(summary.isUnread, true);

  const body = extractGmailPlainTextBody(rawMsg);
  assert.equal(body, 'TrxID B9K4X2M8P1 sent for KM-RX-26041');
  assert.equal(body.includes('<script>'), false);
});

test('buildPrescriptionGmailDraft respects hideDoctorName and free vs bKash status', () => {
  const draft = buildPrescriptionGmailDraft(
    {
      rxCode: 'KM-RX-90123',
      patientName: 'Sadia Rahman',
      medicines: [{ id: '1', brand: 'Napa', strength: '500mg', form: 'Tablet', schedule: '1+1+1', timing: 'After meal', duration: '5 days' }],
      feeBdt: 500,
      isFree: false,
      bkashNumber: '01711223344',
      hideDoctorName: true,
      paymentStatus: 'unpaid',
      doctor: {
        name: 'Dr. Ananya Patel',
        affiliation: 'Kumars MED Clinic',
      },
    },
    'https://kumarsmed.example/rx/tok123'
  );

  assert.match(draft.subject, /KM-RX-90123/);
  assert.equal(draft.textBody.includes('Dr. Ananya Patel'), false);
  assert.match(draft.textBody, /Kumars MED Clinic Verification Desk/);
  assert.match(draft.textBody, /৳500/);
  assert.match(draft.textBody, /https:\/\/kumarsmed\.example\/rx\/tok123/);
});
