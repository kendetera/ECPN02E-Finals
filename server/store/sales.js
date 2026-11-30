import { findProduct } from '../../shared/catalog.js';
import { discountFor, priceOrder, changeFor } from '../../shared/pos.js';
import { matches } from './employees.js';

// Limits that keep every amount inside the database's numeric range.
export const MAX_LINES = 120;    // more than every product in the catalogue
export const MAX_QTY = 9999;
export const MAX_CASH = 10000000;

// Prices a POS order from the catalogue (never from browser-sent prices).
// Returns { sale, items } ready to store, or { error }.
export function buildSale(body, cashier) {
  const discount = discountFor(body?.discount);
  if (!discount) return { error: 'Pick an Order Discount Option' };
  const requested = Array.isArray(body?.items) ? body.items : [];
  if (!requested.length) return { error: 'The cart is empty' };
  if (requested.length > MAX_LINES) return { error: `A sale can have at most ${MAX_LINES} different items` };

  const lines = [];
  for (const it of requested) {
    const product = findProduct(it?.product_id);
    const quantity = Number(it?.quantity);
    if (!product) return { error: 'An item in the cart is not in the catalogue' };
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) {
      return { error: `Quantity for ${product.name} must be a whole number from 1 to ${MAX_QTY}` };
    }
    lines.push({ product_id: product.id, product_name: product.name, product_price: product.price, price: product.price, quantity });
  }

  const order = priceOrder(lines, discount.key);
  const cash = Number(body?.cash);
  if (Number.isFinite(cash) && cash > MAX_CASH) return { error: `Cash Given is too large (max ₱${MAX_CASH.toLocaleString('en-PH')})` };
  if (!Number.isFinite(cash) || cash < order.total_discounted) {
    return { error: 'Cash Given is less than the Total Discounted Amount' };
  }
  return {
    sale: {
      discount_option: discount.label,
      cash_given: cash,
      change: changeFor(cash, order.total_discounted),
      total_quantity: order.total_quantity,
      total_discount: order.total_discount,
      total_discounted: order.total_discounted,
      cashier,
    },
    items: order.lines.map(({ price, ...l }) => l),
  };
}

// POS Sales List rows: one per item, carrying its sale's option, cash, change and Sale ID.
export const toReportRows = (sales, q) =>
  sales
    .flatMap((s) => s.items.map((it) => ({
      id: it.id,
      sale_no: s.sale_no,
      product_name: it.product_name,
      quantity: it.quantity,
      product_price: it.product_price,
      discount_amount: it.discount_amount,
      discounted_amount: it.discounted_amount,
      discount_option: s.discount_option,
      cash_given: s.cash_given,
      change: s.change,
      created_at: s.created_at,
    })))
    .filter((r) => matches(q, String(r.sale_no), r.product_name))
    .sort((a, b) => b.sale_no - a.sale_no);
