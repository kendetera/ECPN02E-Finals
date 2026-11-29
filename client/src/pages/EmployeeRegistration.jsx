import { useState } from 'react';
import { api } from '../api.js';
import Field from '../components/Field.jsx';
import Modal from '../components/Modal.jsx';
import PageHead from '../components/PageHead.jsx';
import { PhotoPicker } from '../components/Photo.jsx';
import {
  GENDERS, NATIONALITIES, CIVIL_STATUSES, QUALIFIED_DEP_STATUSES, EMPLOYEE_STATUSES, SOCIAL_MEDIA, COUNTRIES,
} from '../options.js';

const EMPTY = { nationality: 'Filipino', country: 'Philippines' };

// Employee Registration, laid out like the project brief's "Employee Personal Information" sheet.
export default function EmployeeRegistration() {
  const [form, setForm] = useState(EMPTY);
  const [popup, setPopup] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const f = { form, setForm };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api('/employees', { method: 'POST', body: form });
      setForm(EMPTY);
      setPopup(`Employee ${res.employee_number} saved successfully.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    setForm(EMPTY);
    setError('');
  };

  return (
    <section>
      <PageHead title="Employee Registration">Employee personal information. Save stores the record; Cancel clears the form.</PageHead>
      <form className="card sheet patterned" onSubmit={save}>
        <div className="sheet-block photo-block">
          <PhotoPicker url={form.picture_path} onUploaded={(url) => setForm((x) => ({ ...x, picture_path: url }))} />
          <div className="grid g4">
            <Field label="First Name" name="first_name" required {...f} />
            <Field label="Middle Name" name="middle_name" {...f} />
            <Field label="Last Name" name="last_name" required {...f} />
            <Field label="Suffix" name="suffix" placeholder="Jr., III" {...f} />
            <Field label="Date of Birth" name="birthdate" type="date" {...f} />
            <Field label="Gender" name="gender" options={GENDERS} {...f} />
            <Field label="Nationality" name="nationality" options={NATIONALITIES} {...f} />
            <Field label="Civil Status" name="civil_status" options={CIVIL_STATUSES} {...f} />
          </div>
        </div>

        <div className="sheet-block grid g4">
          <Field label="Department" name="department" className="w2" {...f} />
          <Field label="Designation" name="designation" {...f} />
          <Field label="Qualified Dep. Status" name="qualified_dep_status" options={QUALIFIED_DEP_STATUSES} {...f} />
          <Field label="Employee Status" name="employee_status" options={EMPLOYEE_STATUSES} className="w2" {...f} />
          <Field label="Paydate" name="paydate" type="date" {...f} />
          <Field label="Employee Number" name="employee_number" required inputMode="numeric" {...f} />
        </div>

        <h2 className="sheet-title">Contact Info</h2>
        <div className="sheet-block grid g2">
          <Field label="Contact No." name="contact_no" type="tel" {...f} />
          <Field label="Email" name="email" type="email" {...f} />
          <Field label="Other (Social Media)" name="social_media_type" options={SOCIAL_MEDIA} {...f} />
          <Field label="Social Media Account ID/No." name="social_media_account" {...f} />
        </div>

        <h2 className="sheet-title">Address</h2>
        <div className="sheet-block grid g2">
          <Field label="Address Line 1" name="address_line1" className="w-all" {...f} />
          <Field label="Address Line 2" name="address_line2" className="w-all" {...f} />
          <Field label="City/Municipality" name="city" {...f} />
          <Field label="State/Province" name="province" {...f} />
          <Field label="Country" name="country" options={COUNTRIES} {...f} />
          <Field label="Zip Code" name="zip_code" inputMode="numeric" {...f} />
          <Field label="Picture Path" name="picture_path" className="w-all" readOnly placeholder="Filled in when a photo is chosen" {...f} />
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          <button type="button" className="secondary" onClick={cancel}>Cancel</button>
        </div>
      </form>
      <Modal message={popup} onClose={() => setPopup('')} />
    </section>
  );
}
