import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { AuthProviderKind, AuthUser } from '../src/types/auth.ts';
import { computeAvatarInitials, isValidEmail, validatePasswordStrength } from '../src/utils/authLogic.ts';
import { sqliteDb } from './sqliteDb.ts';

interface UserRow {
  id: string;
  full_name: string;
  email: string;
  password_hash: string | null;
  provider: AuthProviderKind;
  google_sub: string | null;
  avatar_url: string | null;
  birth_date: string | null;
  role_id: string;
  role_name: string;
  created_at: string;
  last_login_at: string;
}

export type RegisterAccountType = 'patient' | 'contributor';

export const CANONICAL_ROLE_NAMES: Record<string, string> = {
  superadmin: 'Superadmin',
  admin: 'Admin',
  'special-author': 'Senior Medical Author',
  author: 'Author',
  'normal-user': 'Reader',
};

function resolveCanonicalRoleName(roleId: string, fallbackName?: string): string {
  const cleanId = String(roleId || '').trim().toLowerCase();
  if (CANONICAL_ROLE_NAMES[cleanId]) {
    return CANONICAL_ROLE_NAMES[cleanId];
  }
  return String(fallbackName || roleId || 'Reader').trim() || 'Reader';
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function toPublicUser(row: UserRow): AuthUser {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    provider: row.provider,
    roleId: row.role_id,
    roleName: resolveCanonicalRoleName(row.role_id, row.role_name),
    avatarInitials: computeAvatarInitials(row.full_name),
    avatarUrl: row.avatar_url || undefined,
    birthDate: row.birth_date || undefined,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

export function createAuthStore(db: DatabaseSync) {
  const findUserByEmailStmt = db.prepare('SELECT * FROM users WHERE email = ?');
  const findUserByIdStmt = db.prepare('SELECT * FROM users WHERE id = ?');
  const findUserByGoogleSubStmt = db.prepare('SELECT * FROM users WHERE google_sub = ?');
  const listUsersStmt = db.prepare('SELECT * FROM users ORDER BY created_at ASC, rowid ASC');
  const countUsersByRoleStmt = db.prepare('SELECT COUNT(*) AS cnt FROM users WHERE role_id = ?');
  const insertUserStmt = db.prepare(`
    INSERT INTO users (
      id, full_name, email, password_hash, provider, google_sub, avatar_url,
      role_id, role_name, created_at, last_login_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertSeedUserStmt = db.prepare(`
    INSERT OR IGNORE INTO users (
      id, full_name, email, password_hash, provider, google_sub, avatar_url,
      role_id, role_name, created_at, last_login_at
    ) VALUES (?, ?, ?, NULL, 'email', NULL, NULL, ?, ?, ?, ?)
  `);
  const updateLoginStmt = db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?');
  const updateGoogleProfileStmt = db.prepare(`
    UPDATE users
    SET full_name = ?, google_sub = COALESCE(?, google_sub), avatar_url = COALESCE(?, avatar_url), last_login_at = ?
    WHERE id = ?
  `);
  const updateUserRoleStmt = db.prepare('UPDATE users SET role_id = ?, role_name = ? WHERE id = ?');
  const updateUserPasswordStmt = db.prepare('UPDATE users SET password_hash = ? WHERE id = ?');
  const updateUserProfileStmt = db.prepare('UPDATE users SET full_name = ?, avatar_url = ?, birth_date = ? WHERE id = ?');
  const insertSessionStmt = db.prepare(`
    INSERT INTO sessions (token_hash, user_id, created_at, expires_at)
    VALUES (?, ?, ?, ?)
  `);
  const findSessionUserStmt = db.prepare(`
    SELECT u.*
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?
  `);
  const deleteSessionStmt = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
  const getSettingStmt = db.prepare('SELECT value FROM app_settings WHERE key = ?');
  const upsertSettingStmt = db.prepare(`
    INSERT INTO app_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);

  // Normalize legacy role labels & ensure default 5-role workspace accounts exist
  db.exec(`
    UPDATE users SET role_name = 'Reader' WHERE role_id = 'normal-user' AND role_name != 'Reader';
    UPDATE users SET role_name = 'Admin' WHERE role_id = 'admin' AND role_name = 'Admin / Medical Reviewer';
    UPDATE users SET role_id = 'admin', role_name = 'Admin' WHERE role_id = 'senior-medical-reviewer';
    UPDATE users SET role_id = 'author', role_name = 'Author' WHERE role_id = 'moderator';
  `);

  const nowIso = new Date().toISOString();
  const defaultWorkspaceAccounts = [
    {
      id: 'usr-superadmin',
      fullName: 'Dr. Rajesh Kumar',
      email: 'superadmin@kumarsmed.com',
      roleId: 'superadmin',
      roleName: 'Superadmin',
    },
    {
      id: 'usr-admin',
      fullName: 'Dr. Ananya Patel',
      email: 'admin@kumarsmed.com',
      roleId: 'admin',
      roleName: 'Admin',
    },
    {
      id: 'usr-special-author',
      fullName: 'Dr. Claire Dubois',
      email: 'claire.dubois@kumarsmed.com',
      roleId: 'special-author',
      roleName: 'Senior Medical Author',
    },
    {
      id: 'usr-author',
      fullName: 'Hannah Brooks, MS',
      email: 'hannah.brooks@kumarsmed.com',
      roleId: 'author',
      roleName: 'Author',
    },
    {
      id: 'usr-reader',
      fullName: 'Public Reader',
      email: 'reader@kumarsmed.com',
      roleId: 'normal-user',
      roleName: 'Reader',
    },
  ];
  for (const acct of defaultWorkspaceAccounts) {
    const existingByEmail = findUserByEmailStmt.get(acct.email) as UserRow | undefined;
    if (!existingByEmail) {
      insertSeedUserStmt.run(
        acct.id,
        acct.fullName,
        acct.email,
        acct.roleId,
        acct.roleName,
        nowIso,
        nowIso
      );
    }
  }

  function issueSession(userId: string): string {
    const rawToken = crypto.randomBytes(32).toString('base64url');
    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();
    const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    insertSessionStmt.run(tokenHash, userId, now.toISOString(), expires.toISOString());
    return rawToken;
  }

  return {
    registerWithEmail(input: {
      fullName: string;
      email: string;
      password: string;
      accountType?: RegisterAccountType;
    }):
      | { ok: true; user: AuthUser; token: string }
      | { ok: false; status: number; error: string } {
      const fullName = String(input.fullName || '').trim();
      const email = String(input.email || '').trim().toLowerCase();
      const password = String(input.password || '');

      if (fullName.length < 2 || fullName.length > 80) {
        return { ok: false, status: 400, error: 'Please enter your full name (2–80 characters).' };
      }
      if (!isValidEmail(email)) {
        return { ok: false, status: 400, error: 'Please enter a valid email address.' };
      }
      const pwCheck = validatePasswordStrength(password);
      if (!pwCheck.valid) {
        return {
          ok: false,
          status: 400,
          error: pwCheck.reason || 'Password does not meet minimum strength requirements.',
        };
      }

      const existing = findUserByEmailStmt.get(email) as UserRow | undefined;
      if (existing) {
        return {
          ok: false,
          status: 409,
          error: 'An account with this email already exists. Please sign in instead.',
        };
      }

      const accountType = input.accountType === 'contributor' ? 'contributor' : 'patient';
      const roleId = accountType === 'contributor' ? 'author' : 'normal-user';
      const roleName = accountType === 'contributor' ? 'Author' : 'Reader';
      const createdAt = new Date().toISOString();
      const id = `usr-${crypto.randomUUID()}`;
      const passwordHash = hashPasswordScrypt(password);

      insertUserStmt.run(
        id,
        fullName,
        email,
        passwordHash,
        'email',
        null,
        null,
        roleId,
        roleName,
        createdAt,
        createdAt
      );

      const created = findUserByIdStmt.get(id) as unknown as UserRow;
      const token = issueSession(id);
      return { ok: true, user: toPublicUser(created), token };
    },

    loginWithEmail(input: {
      email: string;
      password: string;
    }):
      | { ok: true; user: AuthUser; token: string }
      | { ok: false; status: number; error: string } {
      const email = String(input.email || '').trim().toLowerCase();
      const password = String(input.password || '');

      if (!isValidEmail(email) || !password) {
        return { ok: false, status: 400, error: 'Email and password are required.' };
      }

      const row = findUserByEmailStmt.get(email) as UserRow | undefined;
      if (!row) {
        return { ok: false, status: 401, error: 'Invalid email or password.' };
      }
      if (!row.password_hash) {
        return {
          ok: false,
          status: 401,
          error: 'This account uses Google Sign-In. Please continue with Google.',
        };
      }
      if (!verifyPasswordScrypt(password, row.password_hash)) {
        return { ok: false, status: 401, error: 'Invalid email or password.' };
      }

      const loginIso = new Date().toISOString();
      updateLoginStmt.run(loginIso, row.id);
      const updated = findUserByIdStmt.get(row.id) as unknown as UserRow;
      const token = issueSession(row.id);
      return { ok: true, user: toPublicUser(updated), token };
    },

    upsertGoogleUser(profile: {
      sub: string;
      email: string;
      name: string;
      picture?: string;
    }): { user: AuthUser; token: string; isNewUser: boolean } {
      const email = profile.email.trim().toLowerCase();
      const fullName = profile.name.trim() || email.split('@')[0];
      const loginIso = new Date().toISOString();

      let existing = findUserByGoogleSubStmt.get(profile.sub) as UserRow | undefined;
      if (!existing) {
        existing = findUserByEmailStmt.get(email) as UserRow | undefined;
      }

      if (existing) {
        updateGoogleProfileStmt.run(
          fullName,
          profile.sub,
          profile.picture || null,
          loginIso,
          existing.id
        );
        const updated = findUserByIdStmt.get(existing.id) as unknown as UserRow;
        const token = issueSession(existing.id);
        return { user: toPublicUser(updated), token, isNewUser: false };
      }

      const id = `usr-${crypto.randomUUID()}`;
      insertUserStmt.run(
        id,
        fullName,
        email,
        null,
        'google',
        profile.sub,
        profile.picture || null,
        'normal-user',
        'Reader',
        loginIso,
        loginIso
      );
      const created = findUserByIdStmt.get(id) as unknown as UserRow;
      const token = issueSession(id);
      return { user: toPublicUser(created), token, isNewUser: true };
    },

    getUserByToken(rawToken?: string | null): AuthUser | null {
      if (!rawToken) return null;
      const tokenHash = hashSessionToken(rawToken.trim());
      const checkIso = new Date().toISOString();
      const row = findSessionUserStmt.get(tokenHash, checkIso) as UserRow | undefined;
      return row ? toPublicUser(row) : null;
    },

    revokeToken(rawToken?: string | null): AuthUser | null {
      if (!rawToken) return null;
      const tokenHash = hashSessionToken(rawToken.trim());
      const checkIso = new Date().toISOString();
      const row = findSessionUserStmt.get(tokenHash, checkIso) as UserRow | undefined;
      deleteSessionStmt.run(tokenHash);
      return row ? toPublicUser(row) : null;
    },

    listUsers(): AuthUser[] {
      const rows = listUsersStmt.all() as unknown as UserRow[];
      return rows.map(toPublicUser);
    },

    getUserById(id: string): AuthUser | null {
      const row = findUserByIdStmt.get(id) as unknown as UserRow | undefined;
      return row ? toPublicUser(row) : null;
    },

    updateUserRole(input: {
      targetUserId: string;
      nextRoleId: string;
      nextRoleName?: string;
      actorRoleId: string;
    }):
      | { ok: true; user: AuthUser }
      | { ok: false; status: number; error: string } {
      const actorRole = String(input.actorRoleId || '').trim().toLowerCase();
      if (actorRole !== 'superadmin' && actorRole !== 'admin') {
        return {
          ok: false,
          status: 403,
          error: 'Only Admin or Superadmin can manage user roles.',
        };
      }

      const target = findUserByIdStmt.get(input.targetUserId) as UserRow | undefined;
      if (!target) {
        return { ok: false, status: 404, error: 'User account not found.' };
      }

      const cleanNextRoleId = String(input.nextRoleId || '').trim().toLowerCase();
      const allowedBuiltIn = new Set([
        'superadmin',
        'admin',
        'special-author',
        'author',
        'normal-user',
      ]);
      const isCustomRole = cleanNextRoleId.startsWith('role-');
      if (!allowedBuiltIn.has(cleanNextRoleId) && !isCustomRole) {
        return { ok: false, status: 400, error: 'Invalid role identifier.' };
      }

      if (target.role_id.toLowerCase() === 'superadmin' && actorRole !== 'superadmin') {
        return {
          ok: false,
          status: 403,
          error: 'Only Superadmin can modify another Superadmin account.',
        };
      }
      if (cleanNextRoleId === 'superadmin' && actorRole !== 'superadmin') {
        return {
          ok: false,
          status: 403,
          error: 'Only Superadmin can assign the Superadmin role.',
        };
      }

      if (target.role_id.toLowerCase() === 'superadmin' && cleanNextRoleId !== 'superadmin') {
        const countRow = countUsersByRoleStmt.get('superadmin') as { cnt: number };
        if (Number(countRow.cnt) <= 1) {
          return {
            ok: false,
            status: 409,
            error: 'Cannot demote the last remaining Superadmin account.',
          };
        }
      }

      const resolvedRoleName = resolveCanonicalRoleName(cleanNextRoleId, input.nextRoleName);
      updateUserRoleStmt.run(cleanNextRoleId, resolvedRoleName, target.id);
      const updated = findUserByIdStmt.get(target.id) as unknown as UserRow;
      return { ok: true, user: toPublicUser(updated) };
    },

    createManagedUser(input: {
      fullName: string;
      email: string;
      password: string;
      roleId: string;
      roleName?: string;
      actorRoleId: string;
    }):
      | { ok: true; user: AuthUser }
      | { ok: false; status: number; error: string } {
      const actorRole = String(input.actorRoleId || '').trim().toLowerCase();
      if (actorRole !== 'superadmin' && actorRole !== 'admin') {
        return {
          ok: false,
          status: 403,
          error: 'Only Admin or Superadmin can create managed user accounts.',
        };
      }

      const fullName = String(input.fullName || '').trim();
      const email = String(input.email || '').trim().toLowerCase();
      const password = String(input.password || '');
      const cleanRoleId = String(input.roleId || '').trim().toLowerCase();

      if (fullName.length < 2 || fullName.length > 80) {
        return { ok: false, status: 400, error: 'Please enter a full name (2–80 characters).' };
      }
      if (!isValidEmail(email)) {
        return { ok: false, status: 400, error: 'Please enter a valid email address.' };
      }

      const allowedBuiltIn = new Set([
        'superadmin',
        'admin',
        'special-author',
        'author',
        'normal-user',
      ]);
      const isCustomRole = cleanRoleId.startsWith('role-');
      if (!allowedBuiltIn.has(cleanRoleId) && !isCustomRole) {
        return { ok: false, status: 400, error: 'Invalid role identifier.' };
      }
      if (cleanRoleId === 'superadmin' && actorRole !== 'superadmin') {
        return {
          ok: false,
          status: 403,
          error: 'Only Superadmin can create a Superadmin account.',
        };
      }

      const pwCheck = validatePasswordStrength(password);
      if (!pwCheck.valid) {
        return {
          ok: false,
          status: 400,
          error: pwCheck.reason || 'Password does not meet minimum strength requirements.',
        };
      }

      const existing = findUserByEmailStmt.get(email) as UserRow | undefined;
      if (existing) {
        return {
          ok: false,
          status: 409,
          error: 'An account with this email already exists.',
        };
      }

      const id = `usr-${crypto.randomUUID()}`;
      const createdAt = new Date().toISOString();
      const resolvedRoleName = resolveCanonicalRoleName(cleanRoleId, input.roleName);
      insertUserStmt.run(
        id,
        fullName,
        email,
        hashPasswordScrypt(password),
        'email',
        null,
        null,
        cleanRoleId,
        resolvedRoleName,
        createdAt,
        createdAt
      );

      const created = findUserByIdStmt.get(id) as unknown as UserRow;
      return { ok: true, user: toPublicUser(created) };
    },

    setUserPassword(input: {
      targetUserId: string;
      password: string;
      actorRoleId: string;
    }):
      | { ok: true; user: AuthUser }
      | { ok: false; status: number; error: string } {
      const actorRole = String(input.actorRoleId || '').trim().toLowerCase();
      if (actorRole !== 'superadmin' && actorRole !== 'admin') {
        return {
          ok: false,
          status: 403,
          error: 'Only Admin or Superadmin can set account passwords.',
        };
      }

      const target = findUserByIdStmt.get(input.targetUserId) as UserRow | undefined;
      if (!target) {
        return { ok: false, status: 404, error: 'User account not found.' };
      }

      if (target.role_id.toLowerCase() === 'superadmin' && actorRole !== 'superadmin') {
        return {
          ok: false,
          status: 403,
          error: 'Only Superadmin can update a Superadmin password.',
        };
      }

      const password = String(input.password || '');
      const pwCheck = validatePasswordStrength(password);
      if (!pwCheck.valid) {
        return {
          ok: false,
          status: 400,
          error: pwCheck.reason || 'Password does not meet minimum strength requirements.',
        };
      }

      updateUserPasswordStmt.run(hashPasswordScrypt(password), target.id);
      const updated = findUserByIdStmt.get(target.id) as unknown as UserRow;
      return { ok: true, user: toPublicUser(updated) };
    },

    updateUserProfile(input: {
      userId: string;
      fullName: string;
      avatarUrl?: string;
      birthDate?: string;
    }):
      | { ok: true; user: AuthUser }
      | { ok: false; status: number; error: string } {
      const target = findUserByIdStmt.get(input.userId) as UserRow | undefined;
      if (!target) {
        return { ok: false, status: 404, error: 'User account not found.' };
      }

      const fullName = String(input.fullName || '').trim();
      if (fullName.length < 2 || fullName.length > 80) {
        return { ok: false, status: 400, error: 'Please enter a valid full name (2–80 characters).' };
      }

      const avatarUrl = String(input.avatarUrl || '').trim() || null;
      const birthDate = String(input.birthDate || '').trim() || null;

      updateUserProfileStmt.run(fullName, avatarUrl, birthDate, target.id);
      const updated = findUserByIdStmt.get(target.id) as unknown as UserRow;
      return { ok: true, user: toPublicUser(updated) };
    },

    isAdminClaimed(): boolean {
      const row = getSettingStmt.get('admin_claim_hash') as { value: string } | undefined;
      return Boolean(row?.value);
    },

    claimAdminPasscode(
      userId: string,
      passcode: string
    ):
      | { ok: true; user: AuthUser; firstClaim: boolean }
      | { ok: false; status: number; error: string } {
      const cleanPasscode = String(passcode || '');
      if (cleanPasscode.length < 8) {
        return { ok: false, status: 400, error: 'Admin passcode must be at least 8 characters.' };
      }

      const envPasscode = String(process.env.ADMIN_PASSCODE || '').trim();
      let firstClaim = false;

      if (envPasscode) {
        const a = Buffer.from(cleanPasscode, 'utf8');
        const b = Buffer.from(envPasscode, 'utf8');
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
          return { ok: false, status: 403, error: 'Invalid Admin passcode.' };
        }
      } else {
        const stored = getSettingStmt.get('admin_claim_hash') as { value: string } | undefined;
        if (!stored?.value) {
          upsertSettingStmt.run('admin_claim_hash', hashPasswordScrypt(cleanPasscode));
          firstClaim = true;
        } else if (!verifyPasswordScrypt(cleanPasscode, stored.value)) {
          return { ok: false, status: 403, error: 'Invalid Admin passcode.' };
        }
      }

      updateUserRoleStmt.run('admin', 'Admin', userId);
      const updated = findUserByIdStmt.get(userId) as UserRow | undefined;
      if (!updated) {
        return { ok: false, status: 404, error: 'Account not found.' };
      }
      return { ok: true, user: toPublicUser(updated), firstClaim };
    },
  };
}

export const authStore = createAuthStore(sqliteDb);
