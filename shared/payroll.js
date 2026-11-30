// Payroll rules, used by the Payroll page (Gross Income / Net Income buttons)
// and by the server, which recomputes on Save so stored numbers are never stale.
// Ported from the student's C# payroll (payroll_func.cs); PhilHealth uses the
// bracket rule from their Python lab, with its gap and floor corrected.
// All amounts are per pay cut-off.

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// SSS contribution by gross: one value per ₱500 bracket, from "under ₱5,250"
// to "under ₱34,750"; ₱5,280 above that.
const SSS_TABLE = [
  760, 835, 910, 985, 1060, 1135, 1210, 1285, 1360, 1435, 1510, 1585, 1660, 1735, 1810, 1885,
  1960, 2035, 2110, 2185, 2260, 2335, 2430, 2505, 2580, 2655, 2730, 2805, 2880, 2955, 3030, 3105,
  3180, 3255, 3330, 3405, 3480, 3555, 3630, 3705, 3780, 3855, 3930, 4005, 4080, 4155, 4230, 4305,
  4380, 4455, 4530, 4605, 4680, 4755, 4830, 4905, 4980, 5055, 5130, 5205,
];
const SSS_FIRST_LIMIT = 5250; // gross below this pays SSS_TABLE[0]
const SSS_STEP = 500;
const SSS_MAX = 5280;

export function sssContribution(gross) {
  for (let i = 0; i < SSS_TABLE.length; i++) {
    if (gross < SSS_FIRST_LIMIT + i * SSS_STEP) return SSS_TABLE[i];
  }
  return SSS_MAX;
}

// PhilHealth: ₱500 up to ₱10,000; 5% of gross up to ₱99,999.99; ₱5,000 from ₱100,000.
export function philhealthContribution(gross) {
  if (gross <= 10000) return 500;
  if (gross < 100000) return gross * 0.05;
  return 5000;
}

export const PAGIBIG_CONTRIBUTION = 200;

// Withholding tax: the cut-off taxable income (gross less SSS, PhilHealth, Pag-IBIG) is annualised (× 24 cut-offs), run through the
// TRAIN brackets, then divided back by 24.
const TAX_BRACKETS = [
  // [annual income up to, base tax, rate on the excess over `over`, over]
  [250000, 0, 0, 0],
  [400000, 0, 0.15, 250000],
  [800000, 22500, 0.20, 400000],
  [2000000, 102500, 0.25, 800000],
  [8000000, 402500, 0.30, 2000000],
  [Infinity, 2202500, 0.35, 8000000],
];

export function incomeTax(gross) {
  const annual = gross * 24;
  if (annual < 250000) return 0;
  const [, base, rate, over] = TAX_BRACKETS.find(([upTo]) => annual <= upTo);
  return (base + (annual - over) * rate) / 24;
}

export const OTHER_DEDUCTIONS = [
  'sss_loan', 'pagibig_loan', 'faculty_savings_deposit', 'faculty_savings_loan', 'salary_loan', 'other_loans',
];

// Input: the Payroll page's typed values. Output: every computed field, rounded to centavos.
export function computePayroll(input = {}) {
  const basic = num(input.basic_rate) * num(input.basic_hours);
  const honorarium = num(input.honorarium_rate) * num(input.honorarium_hours);
  const other = num(input.other_rate) * num(input.other_hours);
  const gross = basic + honorarium + other;

  const sss = sssContribution(gross);
  const philhealth = philhealthContribution(gross);
  const pagibig = PAGIBIG_CONTRIBUTION;
  // BIR: SSS, PhilHealth and Pag-IBIG contributions are tax-exempt, so tax is on what's left.
  const tax = incomeTax(Math.max(0, gross - sss - philhealth - pagibig));
  const regular = sss + philhealth + pagibig + tax;
  const otherDeductions = OTHER_DEDUCTIONS.reduce((s, k) => s + num(input[k]), 0);
  const total = regular + otherDeductions;

  return {
    basic_income: round2(basic),
    honorarium_income: round2(honorarium),
    other_income: round2(other),
    gross_income: round2(gross),
    sss_contribution: round2(sss),
    philhealth_contribution: round2(philhealth),
    pagibig_contribution: round2(pagibig),
    income_tax: round2(tax),
    total_deductions: round2(total),
    net_income: round2(gross - total),
  };
}
