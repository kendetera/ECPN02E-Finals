import { Router } from 'express';
import { requireAuth, requirePage } from '../auth.js';
import { DuplicateError } from '../store/employees.js';
import { buildPayrollRow } from '../store/payroll.js';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export default function payrollRoutes(store) {
  const router = Router();
  router.use(requireAuth);

  // Shared checks for Save and Update: a known employee and a paydate.
  const load = async (req, res) => {
    const number = String(req.body?.employee_number ?? '').trim();
    if (!number) return res.status(400).json({ error: 'Search an employee first' }), null;
    if (!ISO_DATE.test(req.body?.paydate ?? '')) return res.status(400).json({ error: 'Enter the Paydate' }), null;
    const employee = await store.employees.findByNumber(number);
    if (!employee) return res.status(404).json({ error: `No employee with Employee Number ${number}` }), null;
    return employee;
  };

  // SAVE: a new payroll for this employee and paydate. Figures are recomputed here.
  router.post('/', requirePage('payroll'), async (req, res) => {
    const employee = await load(req, res);
    if (!employee) return;
    try {
      const saved = await store.payroll.create(buildPayrollRow(employee, req.body));
      res.json({ ok: true, payroll: saved });
    } catch (err) {
      if (err instanceof DuplicateError) {
        return res.status(409).json({ error: `Payroll for ${employee.employee_number} on ${req.body.paydate} is already saved. Use Update to change it.` });
      }
      throw err;
    }
  });

  // UPDATE: change the payroll already saved for this employee and paydate.
  router.put('/', requirePage('payroll'), async (req, res) => {
    const employee = await load(req, res);
    if (!employee) return;
    const existing = await store.payroll.find(employee.id, req.body.paydate);
    if (!existing) {
      return res.status(404).json({ error: `No saved payroll for ${employee.employee_number} on ${req.body.paydate}. Use Save first.` });
    }
    const updated = await store.payroll.update(existing.id, buildPayrollRow(employee, req.body));
    res.json({ ok: true, payroll: updated });
  });

  // The saved payroll for an employee and paydate, so Search can load it for Update.
  router.get('/for/:number', requirePage('payroll'), async (req, res) => {
    const employee = await store.employees.findByNumber(req.params.number.trim());
    if (!employee || !ISO_DATE.test(req.query.paydate ?? '')) return res.json(null);
    res.json(await store.payroll.find(employee.id, req.query.paydate));
  });

  // Payroll Report: search by Employee Number or part of a name.
  router.get('/', requirePage('payroll-report'), async (req, res) => {
    res.json(await store.payroll.search(req.query.q));
  });

  return router;
}
