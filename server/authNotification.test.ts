import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuthStore } from './authStore.ts';
import { createNotificationStore } from './notificationStore.ts';
import { createSqliteDatabase } from './sqliteDb.ts';

test('SQLite authStore hashes passwords, prevents duplicate email, and issues verifiable Bearer tokens', () => {
  const db = createSqliteDatabase(':memory:');
  const auth = createAuthStore(db);

  const reg = auth.registerWithEmail({
    fullName: 'Dr. Rafiqul Islam',
    email: 'rafiq@kumarsmed.com',
    password: 'StrongPassword2026!',
    accountType: 'patient',
  });
  assert.equal(reg.ok, true);
  if (!reg.ok) return;

  assert.equal(reg.user.email, 'rafiq@kumarsmed.com');
  assert.equal('passwordHash' in reg.user, false);

  const dup = auth.registerWithEmail({
    fullName: 'Duplicate User',
    email: 'rafiq@kumarsmed.com',
    password: 'StrongPassword2026!',
  });
  assert.equal(dup.ok, false);
  if (!dup.ok) assert.equal(dup.status, 409);

  const badLogin = auth.loginWithEmail({
    email: 'rafiq@kumarsmed.com',
    password: 'WrongPassword!',
  });
  assert.equal(badLogin.ok, false);

  const goodLogin = auth.loginWithEmail({
    email: 'rafiq@kumarsmed.com',
    password: 'StrongPassword2026!',
  });
  assert.equal(goodLogin.ok, true);
  if (!goodLogin.ok) return;

  const verified = auth.getUserByToken(goodLogin.token);
  assert.equal(verified?.id, reg.user.id);

  auth.revokeToken(goodLogin.token);
  assert.equal(auth.getUserByToken(goodLogin.token), null);
});

test('SQLite authStore upserts Google users and enforces first-run Admin claim lock', () => {
  const db = createSqliteDatabase(':memory:');
  const auth = createAuthStore(db);

  const g1 = auth.upsertGoogleUser({
    sub: 'google-sub-12345',
    email: 'redoy@example.com',
    name: 'Redoy Kumar Das',
    picture: 'https://example.com/avatar.jpg',
  });
  assert.equal(g1.isNewUser, true);
  assert.equal(g1.user.provider, 'google');

  const g2 = auth.upsertGoogleUser({
    sub: 'google-sub-12345',
    email: 'redoy@example.com',
    name: 'Redoy K. Das',
  });
  assert.equal(g2.isNewUser, false);
  assert.equal(g2.user.id, g1.user.id);

  assert.equal(auth.isAdminClaimed(), false);
  const claimed = auth.claimAdminPasscode(g1.user.id, 'SuperSecretAdmin99');
  assert.equal(claimed.ok, true);
  if (claimed.ok) {
    assert.equal(claimed.firstClaim, true);
    assert.equal(claimed.user.roleId, 'admin');
  }
  assert.equal(auth.isAdminClaimed(), true);

  const wrongClaim = auth.claimAdminPasscode(g1.user.id, 'WrongPasscode123');
  assert.equal(wrongClaim.ok, false);
});

test('SQLite notificationStore publishes events to subscribers and tracks per-viewer read state', () => {
  const db = createSqliteDatabase(':memory:');
  const store = createNotificationStore(db);

  const received: string[] = [];
  const unsubscribe = store.subscribe((ev) => {
    if (ev.type === 'notification:new') received.push(ev.notification.title);
  });

  const created = store.publish({
    category: 'auth',
    title: 'Welcome Dr. Patel',
    body: 'Signed in via Google',
    actorName: 'Dr. Patel',
    severity: 'success',
  });

  assert.deepEqual(received, ['Welcome Dr. Patel']);
  const listBefore = store.listForViewer('usr-1');
  const foundBefore = listBefore.find((n) => n.id === created.id);
  assert.equal(foundBefore?.read, false);

  store.markAsRead(created.id, 'usr-1');
  const listAfter = store.listForViewer('usr-1');
  const foundAfter = listAfter.find((n) => n.id === created.id);
  assert.equal(foundAfter?.read, true);

  // Guest viewer still sees unread independently
  const guestView = store.listForViewer(null).find((n) => n.id === created.id);
  assert.equal(guestView?.read, false);

  unsubscribe();
});

test('SQLite authStore lists 5 workspace roles and enforces Admin vs Superadmin role assignment safeguards', () => {
  const db = createSqliteDatabase(':memory:');
  const auth = createAuthStore(db);

  const users = auth.listUsers();
  assert.equal(users.length >= 5, true);
  assert.ok(users.some((u) => u.id === 'usr-superadmin' && u.roleId === 'superadmin'));
  assert.ok(users.some((u) => u.id === 'usr-special-author' && u.roleId === 'special-author'));

  // Author cannot manage roles
  const authorDenied = auth.updateUserRole({
    targetUserId: 'usr-reader',
    nextRoleId: 'author',
    actorRoleId: 'author',
  });
  assert.equal(authorDenied.ok, false);
  if (!authorDenied.ok) assert.equal(authorDenied.status, 403);

  // Admin cannot assign or modify Superadmin
  const adminPromoteDenied = auth.updateUserRole({
    targetUserId: 'usr-author',
    nextRoleId: 'superadmin',
    actorRoleId: 'admin',
  });
  assert.equal(adminPromoteDenied.ok, false);
  if (!adminPromoteDenied.ok) assert.equal(adminPromoteDenied.status, 403);

  const adminModifySuperDenied = auth.updateUserRole({
    targetUserId: 'usr-superadmin',
    nextRoleId: 'admin',
    actorRoleId: 'admin',
  });
  assert.equal(adminModifySuperDenied.ok, false);
  if (!adminModifySuperDenied.ok) assert.equal(adminModifySuperDenied.status, 403);

  // Admin can promote Reader -> Senior Medical Author
  const adminPromoteOk = auth.updateUserRole({
    targetUserId: 'usr-reader',
    nextRoleId: 'special-author',
    actorRoleId: 'admin',
  });
  assert.equal(adminPromoteOk.ok, true);
  if (adminPromoteOk.ok) {
    assert.equal(adminPromoteOk.user.roleId, 'special-author');
    assert.equal(adminPromoteOk.user.roleName, 'Senior Medical Author');
  }

  // Sole Superadmin cannot be demoted
  const soleSuperDemote = auth.updateUserRole({
    targetUserId: 'usr-superadmin',
    nextRoleId: 'admin',
    actorRoleId: 'superadmin',
  });
  assert.equal(soleSuperDemote.ok, false);
  if (!soleSuperDemote.ok) assert.equal(soleSuperDemote.status, 409);
});

test('SQLite authStore restricts Google new users to Reader and supports Admin/Superadmin primary user creation and password updates', () => {
  const db = createSqliteDatabase(':memory:');
  const auth = createAuthStore(db);

  // Google self-registration strictly assigns Reader (normal-user)
  const readerGoogle = auth.upsertGoogleUser({
    sub: 'google-reader-001',
    email: 'reader.gmail@gmail.com',
    name: 'Gmail Reader',
  });
  assert.equal(readerGoogle.isNewUser, true);
  assert.equal(readerGoogle.user.roleId, 'normal-user');
  assert.equal(readerGoogle.user.roleName, 'Reader');

  // Non-admin cannot create managed primary users or set passwords
  const authorCreateDenied = auth.createManagedUser({
    fullName: 'Dr. Blocked',
    email: 'blocked@kumarsmed.com',
    password: 'StrongPassword2026!',
    roleId: 'author',
    actorRoleId: 'author',
  });
  assert.equal(authorCreateDenied.ok, false);
  if (!authorCreateDenied.ok) assert.equal(authorCreateDenied.status, 403);

  // Admin cannot create Superadmin account
  const adminCreateSuperDenied = auth.createManagedUser({
    fullName: 'Rogue Super',
    email: 'rogue@kumarsmed.com',
    password: 'StrongPassword2026!',
    roleId: 'superadmin',
    actorRoleId: 'admin',
  });
  assert.equal(adminCreateSuperDenied.ok, false);
  if (!adminCreateSuperDenied.ok) assert.equal(adminCreateSuperDenied.status, 403);

  // Admin creates Senior Medical Author with email & password login
  const created = auth.createManagedUser({
    fullName: 'Dr. Nadia Rahman',
    email: 'nadia@kumarsmed.com',
    password: 'PrimaryStaffPassword99!',
    roleId: 'special-author',
    actorRoleId: 'admin',
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  assert.equal(created.user.roleId, 'special-author');
  assert.equal(created.user.roleName, 'Senior Medical Author');

  // Created primary user can immediately log in via email & password
  const loginNew = auth.loginWithEmail({
    email: 'nadia@kumarsmed.com',
    password: 'PrimaryStaffPassword99!',
  });
  assert.equal(loginNew.ok, true);
  if (loginNew.ok) {
    assert.equal(loginNew.user.id, created.user.id);
    assert.equal(loginNew.user.roleId, 'special-author');
  }

  // Subsequent Google sign-in for same email preserves existing Senior Medical Author role
  const googleLinked = auth.upsertGoogleUser({
    sub: 'google-nadia-sub',
    email: 'nadia@kumarsmed.com',
    name: 'Dr. Nadia Rahman',
  });
  assert.equal(googleLinked.isNewUser, false);
  assert.equal(googleLinked.user.roleId, 'special-author');

  // Admin cannot update Superadmin password, but can set password for seeded Admin
  const adminSetSuperPwDenied = auth.setUserPassword({
    targetUserId: 'usr-superadmin',
    password: 'NewAdminPassword99!',
    actorRoleId: 'admin',
  });
  assert.equal(adminSetSuperPwDenied.ok, false);
  if (!adminSetSuperPwDenied.ok) assert.equal(adminSetSuperPwDenied.status, 403);

  const adminSetPwOk = auth.setUserPassword({
    targetUserId: 'usr-admin',
    password: 'AdminLoginPass2026!',
    actorRoleId: 'admin',
  });
  assert.equal(adminSetPwOk.ok, true);

  const adminEmailLogin = auth.loginWithEmail({
    email: 'admin@kumarsmed.com',
    password: 'AdminLoginPass2026!',
  });
  assert.equal(adminEmailLogin.ok, true);
  if (adminEmailLogin.ok) {
    assert.equal(adminEmailLogin.user.roleId, 'admin');
  }
});
