import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';
import { paginate } from '../server/paginate.js';

// 60 employees, numbers 10001..10060, so pages are easy to reason about.
const EMPLOYEES = Array.from({ length: 60 }, (_, i) => ({
  id: `e${i}`, employee_number: String(10001 + i), first_name: `First${i}`, last_name: i % 2 ? 'Santos' : 'Reyes',
}));

let app, admin, cashier;
before(async () => {
  app = await startApp({ employees: EMPLOYEES });
  admin = await app.login('admin', 'admin-pass');
  cashier = await app.login('maria', 'cash-pass');
});
after(() => app.close());

test('reports send 25 rows at a time by default, with the totals a pager needs', async () => {
  const r = await app.call('/api/employees', { cookie: admin });
  assert.equal(r.data.rows.length, 25);
  assert.deepEqual([r.data.total, r.data.page, r.data.pages, r.data.page_size], [60, 1, 3, 25]);
  assert.equal(r.data.rows[0].employee_number, '10001');
});

test('later pages continue where the last one stopped; the last page is partial', async () => {
  const p2 = await app.call('/api/employees?page=2', { cookie: admin });
  assert.equal(p2.data.rows[0].employee_number, '10026');
  const p3 = await app.call('/api/employees?page=3', { cookie: admin });
  assert.equal(p3.data.rows.length, 10);
});

test('page size can change, but never above 100', async () => {
  const r50 = await app.call('/api/employees?page_size=50', { cookie: admin });
  assert.equal(r50.data.rows.length, 50);
  assert.equal(r50.data.pages, 2);
  const huge = await app.call('/api/employees?page_size=100000', { cookie: admin });
  assert.equal(huge.data.page_size, 100);
});

test('bad or out-of-range page numbers snap to a real page instead of failing', async () => {
  assert.equal((await app.call('/api/employees?page=999', { cookie: admin })).data.page, 3);
  assert.equal((await app.call('/api/employees?page=-4', { cookie: admin })).data.page, 1);
  assert.equal((await app.call('/api/employees?page=abc&page_size=xyz', { cookie: admin })).data.page_size, 25);
});

test('search narrows the total before paging', async () => {
  const r = await app.call('/api/employees?q=santos', { cookie: admin });
  assert.equal(r.data.total, 30);
  assert.equal(r.data.pages, 2);
});

test('report footers total every matching row, not just the current page', async () => {
  for (let i = 0; i < 30; i++) {
    await app.call('/api/sales', { method: 'POST', body: { items: [{ product_id: 'kitchen-4', quantity: 1 }], discount: 'none', cash: 200 }, cookie: cashier });
  }
  const r = await app.call('/api/sales?page_size=10', { cookie: admin });
  assert.equal(r.data.rows.length, 10);
  assert.equal(r.data.summary.sales, 30);
  assert.equal(r.data.summary.total_sold, 6000); // 30 × ₱200
});

test('an empty result is one empty page', () => {
  assert.deepEqual(paginate([], {}), { rows: [], total: 0, page: 1, page_size: 25, pages: 1 });
});
