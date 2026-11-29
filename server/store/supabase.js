// Data store backed by Supabase (Postgres). Every route reaches the database
// through a store object, so tests can swap in the in-memory store instead.
import { createClient } from '@supabase/supabase-js';
import { DuplicateError } from './employees.js';

export function createSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    console.warn('[supabase] SUPABASE_URL or SUPABASE_SECRET_KEY missing: database calls will fail until .env is filled in.');
  }
  // Secret key: bypasses Row Level Security, so it must never reach the browser.
  return createClient(url || 'http://localhost', key || 'missing', {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

// Strip characters that have meaning in PostgREST filter syntax.
const safeTerm = (q) => String(q ?? '').replace(/[,()*%\\]/g, ' ').trim();

const UNIQUE_VIOLATION = '23505';
const PAYROLL_SELECT = '*, employee:employees(*)';
const SALE_SELECT = '*, items:sale_items(*)';

export function createSupabaseStore(db = createSupabaseClient()) {
  return {
    db,
    users: {
      findByUsername: async (username) =>
        unwrap(await db.from('users').select('*').eq('username', username).maybeSingle()),
      findByEmployeeId: async (employeeId) =>
        unwrap(await db.from('users').select('*').eq('employee_id', employeeId).maybeSingle()),
      findById: async (id) =>
        unwrap(await db.from('users').select('*').eq('id', id).maybeSingle()),
      create: async (row) => {
        const { data, error } = await db.from('users').insert(row).select('*').single();
        if (error?.code === UNIQUE_VIOLATION) throw new DuplicateError('Username taken');
        if (error) throw error;
        return data;
      },
      update: async (id, row) => {
        const { data, error } = await db.from('users').update(row).eq('id', id).select('*').single();
        if (error?.code === UNIQUE_VIOLATION) throw new DuplicateError('Username taken');
        if (error) throw error;
        return data;
      },
      remove: async (id) => {
        unwrap(await db.from('users').delete().eq('id', id));
      },
      search: async (q) => {
        const rows = unwrap(await db.from('users').select('*, employee:employees(*)').order('username'));
        const term = safeTerm(q).toLowerCase();
        return rows.filter((u) => !term || [u.username, u.employee?.employee_number, u.employee?.first_name, u.employee?.last_name]
          .some((v) => String(v ?? '').toLowerCase().includes(term)));
      },
    },
    sales: {
      create: async (sale, items) => {
        const saved = unwrap(await db.from('sales').insert(sale).select('*').single());
        const rows = unwrap(await db.from('sale_items').insert(items.map((it) => ({ ...it, sale_id: saved.id }))).select('*'));
        return { ...saved, items: rows };
      },
      findByNo: async (saleNo) =>
        unwrap(await db.from('sales').select(SALE_SELECT).eq('sale_no', saleNo).maybeSingle()),
      replace: async (saleNo, sale, items) => {
        const saved = unwrap(await db.from('sales').update({ ...sale, updated_at: new Date().toISOString() })
          .eq('sale_no', saleNo).select('*').single());
        unwrap(await db.from('sale_items').delete().eq('sale_id', saved.id));
        const rows = unwrap(await db.from('sale_items').insert(items.map((it) => ({ ...it, sale_id: saved.id }))).select('*'));
        return { ...saved, items: rows };
      },
      since: async (isoStart) =>
        unwrap(await db.from('sales').select(SALE_SELECT).gte('created_at', isoStart).order('created_at', { ascending: false })),
      all: async () =>
        unwrap(await db.from('sales').select(SALE_SELECT).order('sale_no', { ascending: false })),
    },
    photos: {
      // Public bucket "employee-photos" (created by db/reset.sql). Returns the photo's public URL.
      upload: async (name, buffer, contentType) => {
        const bucket = db.storage.from('employee-photos');
        const { error } = await bucket.upload(name, buffer, { contentType, upsert: false });
        if (error) throw error;
        return bucket.getPublicUrl(name).data.publicUrl;
      },
    },
    employees: {
      create: async (row) => {
        const { data, error } = await db.from('employees').insert(row).select('*').single();
        if (error?.code === UNIQUE_VIOLATION) throw new DuplicateError('Employee Number already exists');
        if (error) throw error;
        return data;
      },
      findByNumber: async (number) =>
        unwrap(await db.from('employees').select('*').eq('employee_number', number).maybeSingle()),
      findById: async (id) =>
        unwrap(await db.from('employees').select('*').eq('id', id).maybeSingle()),
      search: async (q) => {
        let query = db.from('employees').select('*').order('employee_number');
        const term = safeTerm(q);
        if (term) {
          query = query.or(['employee_number', 'first_name', 'middle_name', 'last_name']
            .map((c) => `${c}.ilike.%${term}%`).join(','));
        }
        return unwrap(await query);
      },
    },
    payroll: {
      create: async (row) => {
        const { data, error } = await db.from('payroll').insert(row).select(PAYROLL_SELECT).single();
        if (error?.code === UNIQUE_VIOLATION) throw new DuplicateError('Payroll already saved for this paydate');
        if (error) throw error;
        return data;
      },
      find: async (employeeId, paydate) =>
        unwrap(await db.from('payroll').select(PAYROLL_SELECT).eq('employee_id', employeeId).eq('paydate', paydate).maybeSingle()),
      update: async (id, row) =>
        unwrap(await db.from('payroll').update({ ...row, updated_at: new Date().toISOString() }).eq('id', id).select(PAYROLL_SELECT).single()),
      search: async (q) => {
        // Search the employees first, then their payrolls (an "or" across a joined table is awkward in PostgREST).
        let query = db.from('payroll').select(PAYROLL_SELECT).order('paydate', { ascending: false });
        const term = safeTerm(q);
        if (term) {
          const people = unwrap(await db.from('employees').select('id')
            .or(['employee_number', 'first_name', 'middle_name', 'last_name'].map((c) => `${c}.ilike.%${term}%`).join(',')));
          if (!people.length) return [];
          query = query.in('employee_id', people.map((p) => p.id));
        }
        return unwrap(await query);
      },
    },
  };
}
