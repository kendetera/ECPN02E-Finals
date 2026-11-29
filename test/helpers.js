// Starts the real Express app on a random port over an in-memory store.
import bcrypt from 'bcryptjs';
import { createApp } from '../server/app.js';
import { createMemoryStore } from '../server/store/memory.js';

export const hash = (pw) => bcrypt.hashSync(pw, 4);

export const ADMIN = { id: 'u-admin', username: 'admin', password_hash: hash('admin-pass'), role: 'admin', user_status: 'Active' };
export const CASHIER = { id: 'u-cash', username: 'maria', password_hash: hash('cash-pass'), role: 'cashier', user_status: 'Active' };

export async function startApp(seed = {}) {
  const store = createMemoryStore({ users: [ADMIN, CASHIER], ...seed });
  const server = createApp({ store }).listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const call = async (path, { method = 'GET', body, cookie } = {}) => {
    const res = await fetch(base + path, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    return { status: res.status, data, cookie: res.headers.get('set-cookie')?.split(';')[0] };
  };

  const login = async (username, password) => {
    const r = await call('/api/auth/login', { method: 'POST', body: { username, password } });
    if (r.status !== 200) throw new Error(`login failed: ${r.status} ${JSON.stringify(r.data)}`);
    return r.cookie;
  };

  return { base, store, call, login, close: () => new Promise((r) => server.close(r)) };
}
