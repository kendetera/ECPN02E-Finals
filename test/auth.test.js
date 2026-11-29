import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp, hash } from './helpers.js';

let app;
before(async () => {
  app = await startApp({
    users: [
      { id: 'u-admin', username: 'admin', password_hash: hash('admin-pass'), role: 'admin', user_status: 'Active' },
      { id: 'u-off', username: 'jun', password_hash: hash('jun-pass'), role: 'cashier', user_status: 'Inactive' },
    ],
  });
});

test('inactive account cannot log in, even with the right password', async () => {
  const r = await app.call('/api/auth/login', { method: 'POST', body: { username: 'jun', password: 'jun-pass' } });
  assert.equal(r.status, 403);
  assert.match(r.data.error, /inactive/i);
  assert.equal(r.cookie, undefined);
});
after(() => app.close());

test('health check answers', async () => {
  const r = await app.call('/api/health');
  assert.equal(r.status, 200);
  assert.deepEqual(r.data, { ok: true });
});

test('admin logs in and sees every page', async () => {
  const r = await app.call('/api/auth/login', { method: 'POST', body: { username: 'admin', password: 'admin-pass' } });
  assert.equal(r.status, 200);
  assert.equal(r.data.role, 'admin');
  assert.ok(r.data.pages.includes('payroll'));
  const me = await app.call('/api/auth/me', { cookie: r.cookie });
  assert.equal(me.data.username, 'admin');
});

test('wrong password is rejected', async () => {
  const r = await app.call('/api/auth/login', { method: 'POST', body: { username: 'admin', password: 'nope' } });
  assert.equal(r.status, 401);
});

test('unknown user is rejected', async () => {
  const r = await app.call('/api/auth/login', { method: 'POST', body: { username: 'ghost', password: 'x' } });
  assert.equal(r.status, 401);
});

test('pages need a session', async () => {
  const r = await app.call('/api/auth/me');
  assert.equal(r.status, 401);
});
