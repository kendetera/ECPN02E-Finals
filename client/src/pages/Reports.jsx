import ReportPage from '../components/ReportPage.jsx';
import { peso } from '../api.js';
import { fullName } from '../options.js';


// Company Employee's List (project brief, report page).
export const EmployeeReport = () => (
  <ReportPage
    title="Employee Report"
    description="Company employee's list: every employee saved through Employee Registration."
    endpoint="/employees"
    searchLabel="Employee Number"
    placeholder="Employee Number or name"
    columns={[
      { label: 'Employee Number', code: true, render: (r) => r.employee_number },
      { label: 'Employee Name', render: fullName },
      { label: 'Date of Birth', render: (r) => r.birthdate ?? '' },
      { label: 'Qual. Dependents', render: (r) => r.qualified_dep_status },
      { label: 'Civil Status', render: (r) => r.civil_status },
      { label: 'Department', render: (r) => r.department },
      { label: 'Designation', render: (r) => r.designation },
      { label: 'Employee Status', render: (r) => r.employee_status },
    ]}
  />
);

// Employee's Payroll List (project brief, report page).
export const PayrollReport = () => (
  <ReportPage
    title="Payroll Report"
    description="Employee's payroll list: every payroll saved on the Payroll page, newest paydate first."
    endpoint="/payroll"
    searchLabel="Employee Number"
    placeholder="Employee Number or name"
    columns={[
      { label: 'Employee Number', code: true, render: (r) => r.employee?.employee_number },
      { label: 'Employee Name', render: (r) => fullName(r.employee) },
      { label: 'Basic Income', num: true, render: (r) => peso(r.basic_income) },
      { label: 'Honorarium Income', num: true, render: (r) => peso(r.honorarium_income) },
      { label: 'Other Income', num: true, render: (r) => peso(r.other_income) },
      { label: 'Gross Income', num: true, render: (r) => peso(r.gross_income) },
      { label: 'Total Deduction', num: true, render: (r) => peso(r.total_deductions) },
      { label: 'Net Income', num: true, render: (r) => peso(r.net_income) },
      { label: 'Paydate', render: (r) => r.paydate },
    ]}
    footer={(rows) => <>Total net income: <strong>{peso(rows.reduce((s, r) => s + Number(r.net_income), 0))}</strong></>}
  />
);

// POS Sales List (project brief, report page): one row per item sold.
export const SalesReport = () => (
  <ReportPage
    title="POS Sales Report"
    description="POS sales list: one row per item sold, newest Sale ID first."
    endpoint="/sales"
    searchLabel="Sale Id No."
    placeholder="Sale ID or product name"
    columns={[
      { label: 'Product Name', render: (r) => r.product_name },
      { label: 'Quantity', num: true, render: (r) => r.quantity },
      { label: 'Product Price', num: true, render: (r) => peso(r.product_price) },
      { label: 'Discount Amount', num: true, render: (r) => peso(r.discount_amount) },
      { label: 'Discounted Amount', num: true, render: (r) => peso(r.discounted_amount) },
      { label: 'Discount Option', render: (r) => r.discount_option },
      { label: 'Cash Given', num: true, render: (r) => peso(r.cash_given) },
      { label: 'Change', num: true, render: (r) => peso(r.change) },
      { label: 'Sale ID', code: true, num: true, render: (r) => r.sale_no },
    ]}
    footer={(rows) => (
      <>{new Set(rows.map((r) => r.sale_no)).size} sales · Total sold: <strong>{peso(rows.reduce((s, r) => s + Number(r.discounted_amount), 0))}</strong></>
    )}
  />
);

export const UserReport = () => (
  <ReportPage
    title="User Account Report"
    description="All login accounts, their user type and status."
    endpoint="/users"
    searchLabel="Username"
    placeholder="Username, Employee Number or name"
    columns={[
      { label: 'Username', code: true, render: (r) => r.username },
      { label: 'Name', render: (r) => fullName(r.employee) || '—' },
      { label: 'User Type', render: (r) => r.role.charAt(0).toUpperCase() + r.role.slice(1) },
      { label: 'User Status', render: (r) => r.user_status },
      { label: 'Employee Number', render: (r) => r.employee?.employee_number ?? '—' },
    ]}
  />
);
