import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  buildRawRfc2822Email,
  extractGmailPlainTextBody,
  parseGmailMessageSummary,
  type RawGmailApiMessage,
} from '../src/utils/gmailLogic.ts';
import { authStore } from './authStore.ts';
import { emailService } from './emailService.ts';
import { notificationStore } from './notificationStore.ts';
import { patientStore } from './patientStore.ts';
import { rxStore } from './rxStore.ts';

const CANONICAL_ROLE_PERMISSIONS: Record<string, string[]> = {
  superadmin: [
    'view_dashboard',
    'manage_prescriptions',
    'manage_patients',
    'create_article',
    'edit_own_article',
    'edit_any_article',
    'submit_for_review',
    'review_approve_article',
    'publish_article',
    'manage_media',
    'manage_topics',
    'moderate_comments',
    'verify_doctors',
    'manage_users',
    'manage_roles',
    'view_audit_logs',
  ],
  admin: [
    'view_dashboard',
    'manage_prescriptions',
    'manage_patients',
    'create_article',
    'edit_own_article',
    'edit_any_article',
    'submit_for_review',
    'review_approve_article',
    'publish_article',
    'manage_media',
    'manage_topics',
    'moderate_comments',
    'verify_doctors',
    'manage_users',
    'view_audit_logs',
  ],
  'special-author': [
    'view_dashboard',
    'manage_prescriptions',
    'manage_patients',
    'create_article',
    'edit_own_article',
    'publish_article',
    'manage_media',
    'view_audit_logs',
  ],
  author: [
    'view_dashboard',
    'manage_prescriptions',
    'manage_patients',
    'create_article',
    'edit_own_article',
    'submit_for_review',
    'manage_media',
    'view_audit_logs',
  ],
  'normal-user': [],
};

const DEFAULT_DEMO_USER_IDS: Record<string, string> = {
  superadmin: 'usr-superadmin',
  admin: 'usr-admin',
  'special-author': 'usr-special-author',
  author: 'usr-author',
  'normal-user': 'usr-reader',
};

interface StudioCaller {
  userId: string;
  name: string;
  email?: string;
  roleId: string;
  isPrivileged: boolean;
  permissions: Set<string>;
  scope: {
    viewerUserId: string;
    viewerName: string;
    isPrivileged: boolean;
  };
}

function extractBearerToken(req: express.Request): string | null {
  const raw = req.header('authorization') || '';
  if (!raw.toLowerCase().startsWith('bearer ')) return null;
  const token = raw.slice(7).trim();
  return token || null;
}

function parseStudioPermissionsHeader(req: express.Request): Set<string> {
  const raw = String(req.header('x-studio-permissions') || '');
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
}

function resolveStudioCaller(
  req: express.Request
): { ok: true; caller: StudioCaller } | { ok: false; status: number; error: string } {
  const token = extractBearerToken(req);
  const permsHeader = parseStudioPermissionsHeader(req);

  if (token) {
    const authedUser = authStore.getUserByToken(token);
    if (!authedUser) {
      return {
        ok: false,
        status: 401,
        error: 'Session expired or invalid. Please sign in again.',
      };
    }
    const roleId = String(authedUser.roleId || 'normal-user').trim().toLowerCase();
    const isPrivileged = roleId === 'superadmin' || roleId === 'admin';
    const canonicalPerms = CANONICAL_ROLE_PERMISSIONS[roleId];
    const permissions = canonicalPerms
      ? new Set(canonicalPerms)
      : roleId.startsWith('role-')
        ? new Set(
            Array.from(permsHeader).filter(
              (p) => p !== 'manage_roles' && p !== 'manage_users'
            )
          )
        : new Set<string>();

    return {
      ok: true,
      caller: {
        userId: authedUser.id,
        name: authedUser.fullName,
        email: authedUser.email,
        roleId,
        isPrivileged,
        permissions,
        scope: {
          viewerUserId: authedUser.id,
          viewerName: authedUser.fullName,
          isPrivileged,
        },
      },
    };
  }

  const roleHeader = String(req.header('x-studio-role') || '').trim().toLowerCase();
  const actorHeader = String(req.header('x-studio-actor') || '').trim() || 'Studio Staff';
  const explicitUserId = String(req.header('x-studio-user-id') || '').trim();

  if (!roleHeader) {
    return {
      ok: false,
      status: 401,
      error: 'Authentication or active Studio role context is required.',
    };
  }

  const isPrivileged = roleHeader === 'superadmin' || roleHeader === 'admin';
  const canonicalPerms = CANONICAL_ROLE_PERMISSIONS[roleHeader];
  const permissions = canonicalPerms
    ? new Set(canonicalPerms)
    : roleHeader.startsWith('role-')
      ? new Set(
          Array.from(permsHeader).filter(
            (p) => p !== 'manage_roles' && p !== 'manage_users'
          )
        )
      : new Set<string>();

  const userId =
    explicitUserId || DEFAULT_DEMO_USER_IDS[roleHeader] || `usr-${roleHeader}`;

  return {
    ok: true,
    caller: {
      userId,
      name: actorHeader,
      roleId: roleHeader,
      isPrivileged,
      permissions,
      scope: {
        viewerUserId: userId,
        viewerName: actorHeader,
        isPrivileged,
      },
    },
  };
}

function getStudioCaller(res: express.Response): StudioCaller {
  return res.locals.studioCaller as StudioCaller;
}

function requireStudioPermission(
  requiredPerm: 'manage_prescriptions' | 'manage_patients' | 'manage_users'
) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const resolved = resolveStudioCaller(req);
    if (!resolved.ok) {
      res.status(resolved.status).json({ error: resolved.error });
      return;
    }

    if (!resolved.caller.permissions.has(requiredPerm)) {
      res.status(403).json({
        error: 'Your role does not have permission to access this Studio module.',
      });
      return;
    }

    res.locals.studioCaller = resolved.caller;
    next();
  };
}

const requireRxAccess = requireStudioPermission('manage_prescriptions');
const requirePatientsAccess = requireStudioPermission('manage_patients');
const requireUserManagementAccess = requireStudioPermission('manage_users');

function resolveAppBaseUrl(req: express.Request): string {
  const envUrl = String(process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && envUrl !== 'MY_APP_URL') {
    return envUrl;
  }
  const proto = String(req.header('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
  const host = String(req.header('x-forwarded-host') || req.get('host') || 'localhost:3000').split(',')[0].trim();
  return `${proto}://${host}`;
}

interface FirebaseAppletConfig {
  projectId?: string;
  apiKey?: string;
  oAuthClientId?: string;
}

function readFirebaseAppletConfig(): FirebaseAppletConfig | null {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(cfgPath)) return null;
    const raw = fs.readFileSync(cfgPath, 'utf8');
    return JSON.parse(raw) as FirebaseAppletConfig;
  } catch {
    return null;
  }
}

export function createApp() {
  const app = express();

  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // ------------------------------------------------------------------
  // Health check (also useful for uptime probes on Vercel)
  // ------------------------------------------------------------------

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'kumarsmed',
      runtime: process.env.VERCEL ? 'vercel' : 'local',
      realtime: process.env.VERCEL ? 'polling' : 'websocket',
      node: process.version,
      time: new Date().toISOString(),
    });
  });

  // ------------------------------------------------------------------
  // SQLite Authentication & Google OAuth Endpoints
  // ------------------------------------------------------------------

  app.get('/api/auth/status', (req, res) => {
    const baseUrl = resolveAppBaseUrl(req);
    const firebaseCfg = readFirebaseAppletConfig();
    const configured = Boolean(firebaseCfg?.apiKey && firebaseCfg?.oAuthClientId);
    res.json({
      adminClaimed: authStore.isAdminClaimed(),
      envPasscodeConfigured: Boolean(String(process.env.ADMIN_PASSCODE || '').trim()),
      googleOAuthConfigured: configured,
      googleCallbackUrls: { development: baseUrl, shared: baseUrl },
      sqliteReady: true,
      realtime: process.env.VERCEL ? 'polling' : 'websocket',
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.json({ user: null });
      return;
    }
    const user = authStore.getUserByToken(token);
    if (!user) {
      res.status(401).json({ error: 'Session expired or invalid.', user: null });
      return;
    }
    res.json({ user });
  });

  app.patch('/api/auth/profile', (req, res) => {
    const token = extractBearerToken(req);
    const user = authStore.getUserByToken(token);
    if (!user) {
      res.status(401).json({ error: 'Please sign in to update your profile.' });
      return;
    }

    const result = authStore.updateUserProfile({
      userId: user.id,
      fullName: String(req.body?.fullName ?? user.fullName),
      avatarUrl: typeof req.body?.avatarUrl === 'string' ? req.body.avatarUrl : user.avatarUrl,
      birthDate: typeof req.body?.birthDate === 'string' ? req.body.birthDate : user.birthDate,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    notificationStore.publish({
      category: 'auth',
      title: 'Profile updated',
      body: `${result.user.fullName} updated personal profile details.`,
      actorName: result.user.fullName,
      targetUserId: result.user.id,
      linkPath: '/profile',
      severity: 'info',
    });

    res.json({ user: result.user });
  });

  app.post('/api/auth/register', (_req, res) => {
    res.status(403).json({
      error:
        'Public account registration uses Gmail only (Reader role). Use Register with Gmail on the Register tab, or ask an Admin to create a primary role account.',
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const result = authStore.loginWithEmail({
      email: String(req.body?.email ?? ''),
      password: String(req.body?.password ?? ''),
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    notificationStore.publish({
      category: 'auth',
      title: 'Signed in via Email',
      body: `${result.user.fullName} (${result.user.roleName}) signed in.`,
      actorName: result.user.fullName,
      linkPath: result.user.roleId === 'normal-user' ? '/profile' : '/studio',
      severity: 'info',
    });

    res.json({ user: result.user, token: result.token });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    const revokedUser = authStore.revokeToken(token);
    if (revokedUser) {
      notificationStore.publish({
        category: 'auth',
        title: 'User signed out',
        body: `${revokedUser.fullName} signed out securely.`,
        actorName: revokedUser.fullName,
        linkPath: '/auth',
        severity: 'info',
      });
    }
    res.json({ ok: true });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const token = extractBearerToken(req);
    const user = authStore.getUserByToken(token);
    if (!user) {
      res.status(401).json({ error: 'Please sign in first before claiming Admin role.' });
      return;
    }

    const result = authStore.claimAdminPasscode(user.id, String(req.body?.passcode ?? ''));
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    notificationStore.publish({
      category: 'auth',
      title: result.firstClaim ? 'Admin passcode claimed' : 'Studio Admin access granted',
      body: `${result.user.fullName} activated Admin permissions.`,
      actorName: result.user.fullName,
      linkPath: '/studio',
      severity: 'success',
    });

    res.json({ user: result.user, firstClaim: result.firstClaim });
  });

  app.post('/api/auth/firebase-google', async (req, res) => {
    const idToken = String(req.body?.idToken || '').trim();
    if (!idToken) {
      res.status(400).json({ error: 'Missing Firebase ID token.' });
      return;
    }

    const firebaseCfg = readFirebaseAppletConfig();
    if (!firebaseCfg?.apiKey) {
      res.status(503).json({ error: 'Firebase authentication is not configured.' });
      return;
    }

    try {
      const lookupRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseCfg.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );

      if (!lookupRes.ok) {
        res.status(401).json({ error: 'Invalid or expired Google sign-in token.' });
        return;
      }

      const lookupData = (await lookupRes.json()) as {
        users?: Array<{
          localId?: string;
          email?: string;
          emailVerified?: boolean;
          displayName?: string;
          photoUrl?: string;
        }>;
      };
      const verified = lookupData.users?.[0];
      if (!verified?.localId || !verified?.email) {
        res.status(401).json({ error: 'Google account did not return a verified email.' });
        return;
      }

      const { user, token, isNewUser } = authStore.upsertGoogleUser({
        sub: verified.localId,
        email: verified.email,
        name: verified.displayName || verified.email.split('@')[0],
        picture: verified.photoUrl,
      });

      notificationStore.publish({
        category: 'auth',
        title: isNewUser ? 'Registered via Google & Gmail' : 'Signed in with Google & Gmail',
        body: `${user.fullName} (${user.email}) connected Google & Gmail.`,
        actorName: user.fullName,
        linkPath: '/profile',
        severity: 'success',
      });

      res.json({ user, token, isNewUser });
    } catch {
      res.status(502).json({ error: 'Unable to verify Google sign-in right now.' });
    }
  });

  // ------------------------------------------------------------------
  // Gmail Workspace API Proxy (Client-Provided OAuth Bearer Token Only)
  // ------------------------------------------------------------------

  app.get('/api/gmail/messages', async (req, res) => {
    const gmailToken = extractBearerToken(req);
    if (!gmailToken) {
      res.status(401).json({ error: 'Connect Gmail with Google first.' });
      return;
    }

    const q = String(req.query.q || '').trim().slice(0, 140);
    const maxResultsRaw = Number(req.query.maxResults || 10);
    const maxResults = Number.isFinite(maxResultsRaw)
      ? Math.min(20, Math.max(1, Math.floor(maxResultsRaw)))
      : 10;

    try {
      const listParams = new URLSearchParams({
        maxResults: String(maxResults),
      });
      if (q) listParams.set('q', q);

      const [profileRes, listRes] = await Promise.all([
        fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
          headers: { Authorization: `Bearer ${gmailToken}` },
        }),
        fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?${listParams.toString()}`, {
          headers: { Authorization: `Bearer ${gmailToken}` },
        }),
      ]);

      if (listRes.status === 401 || profileRes.status === 401) {
        res.status(401).json({ error: 'Gmail session expired. Please reconnect with Google.' });
        return;
      }

      if (!listRes.ok) {
        const errPayload = await listRes.json().catch(() => ({})) as { error?: { message?: string } };
        res.status(listRes.status).json({
          error: errPayload.error?.message || 'Unable to load Gmail messages.',
        });
        return;
      }

      const profileData = profileRes.ok
        ? ((await profileRes.json()) as { emailAddress?: string })
        : {};
      const listData = (await listRes.json()) as {
        messages?: Array<{ id: string; threadId?: string }>;
      };

      const messageStubs = Array.isArray(listData.messages) ? listData.messages.slice(0, 10) : [];
      const summaries = await Promise.all(
        messageStubs.map(async (stub) => {
          if (!/^[A-Za-z0-9_-]{4,128}$/.test(stub.id)) return null;
          const msgRes = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(stub.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`,
            { headers: { Authorization: `Bearer ${gmailToken}` } }
          );
          if (!msgRes.ok) return null;
          const rawMsg = (await msgRes.json()) as RawGmailApiMessage;
          return parseGmailMessageSummary(rawMsg);
        })
      );

      res.json({
        emailAddress: profileData.emailAddress || '',
        messages: summaries.filter((item): item is NonNullable<typeof item> => Boolean(item)),
      });
    } catch {
      res.status(502).json({ error: 'Network error connecting to Gmail.' });
    }
  });

  app.get('/api/gmail/messages/:id', async (req, res) => {
    const gmailToken = extractBearerToken(req);
    if (!gmailToken) {
      res.status(401).json({ error: 'Connect Gmail with Google first.' });
      return;
    }

    const messageId = String(req.params.id || '').trim();
    if (!/^[A-Za-z0-9_-]{4,128}$/.test(messageId)) {
      res.status(400).json({ error: 'Invalid Gmail message ID.' });
      return;
    }

    try {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(messageId)}?format=full`,
        { headers: { Authorization: `Bearer ${gmailToken}` } }
      );

      if (msgRes.status === 401) {
        res.status(401).json({ error: 'Gmail session expired. Please reconnect with Google.' });
        return;
      }
      if (!msgRes.ok) {
        res.status(msgRes.status).json({ error: 'Could not open this Gmail message.' });
        return;
      }

      const rawMsg = (await msgRes.json()) as RawGmailApiMessage;
      const summary = parseGmailMessageSummary(rawMsg);
      const plainBody = extractGmailPlainTextBody(rawMsg);
      res.json({
        message: {
          ...summary,
          plainBody,
        },
      });
    } catch {
      res.status(502).json({ error: 'Network error reading Gmail message.' });
    }
  });

  app.post('/api/gmail/send', async (req, res) => {
    const gmailToken = extractBearerToken(req);
    if (!gmailToken) {
      res.status(401).json({ error: 'Connect Gmail with Google first.' });
      return;
    }

    const built = buildRawRfc2822Email({
      to: String(req.body?.to ?? ''),
      subject: String(req.body?.subject ?? ''),
      textBody: String(req.body?.textBody ?? ''),
      fromName: String(req.body?.fromName ?? 'Kumars MED'),
    });

    if (!built.ok) {
      res.status(400).json({ error: built.error });
      return;
    }

    try {
      const sendRes = await fetch(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${gmailToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ raw: built.raw }),
        }
      );

      if (sendRes.status === 401) {
        res.status(401).json({ error: 'Gmail permission expired. Please reconnect with Google.' });
        return;
      }

      if (!sendRes.ok) {
        const errPayload = await sendRes.json().catch(() => ({})) as { error?: { message?: string } };
        res.status(sendRes.status).json({
          error: errPayload.error?.message || 'Gmail declined sending this email.',
        });
        return;
      }

      const sent = (await sendRes.json()) as { id?: string; threadId?: string };
      res.json({
        ok: true,
        id: sent.id || '',
        threadId: sent.threadId || '',
        to: built.to,
        subject: built.subject,
      });
    } catch {
      res.status(502).json({ error: 'Network error sending email via Gmail.' });
    }
  });

  // ------------------------------------------------------------------
  // Real-Time Notifications REST API
  // ------------------------------------------------------------------

  app.get('/api/notifications', (req, res) => {
    const token = extractBearerToken(req);
    const user = token ? authStore.getUserByToken(token) : null;
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      notifications: notificationStore.listForViewer(user?.id ?? null),
    });
  });

  app.post('/api/notifications/read-all', (req, res) => {
    const token = extractBearerToken(req);
    const user = token ? authStore.getUserByToken(token) : null;
    notificationStore.markAllAsRead(user?.id ?? null);
    res.json({ ok: true });
  });

  app.post('/api/notifications/:id/read', (req, res) => {
    const token = extractBearerToken(req);
    const user = token ? authStore.getUserByToken(token) : null;
    notificationStore.markAsRead(req.params.id, user?.id ?? null);
    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // Public Patient Endpoints (Zero-Leak Policy)
  // ------------------------------------------------------------------

  app.get('/api/rx/:token', (req, res) => {
    const preview = rxStore.getPublicPrescription(req.params.token);
    if (!preview) {
      res.status(404).json({ error: 'Prescription link not found.' });
      return;
    }
    res.json(preview);
  });

  app.get('/api/rx/:token/status', (req, res) => {
    const status = rxStore.getPrescriptionStatus(req.params.token);
    if (!status) {
      res.status(404).json({ error: 'Prescription link not found.' });
      return;
    }
    res.json(status);
  });

  app.post('/api/rx/:token/submit-payment', async (req, res) => {
    const rawTrxInput = String(req.body?.rawTrxInput ?? '');
    const senderPhone = String(req.body?.senderPhone ?? '');

    const result = rxStore.submitPatientPayment(req.params.token, {
      rawTrxInput,
      senderPhone,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    patientStore.updateVisitPaymentStatusByRxToken(req.params.token, result.preview.paymentStatus);

    const fullRx = rxStore.getPrescriptionByToken(req.params.token);
    const baseUrl = resolveAppBaseUrl(req);
    const targetEmail =
      fullRx?.doctorEmail ||
      fullRx?.doctor.email ||
      rxStore.listStudioPrescriptions().doctorProfile.email ||
      'doctor@kumarsmed.com';

    notificationStore.publish({
      category: 'rx',
      title: `bKash TrxID submitted · ${fullRx?.doctor.name || 'Doctor'}`,
      body: `${result.preview.patientName} submitted TrxID ${result.preview.submittedTrxId ?? ''} (৳${result.preview.feeBdt}) for ${result.preview.rxCode}.`,
      actorName: result.preview.patientName,
      targetUserId: fullRx?.doctorUserId ?? null,
      linkPath: '/studio/prescriptions',
      severity: 'warning',
    });

    if (fullRx && fullRx.emailActionToken) {
      const confirmUrl = `${baseUrl}/rx-confirm/${encodeURIComponent(fullRx.token)}?code=${encodeURIComponent(fullRx.emailActionToken)}&intent=confirm`;
      const patientViewUrl = `${baseUrl}/rx/${encodeURIComponent(fullRx.token)}`;
      try {
        await emailService.sendDoctorPaymentEmail({
          token: fullRx.token,
          rxCode: fullRx.rxCode,
          toEmail: targetEmail,
          doctorUserId: fullRx.doctorUserId,
          doctorName: fullRx.doctor.name,
          patientName: fullRx.patientName,
          feeBdt: fullRx.feeBdt,
          submittedTrxId: result.preview.submittedTrxId ?? '',
          submittedSenderPhone: result.preview.submittedSenderPhone ?? '',
          confirmUrl,
          patientViewUrl,
        });
      } catch {
        // never fail patient payment submission if email transport fails
      }
    }

    res.json(result.preview);
  });

  // ------------------------------------------------------------------
  // Passwordless Email Confirmation Action Endpoints (Signed Code Token)
  // ------------------------------------------------------------------

  app.get('/api/rx/:token/email-action', (req, res) => {
    const code = String(req.query.code || '');
    const result = rxStore.getEmailActionPreview(req.params.token, code);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json(result.preview);
  });

  app.post('/api/rx/:token/email-action/confirm', (req, res) => {
    const code = String(req.body?.code || req.query.code || '');
    const result = rxStore.confirmByEmailAction(req.params.token, code);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    patientStore.syncFromPrescription(result.prescription);

    if (!result.alreadyConfirmed) {
      notificationStore.publish({
        category: 'rx',
        title: 'Payment confirmed via Email Link',
        body: `${result.prescription.rxCode} unlocked for ${result.prescription.patientName} (TrxID ${result.prescription.submittedTrxId ?? ''}).`,
        actorName: result.prescription.doctor.name,
        targetUserId: result.prescription.doctorUserId ?? null,
        linkPath: '/studio/prescriptions',
        severity: 'success',
      });
    }

    res.json({
      ...result.preview,
      alreadyConfirmed: result.alreadyConfirmed,
    });
  });

  app.post('/api/rx/:token/email-action/reject', (req, res) => {
    const code = String(req.body?.code || req.query.code || '');
    const reason = String(req.body?.reason ?? 'TrxID not found');
    const result = rxStore.rejectByEmailAction(req.params.token, code, reason);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    patientStore.syncFromPrescription(result.prescription);

    notificationStore.publish({
      category: 'rx',
      title: 'bKash verification rejected via Email Link',
      body: `${result.prescription.rxCode} rejected (${reason}). Patient can resubmit TrxID.`,
      actorName: result.prescription.doctor.name,
      targetUserId: result.prescription.doctorUserId ?? null,
      linkPath: '/studio/prescriptions',
      severity: 'alert',
    });

    res.json(result.preview);
  });

  // ------------------------------------------------------------------
  // User Management Endpoints (Admin & Superadmin)
  // ------------------------------------------------------------------

  app.get('/api/studio/users', requireUserManagementAccess, (_req, res) => {
    res.json({ users: authStore.listUsers() });
  });

  app.patch('/api/studio/users/:id/role', requireUserManagementAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const nextRoleId = String(req.body?.roleId ?? '').trim();
    const nextRoleName =
      typeof req.body?.roleName === 'string' ? req.body.roleName.trim() : undefined;

    if (!nextRoleId) {
      res.status(400).json({ error: 'Target roleId is required.' });
      return;
    }

    const result = authStore.updateUserRole({
      targetUserId: req.params.id,
      nextRoleId,
      nextRoleName,
      actorRoleId: caller.roleId,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    notificationStore.publish({
      category: 'auth',
      title: 'User role updated',
      body: `${result.user.fullName} assigned to ${result.user.roleName} by ${caller.name}.`,
      actorName: caller.name,
      targetUserId: result.user.id,
      linkPath: '/studio/users',
      severity: 'info',
    });

    res.json({ user: result.user });
  });

  app.post('/api/studio/users', requireUserManagementAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const result = authStore.createManagedUser({
      fullName: String(req.body?.fullName ?? ''),
      email: String(req.body?.email ?? ''),
      password: String(req.body?.password ?? ''),
      roleId: String(req.body?.roleId ?? 'author'),
      roleName: typeof req.body?.roleName === 'string' ? req.body.roleName.trim() : undefined,
      actorRoleId: caller.roleId,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    notificationStore.publish({
      category: 'auth',
      title: 'Primary role account created',
      body: `${result.user.fullName} (${result.user.roleName}) created by ${caller.name}.`,
      actorName: caller.name,
      targetUserId: result.user.id,
      linkPath: '/studio/users',
      severity: 'success',
    });

    res.status(201).json({ user: result.user });
  });

  app.patch('/api/studio/users/:id/password', requireUserManagementAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const result = authStore.setUserPassword({
      targetUserId: req.params.id,
      password: String(req.body?.password ?? ''),
      actorRoleId: caller.roleId,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    notificationStore.publish({
      category: 'auth',
      title: 'Account login password updated',
      body: `Email/password login credentials updated for ${result.user.fullName} by ${caller.name}.`,
      actorName: caller.name,
      targetUserId: result.user.id,
      linkPath: '/studio/users',
      severity: 'info',
    });

    res.json({ user: result.user });
  });

  // ------------------------------------------------------------------
  // Doctor / Studio Endpoints (RBAC + Per-User Isolation Protected)
  // ------------------------------------------------------------------

  app.get('/api/studio/patients', requirePatientsAccess, (_req, res) => {
    const caller = getStudioCaller(res);
    res.json({ patients: patientStore.listPatients(caller.scope) });
  });

  app.get('/api/studio/patients/:id', requirePatientsAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const result = patientStore.getPatientDetailForScope(req.params.id, caller.scope);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json(result.detail);
  });

  app.post('/api/studio/patients', requirePatientsAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const result = patientStore.createPatient(
      {
        ...(req.body ?? {}),
        ownerUserId: caller.userId,
        ownerName: caller.name,
        doctorName: req.body?.doctorName || caller.name,
      },
      caller.scope
    );
    if (!result.ok) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }

    notificationStore.publish({
      category: 'rx',
      title: 'New patient chart registered',
      body: `${result.detail.patient.fullName} (${result.detail.patient.mrn}) added to Patient Directory.`,
      actorName: caller.name,
      targetUserId: caller.userId,
      linkPath: '/studio/patients',
      severity: 'info',
    });

    res.status(201).json(result.detail);
  });

  app.put('/api/studio/patients/:id', requirePatientsAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const result = patientStore.updatePatient(req.params.id, req.body ?? {}, caller.scope);
    if (!result.ok) {
      res.status(result.status ?? 404).json({ error: result.error });
      return;
    }
    res.json(result.detail);
  });

  app.post('/api/studio/patients/:id/visits', requirePatientsAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const result = patientStore.addVisit(
      req.params.id,
      {
        ...(req.body ?? {}),
        doctorName: req.body?.doctorName || caller.name,
      },
      caller.scope
    );
    if (!result.ok) {
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }

    notificationStore.publish({
      category: 'rx',
      title: 'Clinical visit recorded',
      body: `${result.detail.patient.fullName} (${result.detail.patient.mrn}): ${result.detail.visits[0]?.title ?? 'Follow-up note'}.`,
      actorName: caller.name,
      targetUserId: result.detail.patient.ownerUserId ?? caller.userId,
      linkPath: '/studio/patients',
      severity: 'info',
    });

    res.status(201).json(result.detail);
  });

  app.get('/api/studio/rx', requireRxAccess, (_req, res) => {
    const caller = getStudioCaller(res);
    res.json(rxStore.listStudioPrescriptions(caller.scope));
  });

  app.get('/api/studio/rx/emails', requireRxAccess, (_req, res) => {
    const caller = getStudioCaller(res);
    res.json({ emails: emailService.listOutboxEmails(30, caller.scope) });
  });

  app.post('/api/studio/rx', requireRxAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const payload = { ...(req.body ?? {}) };
    if (!caller.isPrivileged || !payload.doctorUserId) {
      payload.doctorUserId = caller.userId;
    }
    if (!payload.doctorEmail && caller.email) {
      payload.doctorEmail = caller.email;
    }
    if (!payload.doctorOverride?.name) {
      payload.doctorOverride = {
        ...(payload.doctorOverride ?? {}),
        userId: payload.doctorUserId,
        name: caller.name,
      };
    }

    const result = rxStore.createPrescription(payload);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }

    const linkedPatient = patientStore.syncFromPrescription(result.prescription, {
      patientId: typeof req.body?.patientId === 'string' ? req.body.patientId : undefined,
      ownerUserId: result.prescription.doctorUserId,
      ownerName: result.prescription.doctor.name,
      bloodGroup: typeof req.body?.bloodGroup === 'string' ? req.body.bloodGroup : undefined,
      allergies: typeof req.body?.allergies === 'string' ? req.body.allergies : undefined,
      chronicConditions:
        typeof req.body?.chronicConditions === 'string' ? req.body.chronicConditions : undefined,
    });

    notificationStore.publish({
      category: 'rx',
      title: 'New Digital Rx created',
      body: `${result.prescription.rxCode} for ${result.prescription.patientName} (৳${result.prescription.feeBdt}) · Chart ${linkedPatient.mrn}.`,
      actorName: result.prescription.doctor.name,
      targetUserId: result.prescription.doctorUserId ?? null,
      linkPath: '/studio/patients',
      severity: 'info',
    });

    res.status(201).json(result.prescription);
  });

  app.put('/api/studio/rx/profile', requireRxAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const updated = rxStore.updateDoctorRxProfile(req.body ?? {}, caller.userId);
    res.json(updated);
  });

  app.put('/api/studio/rx/settings', requireRxAccess, (req, res) => {
    const enabled = Boolean(req.body?.autoUnlockAfterOneHour);
    const globalAutoUnlockAfterOneHour = rxStore.updateGlobalAutoUnlockDefault(enabled);
    res.json({ globalAutoUnlockAfterOneHour });
  });

  app.put('/api/studio/rx/:token', requireRxAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const result = rxStore.updatePrescription(
      req.params.token,
      req.body ?? {},
      caller.name,
      caller.scope
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    patientStore.syncFromPrescription(result.prescription);
    res.json(result.prescription);
  });

  app.post('/api/studio/rx/:token/verify', requireRxAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const result = rxStore.verifyPrescriptionPayment(
      req.params.token,
      caller.name,
      caller.scope
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    patientStore.syncFromPrescription(result.prescription);

    notificationStore.publish({
      category: 'rx',
      title: 'Payment confirmed & Rx unlocked',
      body: `${result.prescription.rxCode} unlocked for ${result.prescription.patientName} (TrxID ${result.prescription.submittedTrxId ?? ''}).`,
      actorName: caller.name,
      targetUserId: result.prescription.doctorUserId ?? null,
      linkPath: '/studio/prescriptions',
      severity: 'success',
    });

    res.json(result.prescription);
  });

  app.post('/api/studio/rx/:token/reject', requireRxAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const reason = String(req.body?.reason ?? 'TrxID not found');
    const result = rxStore.rejectPrescriptionPayment(
      req.params.token,
      reason,
      caller.name,
      caller.scope
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    patientStore.syncFromPrescription(result.prescription);

    notificationStore.publish({
      category: 'rx',
      title: 'bKash verification rejected',
      body: `${result.prescription.rxCode} rejected (${reason}). Patient can resubmit TrxID.`,
      actorName: caller.name,
      targetUserId: result.prescription.doctorUserId ?? null,
      linkPath: '/studio/prescriptions',
      severity: 'alert',
    });

    res.json(result.prescription);
  });

  app.post('/api/studio/rx/:token/mark-unpaid', requireRxAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const feeBdt =
      typeof req.body?.feeBdt === 'number' && Number.isFinite(req.body.feeBdt)
        ? req.body.feeBdt
        : undefined;
    const result = rxStore.markPrescriptionUnpaid(
      req.params.token,
      { feeBdt, actorName: caller.name },
      caller.scope
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    patientStore.syncFromPrescription(result.prescription);

    notificationStore.publish({
      category: 'rx',
      title: 'Prescription marked as unpaid',
      body: `${result.prescription.rxCode} for ${result.prescription.patientName} reverted to Unpaid (৳${result.prescription.feeBdt}).`,
      actorName: caller.name,
      targetUserId: result.prescription.doctorUserId ?? null,
      linkPath: '/studio/prescriptions',
      severity: 'info',
    });

    res.json(result.prescription);
  });

  app.post('/api/studio/rx/:token/make-free', requireRxAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const result = rxStore.makePrescriptionFree(
      req.params.token,
      caller.name,
      caller.scope
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    patientStore.syncFromPrescription(result.prescription);

    notificationStore.publish({
      category: 'rx',
      title: 'Free prescription unlocked',
      body: `${result.prescription.rxCode} for ${result.prescription.patientName} set to Free (৳0) and unlocked.`,
      actorName: caller.name,
      targetUserId: result.prescription.doctorUserId ?? null,
      linkPath: '/studio/prescriptions',
      severity: 'success',
    });

    res.json(result.prescription);
  });

  app.post('/api/studio/rx/:token/auto-unlock', requireRxAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const enabled = Boolean(req.body?.enabled);
    const result = rxStore.setAutoUnlockOption(
      req.params.token,
      enabled,
      caller.name,
      caller.scope
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    patientStore.syncFromPrescription(result.prescription);
    res.json(result.prescription);
  });

  app.post('/api/studio/rx/templates', requireRxAccess, (req, res) => {
    const caller = getStudioCaller(res);
    const name = String(req.body?.name ?? '').trim();
    if (!name) {
      res.status(400).json({ error: 'Template name is required.' });
      return;
    }
    const created = rxStore.saveTemplate({
      name,
      category: String(req.body?.category ?? 'Custom'),
      diagnosis: String(req.body?.diagnosis ?? ''),
      advice: String(req.body?.advice ?? ''),
      medicines: Array.isArray(req.body?.medicines) ? req.body.medicines : [],
      ownerUserId: caller.userId,
    });
    res.status(201).json(created);
  });

  return app;
}
