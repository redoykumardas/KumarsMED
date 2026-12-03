import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DoctorEmailDispatchRecord } from '../src/types/rx.ts';

const LOCAL_OUTBOX_FILE = path.resolve(process.cwd(), '.rx-email-outbox.json');
const SERVERLESS_RUNTIME = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const OUTBOX_FILE =
  process.env.RX_EMAIL_OUTBOX_FILE?.trim() ||
  (SERVERLESS_RUNTIME ? path.join('/tmp', '.rx-email-outbox.json') : LOCAL_OUTBOX_FILE);

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

class EmailService {
  private outbox: DoctorEmailDispatchRecord[];

  constructor() {
    this.outbox = this.load();
  }

  private load(): DoctorEmailDispatchRecord[] {
    try {
      if (fs.existsSync(OUTBOX_FILE)) {
        const raw = fs.readFileSync(OUTBOX_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed as DoctorEmailDispatchRecord[];
        }
      }
    } catch {
      // ignore load failure
    }
    return [];
  }

  private save() {
    try {
      fs.writeFileSync(OUTBOX_FILE, JSON.stringify(this.outbox.slice(0, 60), null, 2), 'utf-8');
    } catch {
      // ignore write failure on ephemeral environments
    }
  }

  listOutboxEmails(
    limit = 30,
    scope?: { viewerUserId?: string; isPrivileged?: boolean }
  ): DoctorEmailDispatchRecord[] {
    const items =
      scope && !scope.isPrivileged && scope.viewerUserId
        ? this.outbox.filter((e) => e.doctorUserId === scope.viewerUserId)
        : this.outbox;
    return items.slice(0, limit);
  }

  async sendDoctorPaymentEmail(input: {
    token: string;
    rxCode: string;
    toEmail: string;
    doctorUserId?: string;
    doctorName: string;
    patientName: string;
    feeBdt: number;
    submittedTrxId: string;
    submittedSenderPhone: string;
    confirmUrl: string;
    patientViewUrl: string;
  }): Promise<DoctorEmailDispatchRecord> {
    const cleanEmail = String(input.toEmail || '').trim();
    const subject = `[Kumars MED] bKash Payment Submitted · ${input.rxCode} (৳${input.feeBdt}) — Confirm & Unlock`;

    const htmlBody = `
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#F4FBF8;color:#111827;">
  <div style="background:#FFFFFF;border:1px solid #D1FAE5;border-radius:16px;padding:24px;">
    <div style="font-size:13px;font-weight:700;color:#064E3B;letter-spacing:0.04em;text-transform:uppercase;">Kumars MED Clinical Studio</div>
    <h2 style="margin:8px 0 4px;font-size:20px;color:#111827;">bKash Payment Awaiting Confirmation</h2>
    <p style="margin:0 0 18px;font-size:14px;color:#4B5563;">Hello ${escapeHtml(input.doctorName)}, patient <strong>${escapeHtml(input.patientName)}</strong> submitted a bKash payment reference for prescription <strong>${escapeHtml(input.rxCode)}</strong>.</p>

    <table style="width:100%;border-collapse:collapse;background:#F4FBF8;border-radius:12px;margin-bottom:20px;font-size:13px;">
      <tr><td style="padding:10px 14px;color:#6B7280;">Prescription ID</td><td style="padding:10px 14px;font-weight:700;text-align:right;font-family:monospace;">${escapeHtml(input.rxCode)}</td></tr>
      <tr><td style="padding:10px 14px;color:#6B7280;border-top:1px solid #E5E7EB;">Expected Fee</td><td style="padding:10px 14px;font-weight:700;text-align:right;font-family:monospace;">৳${input.feeBdt}</td></tr>
      <tr><td style="padding:10px 14px;color:#6B7280;border-top:1px solid #E5E7EB;">Submitted TrxID</td><td style="padding:10px 14px;font-weight:700;color:#9D174D;text-align:right;font-family:monospace;">${escapeHtml(input.submittedTrxId)}</td></tr>
      <tr><td style="padding:10px 14px;color:#6B7280;border-top:1px solid #E5E7EB;">Sender bKash Number</td><td style="padding:10px 14px;font-weight:600;text-align:right;font-family:monospace;">${escapeHtml(input.submittedSenderPhone)}</td></tr>
    </table>

    <div style="text-align:center;margin:22px 0;">
      <a href="${escapeHtml(input.confirmUrl)}" style="display:inline-block;padding:14px 26px;background:#064E3B;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;border-radius:12px;">Confirm &amp; Unlock Prescription (No Login Needed)</a>
    </div>

    <p style="margin:0;font-size:12px;color:#6B7280;line-height:1.5;">This secure doctor action link allows you to accept or reject this bKash TrxID directly without logging into the main portal. Patient Rx link: <a href="${escapeHtml(input.patientViewUrl)}" style="color:#064E3B;">${escapeHtml(input.patientViewUrl)}</a></p>
  </div>
</div>`.trim();

    const resendKey = String(process.env.RESEND_API_KEY || '').trim();
    const emailFrom =
      String(process.env.EMAIL_FROM || '').trim() || 'Kumars MED <onboarding@resend.dev>';

    let status: DoctorEmailDispatchRecord['status'] = 'outbox_preview';
    let provider: DoctorEmailDispatchRecord['provider'] = 'local-outbox';
    let errorMsg: string | undefined;

    if (resendKey && cleanEmail) {
      provider = 'resend';
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: emailFrom,
            to: [cleanEmail],
            subject,
            html: htmlBody,
          }),
        });
        if (res.ok) {
          status = 'sent';
        } else {
          const errText = await res.text().catch(() => '');
          status = 'failed';
          errorMsg = `Resend HTTP ${res.status}: ${errText.slice(0, 160)}`;
        }
      } catch (err) {
        status = 'failed';
        errorMsg = err instanceof Error ? err.message : 'Network error sending email';
      }
    }

    const record: DoctorEmailDispatchRecord = {
      id: `email-${crypto.randomUUID()}`,
      token: input.token,
      rxCode: input.rxCode,
      toEmail: cleanEmail || 'doctor@kumarsmed.com',
      doctorUserId: input.doctorUserId,
      doctorName: input.doctorName,
      patientName: input.patientName,
      feeBdt: input.feeBdt,
      submittedTrxId: input.submittedTrxId,
      submittedSenderPhone: input.submittedSenderPhone,
      subject,
      htmlBody,
      confirmUrl: input.confirmUrl,
      patientViewUrl: input.patientViewUrl,
      status,
      provider,
      error: errorMsg,
      createdAtIso: new Date().toISOString(),
    };

    this.outbox.unshift(record);
    this.outbox = this.outbox.slice(0, 60);
    this.save();

    return record;
  }
}

export const emailService = new EmailService();
