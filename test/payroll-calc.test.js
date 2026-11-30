import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sssContribution, philhealthContribution, incomeTax, computePayroll, PAGIBIG_CONTRIBUTION,
} from '../shared/payroll.js';

test('SSS follows the C# bracket table, including its edges', () => {
  assert.equal(sssContribution(0), 760);
  assert.equal(sssContribution(5249.99), 760);
  assert.equal(sssContribution(5250), 835);
  assert.equal(sssContribution(15749.99), 2335);
  assert.equal(sssContribution(15750), 2430, 'the table jumps by 95 at 15,750');
  assert.equal(sssContribution(34749.99), 5205);
  assert.equal(sssContribution(34750), 5280);
  assert.equal(sssContribution(1_000_000), 5280);
});

test('PhilHealth: ₱500 floor, 5% in between, ₱5,000 cap, no gaps', () => {
  assert.equal(philhealthContribution(0), 500);
  assert.equal(philhealthContribution(8000), 500);
  assert.equal(philhealthContribution(10000), 500);
  assert.equal(philhealthContribution(10000.5), 10000.5 * 0.05, '₱10,000.50 is 5%, not the ₱5,000 the old lab charged');
  assert.equal(philhealthContribution(40000), 2000);
  assert.equal(philhealthContribution(99999.99), 99999.99 * 0.05);
  assert.equal(philhealthContribution(100000), 5000);
  assert.equal(philhealthContribution(250000), 5000);
});

test('Pag-IBIG is a flat ₱200', () => {
  assert.equal(PAGIBIG_CONTRIBUTION, 200);
});

test('income tax annualises ×24, applies TRAIN brackets, then ÷24', () => {
  assert.equal(incomeTax(10000), 0, '₱240k a year is under ₱250k');
  assert.equal(incomeTax(250000 / 24), 0);
  // ₱20,000 a cut-off → ₱480,000 a year → 22,500 + 20% of 80,000 = 38,500 → ÷24
  assert.equal(incomeTax(20000), 38500 / 24);
  // ₱50,000 → ₱1.2M → 102,500 + 25% of 400,000 = 202,500 → ÷24
  assert.equal(incomeTax(50000), 202500 / 24);
  // ₱400,000 → ₱9.6M → 2,202,500 + 35% of 1.6M = 2,762,500 → ÷24
  assert.equal(incomeTax(400000), 2762500 / 24);
});

test('a full cut-off: incomes, gross, deductions, total and net', () => {
  const r = computePayroll({
    basic_rate: '150', basic_hours: '80',            // 12,000
    honorarium_rate: '200', honorarium_hours: '10',  //  2,000
    other_rate: '', other_hours: '',                 //      0
    sss_loan: '500', salary_loan: '1000',
  });
  assert.equal(r.basic_income, 12000);
  assert.equal(r.honorarium_income, 2000);
  assert.equal(r.other_income, 0);
  assert.equal(r.gross_income, 14000);
  assert.equal(r.sss_contribution, 2110);   // under 14,250
  assert.equal(r.philhealth_contribution, 700);
  assert.equal(r.pagibig_contribution, 200);
  assert.equal(r.income_tax, 86);           // taxable 14,000 − 2,110 − 700 − 200 = 10,990 → ₱263,760 a year → 15% of 13,760 = 2,064 → ÷24
  assert.equal(r.total_deductions, 4596);   // 2,110 + 700 + 200 + 86 + loans 1,500
  assert.equal(r.net_income, 9404);
});

test('blank or non-numeric fields count as zero', () => {
  const r = computePayroll({ basic_rate: 'abc', basic_hours: '10' });
  assert.equal(r.gross_income, 0);
  assert.equal(r.sss_contribution, 760);
  assert.equal(r.net_income, -(760 + 500 + 200));
});

test('tax is on gross less SSS, PhilHealth and Pag-IBIG (BIR treats them as tax-exempt)', () => {
  const r = computePayroll({ basic_rate: '250', basic_hours: '100' }); // gross 25,000
  // 25,000 − 3,780 − 1,250 − 200 = 19,770 a cut-off → ₱474,480 a year → 22,500 + 20% of 74,480 = 37,396 → ÷24
  assert.equal(r.income_tax, 1558.17);
});
