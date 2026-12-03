import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DISCOUNTS, priceLine, priceOrder, changeFor, evaluate } from '../shared/pos.js';
import { CATEGORIES, findProduct } from '../shared/catalog.js';

test('discount rates are 20 / 15 / 10 / 0', () => {
  assert.deepEqual(DISCOUNTS.map((d) => [d.label, d.rate]), [
    ['Senior Citizen', 0.2], ['With Disc. Card', 0.15], ['Employee Disc.', 0.1], ['No Discount', 0],
  ]);
});

test('a line is discounted on price × quantity', () => {
  assert.deepEqual(priceLine({ price: 3200, quantity: 2 }, 0.15), { discount_amount: 960, discounted_amount: 5440 });
  assert.deepEqual(priceLine({ price: 1590, quantity: 3 }, 0.2), { discount_amount: 954, discounted_amount: 3816 });
  assert.deepEqual(priceLine({ price: 2330, quantity: 2 }, 0), { discount_amount: 0, discounted_amount: 4660 });
});

test('order totals add up across the cart', () => {
  const order = priceOrder([{ price: 1200, quantity: 2 }, { price: 300, quantity: 1 }], 'employee');
  assert.equal(order.total_quantity, 3);
  assert.equal(order.total_discount, 270);      // 10% of 2,700
  assert.equal(order.total_discounted, 2430);
  assert.equal(order.lines[0].discount_amount, 240);
});

test('an unknown discount counts as none', () => {
  assert.equal(priceOrder([{ price: 100, quantity: 1 }], 'bogus').total_discounted, 100);
});

test('change is cash minus the discounted total', () => {
  assert.equal(changeFor('3000', 2430), 570);
  assert.equal(changeFor(2000, 2430), -430);
});

test('keypad arithmetic follows + − × ÷ precedence, no eval', () => {
  assert.equal(evaluate('12'), 12);
  assert.equal(evaluate('2+3*4'), 14);
  assert.equal(evaluate('100/4-5'), 20);
  assert.equal(evaluate('1.5*2'), 3);
  assert.equal(evaluate('-5+10'), 5);
  assert.equal(evaluate('2+'), null);
  assert.equal(evaluate('alert(1)'), null);
  assert.equal(evaluate('5/0'), null);
});

test('the catalogue matches the prelim store', () => {
  assert.deepEqual(CATEGORIES.map((c) => [c.label, c.products.length]), [
    ['Utensils', 24], ['Bags', 24], ['Perfumes', 24], ['Lights', 24], ['Shoes', 24],
  ]);
  assert.deepEqual(findProduct('lights-18'), { id: 'lights-18', name: 'Light 18', price: 51200, image: '/products/lights/product-18.png', category: 'lights' });
  assert.equal(findProduct('kitchen-19').image, '/products/kitchen/product-19.jpg');
  assert.equal(findProduct('bags-24').image, '/products/bags/product-24.jpg');
});
