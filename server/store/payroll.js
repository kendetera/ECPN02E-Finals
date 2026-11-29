import { computePayroll, OTHER_DEDUCTIONS } from '../../shared/payroll.js';

// Values typed on the Payroll page. Everything else in a payroll record is computed.
export const PAYROLL_INPUTS = [
  'basic_rate', 'basic_hours', 'honorarium_rate', 'honorarium_hours', 'other_rate', 'other_hours',
  ...OTHER_DEDUCTIONS,
];

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

// Builds the stored payroll row: typed inputs + server-computed results.
export function buildPayrollRow(employee, body) {
  const inputs = Object.fromEntries(PAYROLL_INPUTS.map((k) => [k, num(body?.[k])]));
  return {
    employee_id: employee.id,
    paydate: body.paydate,
    qualified_dep_status: body.qualified_dep_status || employee.qualified_dep_status || null,
    ...inputs,
    ...computePayroll(inputs),
  };
}
