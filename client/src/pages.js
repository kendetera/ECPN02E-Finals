import {
  House, UserPlus, Users, Wallet, ReceiptText, ShoppingCart, ChartColumn, UserCog, IdCard,
} from 'lucide-react';

// Sidebar, in the order the project brief lists it. `key` must match a page key in server/roles.js.
export const PAGES = [
  { key: 'dashboard', path: '/', label: 'Home', icon: House },
  { key: 'employee-registration', path: '/employees/register', label: 'Employee Registration', icon: UserPlus },
  { key: 'employee-report', path: '/reports/employees', label: 'Employee Report', icon: Users },
  { key: 'payroll', path: '/payroll', label: 'Payroll', icon: Wallet },
  { key: 'payroll-report', path: '/reports/payroll', label: 'Payroll Report', icon: ReceiptText },
  { key: 'pos', path: '/pos', label: 'POS', icon: ShoppingCart },
  { key: 'sales-report', path: '/reports/sales', label: 'POS Sales Report', icon: ChartColumn },
  { key: 'user-account', path: '/users', label: 'User Account', icon: UserCog },
  { key: 'user-report', path: '/reports/users', label: 'User Account Report', icon: IdCard },
];

export const STORE_NAME = 'SukiMart';
export const TAGLINE = "Your suki's neighborhood store";
