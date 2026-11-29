// POS order maths, used by the POS page and recomputed by the server on Save/Update.
import { round2 } from './payroll.js';

// One discount applies to the whole order.
export const DISCOUNTS = [
  { key: 'senior', label: 'Senior Citizen', rate: 0.20 },
  { key: 'card', label: 'With Disc. Card', rate: 0.15 },
  { key: 'employee', label: 'Employee Disc.', rate: 0.10 },
  { key: 'none', label: 'No Discount', rate: 0 },
];
export const discountFor = (key) => DISCOUNTS.find((d) => d.key === key) ?? null;

// A cart line priced with the order's discount. Amounts are for the whole line (price × quantity),
// matching the brief's POS Sales List (e.g. 2 × ₱3,200 with Disc. Card: discount ₱960, discounted ₱5,440).
export function priceLine({ price, quantity }, rate) {
  const gross = price * quantity;
  const discount = round2(gross * rate);
  return { discount_amount: discount, discounted_amount: round2(gross - discount) };
}

// Totals for the whole cart: Total Quantity, Total Discount Given, Total Discounted Amount.
export function priceOrder(lines, discountKey) {
  const rate = discountFor(discountKey)?.rate ?? 0;
  const priced = lines.map((l) => ({ ...l, ...priceLine(l, rate) }));
  return {
    lines: priced,
    total_quantity: priced.reduce((s, l) => s + l.quantity, 0),
    total_discount: round2(priced.reduce((s, l) => s + l.discount_amount, 0)),
    total_discounted: round2(priced.reduce((s, l) => s + l.discounted_amount, 0)),
  };
}

export const changeFor = (cash, totalDue) => round2(Number(cash) - totalDue);

// Keypad arithmetic (+ − × ÷) for the Quantity / Cash Given fields, without eval().
// Returns a number, or null when the expression is incomplete or invalid.
export function evaluate(expression) {
  const tokens = String(expression).replace(/\s+/g, '').match(/\d+(?:\.\d+)?|\.\d+|[-+*/]/g);
  if (!tokens || tokens.join('') !== String(expression).replace(/\s+/g, '')) return null;
  let i = 0;
  const number = () => {
    let sign = 1;
    while (tokens[i] === '-' || tokens[i] === '+') sign *= tokens[i++] === '-' ? -1 : 1;
    const t = tokens[i++];
    return t !== undefined && /^[\d.]/.test(t) ? sign * Number(t) : NaN;
  };
  const term = () => {
    let v = number();
    while (tokens[i] === '*' || tokens[i] === '/') {
      const op = tokens[i++];
      const r = number();
      v = op === '*' ? v * r : v / r;
    }
    return v;
  };
  let v = term();
  while (tokens[i] === '+' || tokens[i] === '-') {
    const op = tokens[i++];
    const r = term();
    v = op === '+' ? v + r : v - r;
  }
  return i === tokens.length && Number.isFinite(v) ? round2(v) : null;
}
