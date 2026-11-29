// Employee record shape, shared by both stores and the API.
// Field names follow the project brief's Employee Registration page.
export const EMPLOYEE_FIELDS = [
  'employee_number', 'first_name', 'middle_name', 'last_name', 'suffix',
  'birthdate', 'gender', 'nationality', 'civil_status',
  'department', 'designation', 'qualified_dep_status', 'employee_status', 'paydate',
  'contact_no', 'email', 'social_media_type', 'social_media_account',
  'address_line1', 'address_line2', 'city', 'province', 'country', 'zip_code',
  'picture_path',
];

export const REQUIRED_EMPLOYEE_FIELDS = ['employee_number', 'first_name', 'last_name'];

export class DuplicateError extends Error {}

// Lower-cased "contains" match used by every report search.
export const matches = (q, ...values) => {
  const needle = String(q ?? '').trim().toLowerCase();
  return !needle || values.some((v) => String(v ?? '').toLowerCase().includes(needle));
};
