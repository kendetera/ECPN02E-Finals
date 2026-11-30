import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';

const EMP = { id: 'e1', employee_number: '12345', first_name: 'Anabella', middle_name: 'Cajoles', last_name: 'Doctor', qualified_dep_status: 'S2 or ME2' };

let app, admin, cashier;
before(async () => {
  app = await startApp({ employees: [EMP] });
  admin = await app.login('admin', 'admin-pass');
  cashier = await app.login('maria', 'cash-pass');
});
after(() => app.close());

const body = {
  employee_number: '12345', paydate: '2026-11-30',
  basic_rate: '150', basic_hours: '80', honorarium_rate: '200', honorarium_hours: '10',
  sss_loan: '500', salary_loan: '1000',
};

test('Save stores the payroll with server-computed figures', async () => {
  const r = await app.call('/api/payroll', { method: 'POST', body, cookie: admin });
  assert.equal(r.status, 200);
  const row = app.store.tables.payroll[0];
  assert.equal(row.gross_income, 14000);
  assert.equal(row.income_tax, 537.5);
  assert.equal(row.net_income, 8952.5);
  assert.equal(row.qualified_dep_status, 'S2 or ME2', 'falls back to the employee record');
  assert.equal(r.data.payroll.employee.last_name, 'Doctor');
});

test('figures sent by the browser are ignored', async () => {
  const r = await app.call('/api/payroll', { method: 'POST', body: { ...body, paydate: '2026-12-15', net_income: 999999 }, cookie: admin });
  assert.equal(r.status, 200);
  assert.equal(r.data.payroll.net_income, 8952.5);
});

test('saving the same employee and paydate twice is refused', async () => {
  const r = await app.call('/api/payroll', { method: 'POST', body, cookie: admin });
  assert.equal(r.status, 409);
  assert.match(r.data.error, /Update/);
});

test('Update changes the saved payroll and recomputes', async () => {
  const r = await app.call('/api/payroll', { method: 'PUT', body: { ...body, basic_hours: '88' }, cookie: admin });
  assert.equal(r.status, 200);
  assert.equal(r.data.payroll.basic_income, 13200);
  assert.equal(app.store.tables.payroll.filter((p) => p.paydate === '2026-11-30').length, 1);
});

test('Update without a saved payroll says to Save first', async () => {
  const r = await app.call('/api/payroll', { method: 'PUT', body: { ...body, paydate: '2027-01-15' }, cookie: admin });
  assert.equal(r.status, 404);
  assert.match(r.data.error, /Save first/);
});

test('Save needs a known employee and a paydate', async () => {
  assert.equal((await app.call('/api/payroll', { method: 'POST', body: { ...body, employee_number: '' }, cookie: admin })).status, 400);
  assert.equal((await app.call('/api/payroll', { method: 'POST', body: { ...body, paydate: '' }, cookie: admin })).status, 400);
  assert.equal((await app.call('/api/payroll', { method: 'POST', body: { ...body, employee_number: '999' }, cookie: admin })).status, 404);
});

test('Search loads an existing payroll for the paydate', async () => {
  const hit = await app.call('/api/payroll/for/12345?paydate=2026-11-30', { cookie: admin });
  assert.equal(hit.data.basic_hours, 88);
  const miss = await app.call('/api/payroll/for/12345?paydate=2027-01-15', { cookie: admin });
  assert.equal(miss.data, null);
});

test('Payroll Report lists by Employee Number or name, newest paydate first', async () => {
  const r = await app.call('/api/payroll?q=doct', { cookie: admin });
  assert.deepEqual(r.data.rows.map((p) => p.paydate), ['2026-12-15', '2026-11-30']);
  const none = await app.call('/api/payroll?q=zzz', { cookie: admin });
  assert.equal(none.data.total, 0);
});

test('a cashier cannot run payroll', async () => {
  const r = await app.call('/api/payroll', { method: 'POST', body, cookie: cashier });
  assert.equal(r.status, 403);
});
