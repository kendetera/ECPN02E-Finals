import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';

let app, admin, cashier;
before(async () => {
  app = await startApp({
    employees: [{ id: 'e1', employee_number: '1', first_name: 'A', last_name: 'B' }, { id: 'e2', employee_number: '2', first_name: 'C', last_name: 'D' }],
  });
  admin = await app.login('admin', 'admin-pass');
  cashier = await app.login('maria', 'cash-pass');
});
after(() => app.close());

test('Home figures come from saved sales, employees and payroll', async () => {
  await app.call('/api/sales', { method: 'POST', body: { items: [{ product_id: 'kitchen-1', quantity: 1 }], discount: 'none', cash: 1200 }, cookie: cashier });
  await app.call('/api/sales', { method: 'POST', body: { items: [{ product_id: 'kitchen-3', quantity: 2 }], discount: 'senior', cash: 500 }, cookie: cashier });
  const thisMonth = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 8) + '15';
  await app.call('/api/payroll', { method: 'POST', body: { employee_number: '1', paydate: thisMonth, basic_rate: '100', basic_hours: '100' }, cookie: admin });

  const r = await app.call('/api/dashboard', { cookie: admin });
  assert.equal(r.status, 200);
  assert.equal(r.data.today.receipts, 2);
  assert.equal(r.data.today.sales, 1680);           // 1,200 + 600 less 20%
  assert.equal(r.data.week.length, 7);
  assert.equal(r.data.latest[0].sale_no, 2);
  assert.equal(r.data.employees, 2);
  assert.ok(r.data.payrollThisMonth > 0);
});

test('a cashier sees sales figures but not staff or payroll', async () => {
  const r = await app.call('/api/dashboard', { cookie: cashier });
  assert.equal(r.data.today.receipts, 2);
  assert.equal(r.data.employees, undefined);
  assert.equal(r.data.payrollThisMonth, undefined);
});
