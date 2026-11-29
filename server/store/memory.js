// In-memory data store with the same interface as the Supabase store.
// Used by the API tests; never used in production.
import { randomUUID } from 'node:crypto';
import { DuplicateError, matches } from './employees.js';

export function createMemoryStore(seed = {}) {
  const tables = {
    users: structuredClone(seed.users ?? []),
    employees: structuredClone(seed.employees ?? []),
    payroll: structuredClone(seed.payroll ?? []),
    sales: structuredClone(seed.sales ?? []), // each sale carries its items
  };
  let nextSaleNo = tables.sales.reduce((m, s) => Math.max(m, s.sale_no), 0) + 1;
  const withItemIds = (items) => items.map((it) => ({ id: randomUUID(), ...it }));
  const withEmployee = (p) => ({ ...p, employee: tables.employees.find((e) => e.id === p.employee_id) ?? null });

  return {
    tables, // tests may inspect what was written
    users: {
      findByUsername: async (username) => tables.users.find((u) => u.username === username) ?? null,
      findByEmployeeId: async (employeeId) => tables.users.find((u) => u.employee_id === employeeId) ?? null,
      findById: async (id) => tables.users.find((u) => u.id === id) ?? null,
      create: async (row) => {
        if (tables.users.some((u) => u.username === row.username)) throw new DuplicateError('Username taken');
        const saved = { id: randomUUID(), created_at: new Date().toISOString(), ...row };
        tables.users.push(saved);
        return saved;
      },
      update: async (id, row) => {
        if (row.username && tables.users.some((u) => u.username === row.username && u.id !== id)) {
          throw new DuplicateError('Username taken');
        }
        const u = tables.users.find((x) => x.id === id);
        Object.assign(u, row);
        return u;
      },
      remove: async (id) => {
        tables.users = tables.users.filter((u) => u.id !== id);
      },
      search: async (q) =>
        tables.users
          .map((u) => ({ ...u, employee: tables.employees.find((e) => e.id === u.employee_id) ?? null }))
          .filter((u) => matches(q, u.username, u.employee?.employee_number, u.employee?.first_name, u.employee?.last_name))
          .sort((a, b) => a.username.localeCompare(b.username)),
    },
    photos: {
      upload: async (name, buffer, contentType) => {
        (tables.photos ??= []).push({ name, size: buffer.length, contentType });
        return `https://photos.test/${name}`;
      },
    },
    employees: {
      create: async (row) => {
        if (tables.employees.some((e) => e.employee_number === row.employee_number)) {
          throw new DuplicateError('Employee Number already exists');
        }
        const saved = { id: randomUUID(), created_at: new Date().toISOString(), ...row };
        tables.employees.push(saved);
        return saved;
      },
      findByNumber: async (number) => tables.employees.find((e) => e.employee_number === number) ?? null,
      findById: async (id) => tables.employees.find((e) => e.id === id) ?? null,
      search: async (q) =>
        tables.employees
          .filter((e) => matches(q, e.employee_number, e.first_name, e.middle_name, e.last_name))
          .sort((a, b) => a.employee_number.localeCompare(b.employee_number)),
    },
    payroll: {
      create: async (row) => {
        if (tables.payroll.some((p) => p.employee_id === row.employee_id && p.paydate === row.paydate)) {
          throw new DuplicateError('Payroll already saved for this paydate');
        }
        const saved = { id: randomUUID(), created_at: new Date().toISOString(), ...row };
        tables.payroll.push(saved);
        return withEmployee(saved);
      },
      find: async (employeeId, paydate) => {
        const p = tables.payroll.find((x) => x.employee_id === employeeId && x.paydate === paydate);
        return p ? withEmployee(p) : null;
      },
      update: async (id, row) => {
        const p = tables.payroll.find((x) => x.id === id);
        Object.assign(p, row, { updated_at: new Date().toISOString() });
        return withEmployee(p);
      },
      search: async (q) =>
        tables.payroll
          .map(withEmployee)
          .filter((p) => matches(q, p.employee?.employee_number, p.employee?.first_name, p.employee?.middle_name, p.employee?.last_name))
          .sort((a, b) => b.paydate.localeCompare(a.paydate)),
    },
    sales: {
      create: async (sale, items) => {
        const saved = { id: randomUUID(), sale_no: nextSaleNo++, created_at: new Date().toISOString(), ...sale, items: withItemIds(items) };
        tables.sales.push(saved);
        return saved;
      },
      findByNo: async (saleNo) => tables.sales.find((s) => s.sale_no === saleNo) ?? null,
      replace: async (saleNo, sale, items) => {
        const s = tables.sales.find((x) => x.sale_no === saleNo);
        Object.assign(s, sale, { items: withItemIds(items), updated_at: new Date().toISOString() });
        return s;
      },
      since: async (isoStart) => tables.sales.filter((s) => s.created_at >= isoStart),
      all: async () => tables.sales,
    },
  };
}
