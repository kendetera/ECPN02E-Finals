import { Router } from 'express';
import { requireAuth, requirePage } from '../auth.js';
import { DuplicateError } from '../store/employees.js';
import { buildPayrollRow } from '../store/payroll.js';
import { checks, firstError, isRealDate } from '../validate.js';
import { paginate } from '../paginate.js';
import { round2 } from '../../shared/payroll.js';


// Caps keep every computed figure inside the database's ₱9,999,999,999.99 limit.
const RATE_MAX = 100000;   // per hour
const HOURS_MAX = 744;     // a cut-off can't have more hours than a 31-day month
const LOAN_MAX = 10000000;
const PAYROLL_RULES = {
  paydate: checks.date('Paydate'),
  qualified_dep_status: checks.text('Qualified Dependents Status', 20),
  basic_rate: checks.amount('Basic Rate / Hour', RATE_MAX),
  basic_hours: checks.amount('Basic No. of Hours / Cut Off', HOURS_MAX),
  honorarium_rate: checks.amount('Honorarium Rate / Hour', RATE_MAX),
  honorarium_hours: checks.amount('Honorarium No. of Hours / Cut Off', HOURS_MAX),
  other_rate: checks.amount('Other Rate / Hour', RATE_MAX),
  other_hours: checks.amount('Other No. of Hours / Cut Off', HOURS_MAX),
  sss_loan: checks.amount('SSS Loan', LOAN_MAX),
  pagibig_loan: checks.amount('Pagibig Loan', LOAN_MAX),
  faculty_savings_deposit: checks.amount('Faculty Savings Deposit', LOAN_MAX),
  faculty_savings_loan: checks.amount('Faculty Savings Loan', LOAN_MAX),
  salary_loan: checks.amount('Salary Loan', LOAN_MAX),
  other_loans: checks.amount('Other Loans', LOAN_MAX),
};

export default function payrollRoutes(store) {
  const router = Router();
  router.use(requireAuth);

  // Shared checks for Save and Update: a known employee and a paydate.
  const load = async (req, res) => {
    const number = String(req.body?.employee_number ?? '').trim();
    if (!number) return res.status(400).json({ error: 'Search an employee first' }), null;
    if (!req.body?.paydate) return res.status(400).json({ error: 'Enter the Paydate' }), null;
    const invalid = firstError(req.body, PAYROLL_RULES);
    if (invalid) return res.status(400).json({ error: invalid }), null;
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
    if (!employee || !isRealDate(req.query.paydate)) return res.json(null);
    res.json(await store.payroll.find(employee.id, req.query.paydate));
  });

  // Payroll Report: search by Employee Number or part of a name.
  router.get('/', requirePage('payroll-report'), async (req, res) => {
    const rows = await store.payroll.search(req.query.q);
    // The footer total covers every matching payroll, not just the page shown.
    const totalNet = round2(rows.reduce((s, p) => s + Number(p.net_income), 0));
    res.json(paginate(rows, req.query, { total_net_income: totalNet }));
  });

  return router;
}
