import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';

const EMP = { id: 'e1', employee_number: '12345', first_name: 'Ana', last_name: 'Cruz' };
let app, admin, cashier;
before(async () => {
  app = await startApp({ employees: [EMP] });
  admin = await app.login('admin', 'admin-pass');
  cashier = await app.login('maria', 'cash-pass');
});
after(() => app.close());

const emp = (extra) => ({ employee_number: '50001', first_name: 'Ana', last_name: 'Reyes', ...extra });

test('very long text is refused with the field named, not stored', async () => {
  const r = await app.call('/api/employees', { method: 'POST', body: emp({ first_name: 'A'.repeat(500) }), cookie: admin });
  assert.equal(r.status, 400);
  assert.match(r.data.error, /First Name/);
});

test('emoji and accented names are kept as typed', async () => {
  const r = await app.call('/api/employees', { method: 'POST', body: emp({ employee_number: '50002', first_name: 'Ñiña 🌸', last_name: 'Dela Peña' }), cookie: admin });
  assert.equal(r.status, 200);
  assert.equal(app.store.tables.employees.find((e) => e.employee_number === '50002').first_name, 'Ñiña 🌸');
});

test('impossible dates are refused instead of reaching the database', async () => {
  for (const birthdate of ['2026-13-45', '2026-02-30', 'yesterday']) {
    const r = await app.call('/api/employees', { method: 'POST', body: emp({ employee_number: '50003', birthdate }), cookie: admin });
    assert.equal(r.status, 400, birthdate);
    assert.match(r.data.error, /Date of Birth/);
  }
  const future = await app.call('/api/employees', { method: 'POST', body: emp({ employee_number: '50003', birthdate: '2999-01-01' }), cookie: admin });
  assert.equal(future.status, 400);
});

test('a malformed email or Employee Number is refused', async () => {
  const mail = await app.call('/api/employees', { method: 'POST', body: emp({ employee_number: '50004', email: 'not-an-email' }), cookie: admin });
  assert.equal(mail.status, 400);
  assert.match(mail.data.error, /Email/);
  const num = await app.call('/api/employees', { method: 'POST', body: emp({ employee_number: '50 04/;' }), cookie: admin });
  assert.equal(num.status, 400);
  assert.match(num.data.error, /Employee Number/);
});

test('payroll refuses an impossible paydate and absurd amounts', async () => {
  const base = { employee_number: '12345', paydate: '2026-11-30', basic_rate: '150', basic_hours: '80' };
  const badDate = await app.call('/api/payroll', { method: 'POST', body: { ...base, paydate: '2026-02-31' }, cookie: admin });
  assert.equal(badDate.status, 400);
  const huge = await app.call('/api/payroll', { method: 'POST', body: { ...base, basic_rate: '1e15' }, cookie: admin });
  assert.equal(huge.status, 400);
  assert.match(huge.data.error, /Rate/);
  const hours = await app.call('/api/payroll', { method: 'POST', body: { ...base, basic_hours: '5000' }, cookie: admin });
  assert.equal(hours.status, 400);
  assert.match(hours.data.error, /Hours/);
});

test('POS refuses absurd quantities, cash and cart sizes', async () => {
  const sale = (extra) => ({ items: [{ product_id: 'kitchen-1', quantity: 1 }], discount: 'none', cash: 1200, ...extra });
  assert.equal((await app.call('/api/sales', { method: 'POST', body: sale({ items: [{ product_id: 'kitchen-1', quantity: 100000 }], cash: 1e12 }), cookie: cashier })).status, 400);
  assert.equal((await app.call('/api/sales', { method: 'POST', body: sale({ cash: 1e12 }), cookie: cashier })).status, 400);
  const many = Array.from({ length: 300 }, (_, i) => ({ product_id: `perfumes-${(i % 24) + 1}`, quantity: 1 }));
  assert.equal((await app.call('/api/sales', { method: 'POST', body: sale({ items: many, cash: 1e6 }), cookie: cashier })).status, 400);
});

test('a malformed request body is a 400 with a clear message, not a server error', async () => {
  const res = await fetch(app.base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"username": ' });
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /could not be read/i);
});

test('too many login attempts get a readable JSON message', async () => {
  let last;
  for (let i = 0; i < 25; i++) {
    last = await app.call('/api/auth/login', { method: 'POST', body: { username: 'admin', password: 'wrong' } });
  }
  assert.equal(last.status, 429);
  assert.match(last.data.error, /Too many login attempts/);
});
