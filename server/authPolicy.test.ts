import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from './app.ts';

test('HTTP auth policy disables public email/password registration and protects Studio user creation/password routes', async () => {
  const app = createApp();
  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });

  try {
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    // 1. Public email/password registration is blocked (Gmail Reader only)
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Public User',
        email: 'public@example.com',
        password: 'StrongPassword2026!',
        accountType: 'contributor',
      }),
    });
    assert.equal(regRes.status, 403);
    const regJson = (await regRes.json()) as { error?: string };
    assert.match(regJson.error ?? '', /Gmail only/i);

    // 2. Non-admin Author cannot call POST /api/studio/users or PATCH password
    const authorCreateRes = await fetch(`${baseUrl}/api/studio/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-studio-role': 'author',
        'x-studio-actor': 'Hannah Brooks',
      },
      body: JSON.stringify({
        fullName: 'Blocked Author',
        email: 'blocked@kumarsmed.com',
        password: 'StrongPassword2026!',
        roleId: 'author',
      }),
    });
    assert.equal(authorCreateRes.status, 403);

    // 3. Admin cannot create a Superadmin or update a Superadmin password
    const adminSuperCreateRes = await fetch(`${baseUrl}/api/studio/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-studio-role': 'admin',
        'x-studio-actor': 'Dr. Ananya Patel',
      },
      body: JSON.stringify({
        fullName: 'Escalated Admin',
        email: 'escalated@kumarsmed.com',
        password: 'StrongPassword2026!',
        roleId: 'superadmin',
      }),
    });
    assert.equal(adminSuperCreateRes.status, 403);

    const adminSuperPwRes = await fetch(`${baseUrl}/api/studio/users/usr-superadmin/password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-studio-role': 'admin',
        'x-studio-actor': 'Dr. Ananya Patel',
      },
      body: JSON.stringify({ password: 'NewSuperPassword2026!' }),
    });
    assert.equal(adminSuperPwRes.status, 403);

    // 4. Weak password validation returns 400
    const weakPwRes = await fetch(`${baseUrl}/api/studio/users/usr-author/password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-studio-role': 'admin',
        'x-studio-actor': 'Dr. Ananya Patel',
      },
      body: JSON.stringify({ password: '123' }),
    });
    assert.equal(weakPwRes.status, 400);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
