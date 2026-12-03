import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from './app.ts';

test('Gmail proxy endpoints enforce Bearer token and validate message ID / recipient inputs', async () => {
  const app = createApp();
  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });

  try {
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    // 1. Missing Bearer token returns 401
    const unauthList = await fetch(`${baseUrl}/api/gmail/messages`);
    assert.equal(unauthList.status, 401);

    const unauthSend = await fetch(`${baseUrl}/api/gmail/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: 'patient@example.com',
        subject: 'Rx',
        textBody: 'Link',
      }),
    });
    assert.equal(unauthSend.status, 401);

    // 2. Invalid Gmail message ID returns 400 before contacting Gmail
    const badId = await fetch(`${baseUrl}/api/gmail/messages/bad$id`, {
      headers: { Authorization: 'Bearer fake-token' },
    });
    assert.equal(badId.status, 400);

    // 3. Invalid recipient / CRLF injection rejected with 400 before sending
    const badSend = await fetch(`${baseUrl}/api/gmail/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer fake-token',
      },
      body: JSON.stringify({
        to: 'patient@example.com\r\nBcc: evil@attacker.test',
        subject: 'Rx',
        textBody: 'Body',
      }),
    });
    assert.equal(badSend.status, 400);

    // 4. Auth status reports Firebase Google auth configured cleanly
    const statusRes = await fetch(`${baseUrl}/api/auth/status`);
    assert.equal(statusRes.status, 200);
    const statusJson = (await statusRes.json()) as { googleOAuthConfigured?: boolean };
    assert.equal(statusJson.googleOAuthConfigured, true);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
