// Dropdown choices used on the brief's forms.
export const GENDERS = ['Male', 'Female'];
export const NATIONALITIES = ['Filipino', 'American', 'Chinese', 'Japanese', 'Korean', 'Indian', 'Other'];
export const CIVIL_STATUSES = ['Single', 'Married', 'Widowed', 'Legally Separated'];
// BIR qualified dependents status (single or married, with 0–4 dependents).
export const QUALIFIED_DEP_STATUSES = ['S or ME', 'S1 or ME1', 'S2 or ME2', 'S3 or ME3', 'S4 or ME4'];
export const EMPLOYEE_STATUSES = ['Permanent', 'Probationary', 'Contractual', 'Part Time'];
export const SOCIAL_MEDIA = ['Facebook', 'Instagram', 'X (Twitter)', 'TikTok', 'LinkedIn', 'Viber'];
export const COUNTRIES = ['Philippines', 'United States', 'Japan', 'Singapore', 'Other'];

export const fullName = (e) =>
  e ? [e.first_name, e.middle_name, e.last_name, e.suffix].filter(Boolean).join(' ') : '';
