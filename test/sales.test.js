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

// Utensils 1 = ₱1,200, Utensils 3 = ₱300
const order = { items: [{ product_id: 'kitchen-1', quantity: 2 }, { product_id: 'kitchen-3', quantity: 1 }], discount: 'employee', cash: 3000 };

test('Save stores one Sale ID with one row per item, priced from the catalogue', async () => {
  const r = await app.call('/api/sales', { method: 'POST', body: order, cookie: cashier });
  assert.equal(r.status, 200);
  const sale = r.data.sale;
  assert.equal(sale.sale_no, 1);
  assert.equal(sale.items.length, 2);
  assert.equal(sale.discount_option, 'Employee Disc.');
  assert.equal(sale.total_discounted, 2430);
  assert.equal(sale.change, 570);
  assert.equal(sale.cashier, 'maria');
  assert.deepEqual(sale.items.map((i) => [i.product_name, i.product_price, i.discount_amount]), [['Utensils 1', 1200, 240], ['Utensils 3', 300, 30]]);
});

test('prices sent by the browser are ignored', async () => {
  const r = await app.call('/api/sales', { method: 'POST', body: { ...order, items: [{ product_id: 'kitchen-1', quantity: 1, price: 1 }], discount: 'none', cash: 1200 }, cookie: cashier });
  assert.equal(r.data.sale.items[0].product_price, 1200);
});

test('Save refuses short cash, an empty cart, bad quantities, unknown items and no discount', async () => {
  const bad = [
    { ...order, cash: 100 },
    { ...order, items: [] },
    { ...order, items: [{ product_id: 'kitchen-1', quantity: 0 }] },
    { ...order, items: [{ product_id: 'kitchen-1', quantity: 1.5 }] },
    { ...order, items: [{ product_id: 'nope-9', quantity: 1 }] },
    { ...order, discount: '' },
  ];
  for (const body of bad) {
    const r = await app.call('/api/sales', { method: 'POST', body, cookie: cashier });
    assert.equal(r.status, 400, JSON.stringify(body));
  }
});

test('Update re-saves the same Sale ID with the corrected order', async () => {
  const r = await app.call('/api/sales/1', { method: 'PUT', body: { ...order, cash: 5000 }, cookie: cashier });
  assert.equal(r.status, 200);
  assert.equal(r.data.sale.sale_no, 1);
  assert.equal(r.data.sale.change, 2570);
  assert.equal(app.store.tables.sales.find((s) => s.sale_no === 1).items.length, 2, 'items replaced, not duplicated');
  const missing = await app.call('/api/sales/999', { method: 'PUT', body: order, cookie: cashier });
  assert.equal(missing.status, 404);
});

test('POS Sales Report has one row per item and searches by Sale ID or product', async () => {
  const all = await app.call('/api/sales', { cookie: admin });
  assert.equal(all.data.total, 3);
  assert.deepEqual(Object.keys(all.data.rows[0]).sort(), ['cash_given', 'change', 'created_at', 'discount_amount', 'discount_option', 'discounted_amount', 'id', 'product_name', 'product_price', 'quantity', 'sale_no'].sort());
  const bySale = await app.call('/api/sales?q=1', { cookie: admin });
  assert.ok(bySale.data.rows.every((r) => String(r.sale_no).includes('1') || r.product_name.includes('1')));
  const byProduct = await app.call('/api/sales?q=utensils 3', { cookie: admin });
  assert.equal(byProduct.data.total, 1);
});

test('a cashier can sell but not open the sales report', async () => {
  const r = await app.call('/api/sales', { cookie: cashier });
  assert.equal(r.status, 403);
});
