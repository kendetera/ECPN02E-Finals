// Input checks shared by the routes. Each returns an error message naming the field
// the way the page labels it, or null when the value is fine.

// A real calendar date in YYYY-MM-DD (rejects 2026-02-30, 2026-13-01, "yesterday").
export function isRealDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v ?? '')) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // Philippine date

export const checks = {
  text: (label, max) => (v) => (v != null && String(v).length > max ? `${label} is too long (max ${max} characters)` : null),
  date: (label, { past } = {}) => (v) => {
    if (v == null || v === '') return null;
    if (!isRealDate(v)) return `${label} is not a real date`;
    if (past && v > today()) return `${label} cannot be in the future`;
    return null;
  },
  email: (label) => (v) => (v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? `${label} is not a valid email address` : null),
  code: (label, max) => (v) =>
    (v && (String(v).length > max || !/^[A-Za-z0-9-]+$/.test(v)) ? `${label} may only use letters, numbers and dashes (max ${max})` : null),
  amount: (label, max) => (v) => {
    if (v === '' || v == null) return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) return `${label} must be a number of 0 or more`;
    if (n > max) return `${label} is too large (max ${max.toLocaleString('en-PH')})`;
    return null;
  },
};

// Runs { field: check } over an object; returns the first error message, or null.
export function firstError(obj, rules) {
  for (const [field, check] of Object.entries(rules)) {
    const msg = check(obj?.[field]);
    if (msg) return msg;
  }
  return null;
}
