import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { requireAuth, requirePage } from '../auth.js';
import { canAccess } from '../roles.js';
import { EMPLOYEE_FIELDS, REQUIRED_EMPLOYEE_FIELDS, DuplicateError } from '../store/employees.js';
import { checks, firstError } from '../validate.js';
import { paginate } from '../paginate.js';

const LABELS = { employee_number: 'Employee Number', first_name: 'First Name', last_name: 'Last Name' };

// Limits match the maxLength on the Employee Registration page.
const EMPLOYEE_RULES = {
  employee_number: checks.code('Employee Number', 20),
  first_name: checks.text('First Name', 60),
  middle_name: checks.text('Middle Name', 60),
  last_name: checks.text('Last Name', 60),
  suffix: checks.text('Suffix', 10),
  birthdate: checks.date('Date of Birth', { past: true }),
  gender: checks.text('Gender', 20),
  nationality: checks.text('Nationality', 40),
  civil_status: checks.text('Civil Status', 30),
  department: checks.text('Department', 80),
  designation: checks.text('Designation', 80),
  qualified_dep_status: checks.text('Qualified Dep. Status', 20),
  employee_status: checks.text('Employee Status', 30),
  paydate: checks.date('Paydate'),
  contact_no: checks.text('Contact No.', 30),
  email: checks.email('Email'),
  social_media_type: checks.text('Other (Social Media)', 30),
  social_media_account: checks.text('Social Media Account ID/No.', 100),
  address_line1: checks.text('Address Line 1', 150),
  address_line2: checks.text('Address Line 2', 150),
  city: checks.text('City/Municipality', 80),
  province: checks.text('State/Province', 80),
  country: checks.text('Country', 60),
  zip_code: checks.text('Zip Code', 10),
  picture_path: checks.text('Picture Path', 500),
};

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
      // Only plain text or numbers are accepted; anything else counts as blank.
      const s = typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
      row[f] = s === '' ? null : s;
    }
    const missing = REQUIRED_EMPLOYEE_FIELDS.filter((f) => !row[f]);
    if (missing.length) {
      return res.status(400).json({ error: `Fill in: ${missing.map((f) => LABELS[f]).join(', ')}` });
    }
    const invalid = firstError(row, EMPLOYEE_RULES);
    if (invalid) return res.status(400).json({ error: invalid });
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
    res.json(paginate(await store.employees.search(req.query.q), req.query));
  });

  // Search Employee (Payroll, User Account): exact Employee Number.
  router.get('/by-number/:number', canReadEmployees, async (req, res) => {
    const employee = await store.employees.findByNumber(req.params.number.trim());
    if (!employee) return res.status(404).json({ error: `No employee with Employee Number ${req.params.number}` });
    res.json(employee);
  });

  return router;
}
