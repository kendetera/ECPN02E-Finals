import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { setSession, clearSession, requireAuth } from '../auth.js';
import { ROLES } from '../roles.js';

export default function authRoutes(store) {
  const router = Router();
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    handler: (_req, res) =>
      res.status(429).json({ error: 'Too many login attempts. Wait 15 minutes, then try again.' }),
  });

  router.post('/login', loginLimiter, async (req, res) => {
    const { username, password } = req.body ?? {};
    if (!username || !password) return res.status(400).json({ error: 'Enter username and password' });

    const user = await store.users.findByUsername(username);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Wrong username or password' });
    }
    if ((user.user_status ?? 'Active') !== 'Active') {
      return res.status(403).json({ error: 'This account is inactive. Ask your admin to activate it.' });
    }
    setSession(res, user);
    res.json({ username: user.username, role: user.role, pages: ROLES[user.role] ?? [] });
  });

  router.post('/logout', (_req, res) => {
    clearSession(res);
    res.json({ ok: true });
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ username: req.user.username, role: req.user.role, pages: ROLES[req.user.role] ?? [] });
  });

  return router;
}
