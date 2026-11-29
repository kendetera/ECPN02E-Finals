import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '../api.js';
import Field from '../components/Field.jsx';
import Modal from '../components/Modal.jsx';
import PageHead from '../components/PageHead.jsx';
import { PhotoSlot } from '../components/Photo.jsx';

const STATUSES = ['Active', 'Inactive'];
const typeLabel = (r) => r.charAt(0).toUpperCase() + r.slice(1);
const EMPTY = { user_status: 'Active' };

// User Account Information (project brief): look up by Employee Number or Username,
// then Save (new), Update, Delete or Cancel.
export default function UserAccount() {
  const [form, setForm] = useState(EMPTY);
  const [employee, setEmployee] = useState(null);
  const [account, setAccount] = useState(null); // the existing account being edited, if any
  const [lookup, setLookup] = useState('');
  const [roles, setRoles] = useState([]);
  const [popup, setPopup] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const f = { form, setForm };

  useEffect(() => {
    api('/users/roles').then(setRoles).catch(() => {});
  }, []);

  const reset = () => {
    setForm(EMPTY);
    setEmployee(null);
    setAccount(null);
    setLookup('');
    setError('');
  };

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  // Search: digits look like an Employee Number; anything else is treated as a Username.
  const search = (e) => {
    e?.preventDefault();
    const term = lookup.trim();
    if (!term) return;
    run(async () => {
      const byNumber = /^\d/.test(term); // Employee Numbers start with a digit
      const query = byNumber ? `employee_number=${encodeURIComponent(term)}` : `username=${encodeURIComponent(term)}`;
      const res = await api(`/users/lookup?${query}`);
      setEmployee(res.employee);
      setAccount(res.account);
      setForm({
        username: res.account?.username ?? '',
        password: '',
        confirm_password: '',
        role: res.account?.role ?? '',
        user_status: res.account?.user_status ?? 'Active',
        employee_number: res.employee?.employee_number ?? '',
      });
    });
  };

  const save = () => run(async () => {
    await api('/users', { method: 'POST', body: form });
    reset();
    setPopup('Account saved successfully.');
  });

  const update = () => run(async () => {
    await api(`/users/${account.id}`, { method: 'PUT', body: form });
    reset();
    setPopup('Account updated successfully.');
  });

  const remove = () => run(async () => {
    setConfirm(false);
    await api(`/users/${account.id}`, { method: 'DELETE' });
    reset();
    setPopup('Account deleted.');
  });

  const show = (k) => ({ value: employee?.[k] ?? '' });

  return (
    <section>
      <PageHead title="User Account">User account information. Search an Employee Number or Username to load an account.</PageHead>
      <form className="card sheet patterned account" onSubmit={(e) => e.preventDefault()}>
        <div className="search account-search" role="search">
          <label htmlFor="acct-q" className="search-label">Employee Number or Username:</label>
          <input id="acct-q" type="search" value={lookup} onChange={(e) => setLookup(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && search(e)} />
          <button type="button" onClick={search} disabled={!lookup.trim() || busy}>
            <Search size={18} aria-hidden="true" /> Search
          </button>
        </div>

        <div className="sheet-block photo-block">
          <PhotoSlot url={employee?.picture_path} />
          <div className="grid g5">
            <ReadOnly label="First Name" {...show('first_name')} />
            <ReadOnly label="Middle Name" {...show('middle_name')} />
            <ReadOnly label="Last Name" {...show('last_name')} />
            <ReadOnly label="Suffix" {...show('suffix')} />
            <ReadOnly label="Department" {...show('department')} />
            <ReadOnly label="Designation" {...show('designation')} className="w2" />
            <Field label="Username" name="username" required autoComplete="off" {...f} />
            <Field label="Password" name="password" type="password" required={!account} autoComplete="new-password"
              placeholder={account ? 'Leave blank to keep' : ''} className="w2" {...f} />
            <Field label="Confirm Password" name="confirm_password" type="password" required={!account} autoComplete="new-password" className="w2" {...f} />
            <Field label="User Type" name="role" required options={roles.map((r) => [r, typeLabel(r)])} {...f} />
            <Field label="User Status" name="user_status" required options={STATUSES} {...f} />
            <Field label="Employee Number" name="employee_number" required={!account} inputMode="numeric" {...f} />
          </div>
        </div>

        {account && <p className="note" role="status">Editing the account “{account.username}”. Use Update to save changes.</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          <button type="button" onClick={save} disabled={busy || !!account}>Save</button>
          <button type="button" onClick={update} disabled={busy || !account}>Update</button>
          <button type="button" className="danger" onClick={() => setConfirm(true)} disabled={busy || !account}>Delete</button>
          <button type="button" className="secondary" onClick={reset}>Cancel</button>
        </div>
      </form>
      <Modal message={popup} onClose={() => setPopup('')} />
      <Modal
        message={confirm ? `Delete the account “${account?.username}”? This cannot be undone.` : ''}
        onClose={() => setConfirm(false)}
        onConfirm={remove}
      />
    </section>
  );
}

const ReadOnly = ({ label, value, className = '' }) => (
  <label className={`field ${className}`.trim()}>
    <span>{label}</span>
    <input value={value} readOnly tabIndex={-1} />
  </label>
);
