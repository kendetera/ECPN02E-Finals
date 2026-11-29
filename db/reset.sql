-- SukiMart database RESET (switch to the project-brief fields).
-- Run ONCE in Supabase: SQL Editor -> New query -> paste all of this -> Run.
--
-- What it does:
--   1. Remembers your admin login(s) (username + password + type).
--   2. DELETES every table and all their data: employees, payroll, sales, user accounts.
--      This cannot be undone. All current data is made-up test data.
--   3. Creates the new tables (same as db/schema.sql) and the employee-photos bucket.
--   4. Puts the admin login(s) back, so you can still log in.

begin;

create temporary table keep_admins on commit drop as
  select username, password_hash, role from users where role = 'admin';

drop table if exists sale_items cascade;
drop table if exists sales cascade;
drop table if exists payroll cascade;
drop table if exists users cascade;
drop table if exists employees cascade;
drop sequence if exists employee_code_seq;
drop sequence if exists receipt_no_seq;

-- ===== new schema (copied from db/schema.sql) =====

create extension if not exists pgcrypto;

-- Employees (fields from the brief's Employee Registration page) -------------
create table if not exists employees (
  id uuid primary key default gen_random_uuid(),
  employee_number text unique not null,         -- typed in, required, unique
  first_name text not null,
  middle_name text,
  last_name text not null,
  suffix text,
  birthdate date,
  gender text,
  nationality text default 'Filipino',
  civil_status text,
  department text,
  designation text,
  qualified_dep_status text,                    -- S or ME ... S4 or ME4
  employee_status text,
  paydate date,
  contact_no text,
  email text,
  social_media_type text,
  social_media_account text,
  address_line1 text,
  address_line2 text,
  city text,
  province text,
  country text default 'Philippines',
  zip_code text,
  picture_path text,                            -- public URL of the photo in Storage
  created_at timestamptz not null default now()
);

-- User accounts -------------------------------------------------------------
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  password_hash text not null,
  role text not null default 'cashier',   -- "User Type"; roles are listed in server/roles.js
  user_status text not null default 'Active' check (user_status in ('Active', 'Inactive')),
  employee_id uuid references employees(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Payroll (one per employee per paydate; fields from the brief's Payroll page) --
-- Typed values are stored as entered; every income/deduction figure is computed
-- by the server (shared/payroll.js) on Save and Update.
create table if not exists payroll (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id) on delete cascade,
  paydate date not null,
  qualified_dep_status text,
  basic_rate numeric(12, 2) not null default 0,
  basic_hours numeric(8, 2) not null default 0,
  basic_income numeric(12, 2) not null default 0,
  honorarium_rate numeric(12, 2) not null default 0,
  honorarium_hours numeric(8, 2) not null default 0,
  honorarium_income numeric(12, 2) not null default 0,
  other_rate numeric(12, 2) not null default 0,
  other_hours numeric(8, 2) not null default 0,
  other_income numeric(12, 2) not null default 0,
  gross_income numeric(12, 2) not null default 0,
  sss_contribution numeric(12, 2) not null default 0,
  philhealth_contribution numeric(12, 2) not null default 0,
  pagibig_contribution numeric(12, 2) not null default 0,
  income_tax numeric(12, 2) not null default 0,
  sss_loan numeric(12, 2) not null default 0,
  pagibig_loan numeric(12, 2) not null default 0,
  faculty_savings_deposit numeric(12, 2) not null default 0,
  faculty_savings_loan numeric(12, 2) not null default 0,
  salary_loan numeric(12, 2) not null default 0,
  other_loans numeric(12, 2) not null default 0,
  total_deductions numeric(12, 2) not null default 0,
  net_income numeric(12, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  unique (employee_id, paydate)
);

-- POS sales: one sale (Sale ID) with one row per item, as in the brief's POS Sales List.
-- Prices come from the catalogue in shared/catalog.js; the server computes every amount.
create table if not exists sales (
  id uuid primary key default gen_random_uuid(),
  sale_no bigint generated always as identity unique,   -- the "Sale ID" shown to users
  discount_option text not null,                        -- Senior Citizen / With Disc. Card / Employee Disc. / No Discount
  cash_given numeric(12, 2) not null,
  change numeric(12, 2) not null,
  total_quantity integer not null,
  total_discount numeric(12, 2) not null,
  total_discounted numeric(12, 2) not null,
  cashier text,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table if not exists sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  product_price numeric(12, 2) not null,
  quantity integer not null check (quantity > 0),
  discount_amount numeric(12, 2) not null,
  discounted_amount numeric(12, 2) not null
);

-- Lock everything down to the server's secret key -----------------------------
alter table employees enable row level security;
alter table users enable row level security;
alter table payroll enable row level security;
alter table sales enable row level security;
alter table sale_items enable row level security;

-- Let the server's secret key (service_role) use the tables. Newer Supabase projects
-- do not grant this automatically. anon/authenticated get nothing.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

-- Employee photos: a public Storage bucket the server uploads to (with the secret key).
-- Public read, so the photo URLs in employees.picture_path open directly.
insert into storage.buckets (id, name, public)
values ('employee-photos', 'employee-photos', true)
on conflict (id) do update set public = true;

-- ===== restore the admin login(s) =====
insert into users (username, password_hash, role, user_status)
select username, password_hash, role, 'Active' from keep_admins;

commit;
