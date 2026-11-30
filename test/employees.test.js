import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';

let app, admin, cashier;
before(async () => {
  app = await startApp();
  admin = await app.login('admin', 'admin-pass');
  cashier = await app.login('maria', 'cash-pass');
});
after(() => app.close());

const maria = {
  employee_number: '10001000', first_name: 'Maria', middle_name: 'Reyes', last_name: 'Santos', suffix: '',
  birthdate: '1998-04-12', gender: 'Female', nationality: 'Filipino', civil_status: 'Single',
  department: 'Front Store', designation: 'Cashier', qualified_dep_status: 'S or ME', employee_status: 'Permanent',
  paydate: '2026-11-30', contact_no: '0917 555 0142', email: 'maria@example.com',
  social_media_type: 'Facebook', social_media_account: 'maria.santos',
  address_line1: '12 Mabini St.', address_line2: '', city: 'Imus', province: 'Cavite', country: 'Philippines', zip_code: '4103',
};

test('Save registers an employee with every brief field', async () => {
  const r = await app.call('/api/employees', { method: 'POST', body: maria, cookie: admin });
  assert.equal(r.status, 200);
  const saved = app.store.tables.employees.find((e) => e.employee_number === '10001000');
  assert.equal(saved.qualified_dep_status, 'S or ME');
  assert.equal(saved.social_media_type, 'Facebook');
  assert.equal(saved.address_line2, null, 'blank fields are stored as empty, not ""');
});

test('a duplicate Employee Number is rejected', async () => {
  const r = await app.call('/api/employees', { method: 'POST', body: { ...maria, first_name: 'Other' }, cookie: admin });
  assert.equal(r.status, 409);
  assert.match(r.data.error, /10001000/);
});

test('Employee Number, First and Last Name are required', async () => {
  const r = await app.call('/api/employees', { method: 'POST', body: { first_name: 'Juan' }, cookie: admin });
  assert.equal(r.status, 400);
  assert.match(r.data.error, /Employee Number/);
  assert.match(r.data.error, /Last Name/);
});

test('Employee Report finds by Employee Number or part of a name', async () => {
  await app.call('/api/employees', { method: 'POST', body: { ...maria, employee_number: '12345', first_name: 'Jun', last_name: 'Cruz' }, cookie: admin });
  const byNumber = await app.call('/api/employees?q=1000', { cookie: admin });
  assert.deepEqual(byNumber.data.rows.map((e) => e.employee_number), ['10001000']);
  const byName = await app.call('/api/employees?q=cru', { cookie: admin });
  assert.deepEqual(byName.data.rows.map((e) => e.employee_number), ['12345']);
  const all = await app.call('/api/employees', { cookie: admin });
  assert.equal(all.data.total, 2);
});

test('Search Employee loads one employee by exact number', async () => {
  const hit = await app.call('/api/employees/by-number/12345', { cookie: admin });
  assert.equal(hit.data.first_name, 'Jun');
  const miss = await app.call('/api/employees/by-number/999', { cookie: admin });
  assert.equal(miss.status, 404);
});

test('a chosen photo is stored and its path returned', async () => {
  const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const r = await app.call('/api/employees/photo', { method: 'POST', body: { data: tinyPng }, cookie: admin });
  assert.equal(r.status, 200);
  assert.match(r.data.picture_path, /^https:\/\/photos\.test\/.+\.png$/);
});

test('a non-image upload is refused', async () => {
  const r = await app.call('/api/employees/photo', { method: 'POST', body: { data: 'data:text/html;base64,PGgxPg==' }, cookie: admin });
  assert.equal(r.status, 400);
});

test('a cashier cannot register or list employees', async () => {
  const post = await app.call('/api/employees', { method: 'POST', body: { ...maria, employee_number: '777' }, cookie: cashier });
  assert.equal(post.status, 403);
  const list = await app.call('/api/employees', { cookie: cashier });
  assert.equal(list.status, 403);
});
