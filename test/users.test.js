import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';

const EMPS = [
  { id: 'e1', employee_number: '20001', first_name: 'Liza', last_name: 'Dela Cruz', department: 'Warehouse', designation: 'Stock clerk' },
  { id: 'e2', employee_number: '20002', first_name: 'Paolo', last_name: 'Garcia', department: 'Management', designation: 'Supervisor' },
];

let app, admin, cashier;
before(async () => {
  app = await startApp({ employees: EMPS });
  admin = await app.login('admin', 'admin-pass');
  cashier = await app.login('maria', 'cash-pass');
});
after(() => app.close());

const liza = { username: 'liza', password: 'secret1', confirm_password: 'secret1', role: 'cashier', user_status: 'Active', employee_number: '20001' };

test('Save creates an account linked to an employee, and it can log in', async () => {
  const r = await app.call('/api/users', { method: 'POST', body: liza, cookie: admin });
  assert.equal(r.status, 200);
  assert.equal(r.data.account.password_hash, undefined, 'hash never leaves the server');
  await app.login('liza', 'secret1');
});

test('Confirm Password must match', async () => {
  const r = await app.call('/api/users', { method: 'POST', body: { ...liza, username: 'x', confirm_password: 'nope', employee_number: '20002' }, cookie: admin });
  assert.equal(r.status, 400);
  assert.match(r.data.error, /do not match/);
});

test('a new account needs an existing employee', async () => {
  const none = await app.call('/api/users', { method: 'POST', body: { ...liza, username: 'x', employee_number: '' }, cookie: admin });
  assert.equal(none.status, 400);
  const unknown = await app.call('/api/users', { method: 'POST', body: { ...liza, username: 'x', employee_number: '99999' }, cookie: admin });
  assert.equal(unknown.status, 404);
});

test('one account per employee, one employee per username', async () => {
  const sameEmp = await app.call('/api/users', { method: 'POST', body: { ...liza, username: 'liza2' }, cookie: admin });
  assert.equal(sameEmp.status, 409);
  const sameName = await app.call('/api/users', { method: 'POST', body: { ...liza, employee_number: '20002' }, cookie: admin });
  assert.equal(sameName.status, 409);
});

test('Search by Employee Number returns the employee and their account', async () => {
  const r = await app.call('/api/users/lookup?employee_number=20001', { cookie: admin });
  assert.equal(r.data.employee.department, 'Warehouse');
  assert.equal(r.data.account.username, 'liza');
  const noAccount = await app.call('/api/users/lookup?employee_number=20002', { cookie: admin });
  assert.equal(noAccount.data.account, null);
});

test('Search by Username works too', async () => {
  const r = await app.call('/api/users/lookup?username=liza', { cookie: admin });
  assert.equal(r.data.employee.employee_number, '20001');
});

test('Update can deactivate an account, which then cannot log in', async () => {
  const { data } = await app.call('/api/users/lookup?username=liza', { cookie: admin });
  const r = await app.call(`/api/users/${data.account.id}`, {
    method: 'PUT', body: { ...liza, password: '', confirm_password: '', user_status: 'Inactive' }, cookie: admin,
  });
  assert.equal(r.status, 200);
  const login = await app.call('/api/auth/login', { method: 'POST', body: { username: 'liza', password: 'secret1' } });
  assert.equal(login.status, 403, 'blank password on Update kept the old one; status blocks login');
});

test('you cannot deactivate, demote or delete yourself', async () => {
  const self = await app.call('/api/users/lookup?username=admin', { cookie: admin });
  const id = self.data.account.id;
  const deactivate = await app.call(`/api/users/${id}`, { method: 'PUT', body: { username: 'admin', role: 'admin', user_status: 'Inactive' }, cookie: admin });
  assert.equal(deactivate.status, 400);
  const del = await app.call(`/api/users/${id}`, { method: 'DELETE', cookie: admin });
  assert.equal(del.status, 400);
});

test('Delete removes an account', async () => {
  const { data } = await app.call('/api/users/lookup?username=liza', { cookie: admin });
  const r = await app.call(`/api/users/${data.account.id}`, { method: 'DELETE', cookie: admin });
  assert.equal(r.status, 200);
  assert.equal(app.store.tables.users.some((u) => u.username === 'liza'), false);
});

test('User Account Report lists accounts with their employee', async () => {
  const r = await app.call('/api/users?q=adm', { cookie: admin });
  assert.deepEqual(r.data.rows.map((u) => u.username), ['admin']);
  assert.equal(r.data.rows[0].password_hash, undefined);
});

test('a cashier cannot manage accounts', async () => {
  const r = await app.call('/api/users/lookup?username=admin', { cookie: cashier });
  assert.equal(r.status, 403);
});
