import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { requireAuth, requirePage } from '../auth.js';
import { ROLE_NAMES } from '../roles.js';
import { DuplicateError } from '../store/employees.js';
import { paginate } from '../paginate.js';

const STATUSES = ['Active', 'Inactive'];

// Never send password hashes to the browser.
const publicUser = (u) => u && {
  id: u.id, username: u.username, role: u.role, user_status: u.user_status ?? 'Active',
  employee_id: u.employee_id ?? null, created_at: u.created_at,
};

export default function userRoutes(store) {
  const router = Router();
  router.use(requireAuth);

  router.get('/roles', (_req, res) => res.json(ROLE_NAMES));

  // User Account Report: username, name, user type, status, employee number.
  router.get('/', requirePage('user-report'), async (req, res) => {
    const rows = await store.users.search(req.query.q);
    res.json(paginate(rows.map((u) => ({ ...publicUser(u), employee: u.employee ?? null })), req.query));
  });

  // Search on the User Account page: by Employee Number or by Username.
  router.get('/lookup', requirePage('user-account'), async (req, res) => {
    const number = String(req.query.employee_number ?? '').trim();
    const username = String(req.query.username ?? '').trim();
    if (number) {
      const employee = await store.employees.findByNumber(number);
      if (!employee) return res.status(404).json({ error: `No employee with Employee Number ${number}` });
      const account = await store.users.findByEmployeeId(employee.id);
      return res.json({ employee, account: publicUser(account) });
    }
    if (username) {
      const account = await store.users.findByUsername(username);
      if (!account) return res.status(404).json({ error: `No account with username ${username}` });
      const employee = account.employee_id ? await store.employees.findById(account.employee_id) : null;
      return res.json({ employee, account: publicUser(account) });
    }
    res.status(400).json({ error: 'Enter an Employee Number or a Username' });
  });

  // Validates the form shared by Save and Update. Returns the row to write, or sends an error.
  const validate = async (req, res, { isNew, existing }) => {
    const b = req.body ?? {};
    const username = String(b.username ?? '').trim();
    const password = String(b.password ?? '');
    const confirm = String(b.confirm_password ?? '');
    const number = String(b.employee_number ?? '').trim();

    if (!username) return res.status(400).json({ error: 'Enter a Username' }), null;
    if (isNew && !password) return res.status(400).json({ error: 'Enter a Password' }), null;
    if (password && password.length < 6) return res.status(400).json({ error: 'Password needs at least 6 characters' }), null;
    if (password !== confirm) return res.status(400).json({ error: 'Password and Confirm Password do not match' }), null;
    if (!ROLE_NAMES.includes(b.role)) return res.status(400).json({ error: 'Choose a User Type' }), null;
    if (!STATUSES.includes(b.user_status)) return res.status(400).json({ error: 'Choose a User Status' }), null;

    let employeeId = existing?.employee_id ?? null;
    if (number) {
      const employee = await store.employees.findByNumber(number);
      if (!employee) return res.status(404).json({ error: `No employee with Employee Number ${number}` }), null;
      const holder = await store.users.findByEmployeeId(employee.id);
      if (holder && holder.id !== existing?.id) {
        return res.status(409).json({ error: `Employee ${number} already has the account "${holder.username}"` }), null;
      }
      employeeId = employee.id;
    } else if (isNew) {
      return res.status(400).json({ error: 'Enter the Employee Number this account belongs to' }), null;
    }

    const row = { username, role: b.role, user_status: b.user_status, employee_id: employeeId };
    if (password) row.password_hash = await bcrypt.hash(password, 10);
    return row;
  };

  // SAVE: create a new account.
  router.post('/', requirePage('user-account'), async (req, res) => {
    const row = await validate(req, res, { isNew: true });
    if (!row) return;
    try {
      const saved = await store.users.create(row);
      res.json({ ok: true, account: publicUser(saved) });
    } catch (err) {
      if (err instanceof DuplicateError) return res.status(409).json({ error: `Username ${row.username} is already taken` });
      throw err;
    }
  });

  // UPDATE: change an existing account. A blank password keeps the current one.
  router.put('/:id', requirePage('user-account'), async (req, res) => {
    const existing = await store.users.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'That account no longer exists' });
    const row = await validate(req, res, { isNew: false, existing });
    if (!row) return;
    if (existing.id === req.user.id && (row.user_status !== 'Active' || row.role !== existing.role)) {
      return res.status(400).json({ error: 'You cannot change your own User Type or deactivate your own account' });
    }
    try {
      const saved = await store.users.update(existing.id, row);
      res.json({ ok: true, account: publicUser(saved) });
    } catch (err) {
      if (err instanceof DuplicateError) return res.status(409).json({ error: `Username ${row.username} is already taken` });
      throw err;
    }
  });

  // DELETE: remove an account (never your own).
  router.delete('/:id', requirePage('user-account'), async (req, res) => {
    if (req.params.id === req.user.id) return res.status(400).json({ error: 'You cannot delete your own account' });
    const existing = await store.users.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'That account no longer exists' });
    await store.users.remove(existing.id);
    res.json({ ok: true });
  });

  return router;
}
