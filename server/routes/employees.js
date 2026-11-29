import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { requireAuth, requirePage } from '../auth.js';
import { canAccess } from '../roles.js';
import { EMPLOYEE_FIELDS, REQUIRED_EMPLOYEE_FIELDS, DuplicateError } from '../store/employees.js';

const LABELS = { employee_number: 'Employee Number', first_name: 'First Name', last_name: 'Last Name' };

// Pages that may look employees up (Employee Report, and the Search on Payroll / User Account).
const canReadEmployees = (req, res, next) =>
  ['employee-report', 'payroll', 'user-account'].some((p) => canAccess(req.user.role, p))
    ? next()
    : res.status(403).json({ error: 'Not allowed' });

export default function employeeRoutes(store) {
  const router = Router();
  router.use(requireAuth);

  // Employee Registration: Save.
  router.post('/', requirePage('employee-registration'), async (req, res) => {
    const row = {};
    for (const f of EMPLOYEE_FIELDS) {
      const v = req.body?.[f];
      row[f] = typeof v === 'string' ? (v.trim() === '' ? null : v.trim()) : (v ?? null);
    }
    const missing = REQUIRED_EMPLOYEE_FIELDS.filter((f) => !row[f]);
    if (missing.length) {
      return res.status(400).json({ error: `Fill in: ${missing.map((f) => LABELS[f]).join(', ')}` });
    }
    try {
      const saved = await store.employees.create(row);
      res.json({ ok: true, id: saved.id, employee_number: saved.employee_number });
    } catch (err) {
      if (err instanceof DuplicateError) {
        return res.status(409).json({ error: `Employee Number ${row.employee_number} is already registered` });
      }
      throw err;
    }
  });

  // Employee photo ("Choose File"): the browser sends a shrunk image as a data URL;
  // we store it and return its public URL for the Picture Path field.
  router.post('/photo', requirePage('employee-registration'), async (req, res) => {
    const match = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(req.body?.data ?? '');
    if (!match) return res.status(400).json({ error: 'Choose a JPG, PNG or WebP image' });
    const buffer = Buffer.from(match[3], 'base64');
    if (buffer.length > 600 * 1024) return res.status(413).json({ error: 'Photo is too large (max 600 KB)' });
    const ext = match[2] === 'jpeg' ? 'jpg' : match[2];
    const url = await store.photos.upload(`${randomUUID()}.${ext}`, buffer, match[1]);
    res.json({ picture_path: url });
  });

  // Employee Report: search by Employee Number or part of a name.
  router.get('/', canReadEmployees, async (req, res) => {
    res.json(await store.employees.search(req.query.q));
  });

  // Search Employee (Payroll, User Account): exact Employee Number.
  router.get('/by-number/:number', canReadEmployees, async (req, res) => {
    const employee = await store.employees.findByNumber(req.params.number.trim());
    if (!employee) return res.status(404).json({ error: `No employee with Employee Number ${req.params.number}` });
    res.json(employee);
  });

  return router;
}
