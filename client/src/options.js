// Dropdown choices used on the brief's forms.
export const GENDERS = ['Male', 'Female'];
export const NATIONALITIES = ['Filipino', 'American', 'Chinese', 'Japanese', 'Korean', 'Indian', 'Other'];
export const CIVIL_STATUSES = ['Single', 'Married', 'Widowed', 'Legally Separated'];
// BIR qualified dependents status (single or married, with 0–4 dependents).
export const QUALIFIED_DEP_STATUSES = ['S or ME', 'S1 or ME1', 'S2 or ME2', 'S3 or ME3', 'S4 or ME4'];
export const EMPLOYEE_STATUSES = ['Permanent', 'Probationary', 'Contractual', 'Part Time'];
export const SOCIAL_MEDIA = ['Facebook', 'Instagram', 'X (Twitter)', 'TikTok', 'LinkedIn', 'Viber'];
export const COUNTRIES = ['Philippines', 'United States', 'Japan', 'Singapore', 'Other'];

// Typing limits per field name. They mirror the server's checks (server/routes/*.js),
// so people hit the limit while typing instead of getting an error on Save.
export const MAX_LENGTH = {
  employee_number: 20, first_name: 60, middle_name: 60, last_name: 60, suffix: 10,
  department: 80, designation: 80, contact_no: 30, email: 120, social_media_account: 100,
  address_line1: 150, address_line2: 150, city: 80, province: 80, zip_code: 10,
  username: 40, password: 72, confirm_password: 72,
};
export const MAX_NUMBER = {
  basic_rate: 100000, honorarium_rate: 100000, other_rate: 100000,
  basic_hours: 744, honorarium_hours: 744, other_hours: 744,
  sss_loan: 10000000, pagibig_loan: 10000000, faculty_savings_deposit: 10000000,
  faculty_savings_loan: 10000000, salary_loan: 10000000, other_loans: 10000000,
};

export const fullName = (e) =>
  e ? [e.first_name, e.middle_name, e.last_name, e.suffix].filter(Boolean).join(' ') : '';
