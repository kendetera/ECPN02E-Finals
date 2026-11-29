import { useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '../api.js';
import Field from '../components/Field.jsx';
import Modal from '../components/Modal.jsx';
import PageHead from '../components/PageHead.jsx';
import { PhotoSlot } from '../components/Photo.jsx';
import Payslip from '../components/Payslip.jsx';
import { QUALIFIED_DEP_STATUSES } from '../options.js';
import { computePayroll, OTHER_DEDUCTIONS } from '../../../shared/payroll.js';

const money = (n) => Number(n).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Typed inputs. Changing any of them clears the computed fields that depend on them.
const INCOME_INPUTS = ['basic_rate', 'basic_hours', 'honorarium_rate', 'honorarium_hours', 'other_rate', 'other_hours'];
const GROSS_OUTPUTS = ['basic_income', 'honorarium_income', 'other_income', 'gross_income',
  'sss_contribution', 'philhealth_contribution', 'pagibig_contribution', 'income_tax'];
const NET_OUTPUTS = ['total_deductions', 'net_income'];

const EMPTY = {};

export default function Payroll() {
  const [form, setFormRaw] = useState(EMPTY);
  const [employee, setEmployee] = useState(null);
  const [lookup, setLookup] = useState('');
  const [popup, setPopup] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(null);     // payroll already on file for this employee + paydate
  const [payslip, setPayslip] = useState(null); // the record just saved, for the payslip
  const [busy, setBusy] = useState(false);
  const [showPayslip, setShowPayslip] = useState(false);

  // Editing an input invalidates what was computed from it (as if the button was never pressed).
  const setForm = (update) =>
    setFormRaw((prev) => {
      const next = typeof update === 'function' ? update(prev) : update;
      const changed = Object.keys(next).filter((k) => next[k] !== prev[k]);
      const clear = {};
      if (changed.some((k) => INCOME_INPUTS.includes(k))) [...GROSS_OUTPUTS, ...NET_OUTPUTS].forEach((k) => (clear[k] = ''));
      else if (changed.some((k) => OTHER_DEDUCTIONS.includes(k))) NET_OUTPUTS.forEach((k) => (clear[k] = ''));
      return { ...next, ...clear };
    });
  const f = { form, setForm };
  const ro = (name) => ({ name, readOnly: true, form, setForm });

  // A payroll already saved for this employee and paydate: load it so Update can change it.
  const loadSaved = async (number, paydate) => {
    if (!number || !paydate) return setSaved(null);
    const existing = await api(`/payroll/for/${encodeURIComponent(number)}?paydate=${paydate}`).catch(() => null);
    setSaved(existing);
    if (existing) {
      const inputs = Object.fromEntries([...INCOME_INPUTS, ...OTHER_DEDUCTIONS].map((k) => [k, existing[k] ? String(existing[k]) : '']));
      const outputs = Object.fromEntries([...GROSS_OUTPUTS, ...NET_OUTPUTS].map((k) => [k, money(existing[k])]));
      setFormRaw((x) => ({ ...x, ...inputs, ...outputs, qualified_dep_status: existing.qualified_dep_status ?? x.qualified_dep_status }));
    }
  };

  const search = async (e) => {
    e?.preventDefault();
    setError('');
    try {
      const emp = await api(`/employees/by-number/${encodeURIComponent(lookup.trim())}`);
      setEmployee(emp);
      setFormRaw({
        ...EMPTY,
        qualified_dep_status: emp.qualified_dep_status ?? '',
        paydate: emp.paydate ?? '',
      });
      await loadSaved(emp.employee_number, emp.paydate);
    } catch (err) {
      setEmployee(null);
      setSaved(null);
      setError(err.message);
    }
  };

  const changePaydate = (paydate) => {
    setFormRaw((x) => ({ ...x, paydate }));
    if (employee) loadSaved(employee.employee_number, paydate);
  };

  // SAVE / UPDATE: the server recomputes every figure from the typed values.
  const store = async (method) => {
    if (!employee) return setError('Search an employee first.');
    setBusy(true);
    setError('');
    try {
      const res = await api('/payroll', { method, body: { ...form, employee_number: employee.employee_number } });
      setPayslip(res.payroll);
      setPopup(method === 'POST' ? 'Payroll saved successfully.' : 'Payroll updated successfully.');
      newPayroll();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  // GROSS INCOME: incomes, gross and the regular deductions (as in the C# payroll).
  const grossIncome = () => {
    setError('');
    const r = computePayroll(form);
    const shown = Object.fromEntries(GROSS_OUTPUTS.map((k) => [k, money(r[k])]));
    setFormRaw((x) => ({ ...x, ...shown, total_deductions: '', net_income: '' }));
  };

  // NET INCOME: needs the gross first; adds the other deductions.
  const netIncome = () => {
    if (!form.gross_income) return setError('Compute gross income first.');
    setError('');
    const r = computePayroll(form);
    setFormRaw((x) => ({ ...x, total_deductions: money(r.total_deductions), net_income: money(r.net_income) }));
  };

  const newPayroll = () => {
    setFormRaw(EMPTY);
    setEmployee(null);
    setSaved(null);
    setLookup('');
    setError('');
  };

  const show = (k) => ({ value: employee?.[k] ?? '' });

  return (
    <section>
      <PageHead title="Payroll">SukiMart payroll for one pay cut-off. Search an employee, enter hours and loans, then compute.</PageHead>
      <form className="card sheet patterned payroll" onSubmit={(e) => e.preventDefault()}>
        <div className="payroll-cols">
          <div className="payroll-col">
            <h2 className="sheet-title">Employee Basic Info</h2>
            <div className="sheet-block payroll-id">
              <PhotoSlot url={employee?.picture_path} />
              <div className="grid">
                <label className="field">
                  <span>Employee Number</span>
                  <div className="input-with-button">
                    <input value={lookup} onChange={(e) => setLookup(e.target.value)} inputMode="numeric"
                      onKeyDown={(e) => e.key === 'Enter' && search(e)} />
                    <button type="button" onClick={search} disabled={!lookup.trim()}>
                      <Search size={18} aria-hidden="true" /> Search
                    </button>
                  </div>
                </label>
                <ReadOnly label="Department" {...show('department')} />
              </div>
            </div>

            <IncomeBlock title="Basic Income" prefix="basic" f={f} ro={ro} />
            <IncomeBlock title="Honorarium Income" prefix="honorarium" f={f} ro={ro} />
            <IncomeBlock title="Other Income" prefix="other" f={f} ro={ro} />

            <h2 className="sheet-title">Summary Income</h2>
            <div className="sheet-block grid g2">
              <Field label="Gross Income" {...ro('gross_income')} />
              <Field label="Net Income" {...ro('net_income')} className="net" />
            </div>
          </div>

          <div className="payroll-col">
            <div className="sheet-block grid g2 payroll-names">
              <ReadOnly label="Firstname" {...show('first_name')} />
              <ReadOnly label="Middle Name" {...show('middle_name')} />
              <ReadOnly label="Surname" {...show('last_name')} />
              <ReadOnly label="Civil Status" {...show('civil_status')} />
              <Field label="Qualified Dependents Status" name="qualified_dep_status" options={QUALIFIED_DEP_STATUSES} {...f} />
              <label className="field">
                <span>Paydate</span>
                <input type="date" value={form.paydate ?? ''} onChange={(e) => changePaydate(e.target.value)} />
              </label>
              <ReadOnly label="Employee Status" {...show('employee_status')} />
              <ReadOnly label="Designation" {...show('designation')} />
            </div>

            <h2 className="sheet-title">Regular Deductions</h2>
            <div className="sheet-block grid g2">
              <Field label="SSS Contribution" {...ro('sss_contribution')} />
              <Field label="PhilHealth Contribution" {...ro('philhealth_contribution')} />
              <Field label="Pagibig Contribution" {...ro('pagibig_contribution')} />
              <Field label="Income Tax Contribution" {...ro('income_tax')} />
            </div>

            <h2 className="sheet-title">Other Deductions</h2>
            <div className="sheet-block grid g2">
              <Money label="SSS Loan" name="sss_loan" f={f} />
              <Money label="Pagibig Loan" name="pagibig_loan" f={f} />
              <Money label="Faculty Savings Deposit" name="faculty_savings_deposit" f={f} />
              <Money label="Faculty Savings Loan" name="faculty_savings_loan" f={f} />
              <Money label="Salary Loan" name="salary_loan" f={f} />
              <Money label="Other Loans" name="other_loans" f={f} />
            </div>

            <h2 className="sheet-title">Deduction Summary</h2>
            <div className="sheet-block grid g2">
              <Field label="Total Deductions" {...ro('total_deductions')} />
            </div>
          </div>
        </div>

        {saved && (
          <p className="note" role="status">
            A payroll for {saved.paydate} is already saved for this employee. Its figures are loaded: change them and press Update.
          </p>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions payroll-actions">
          <button type="button" onClick={grossIncome}>Gross Income</button>
          <button type="button" onClick={netIncome}>Net Income</button>
          <button type="button" onClick={() => store('POST')} disabled={busy || !employee || !!saved}>Save</button>
          <button type="button" onClick={() => store('PUT')} disabled={busy || !employee || !saved}>Update</button>
          <button type="button" className="secondary" onClick={newPayroll}>New</button>
        </div>
      </form>
      <Modal
        message={popup}
        onClose={() => setPopup('')}
        extra={payslip && (
          <button type="button" className="secondary" onClick={() => { setPopup(''); setShowPayslip(true); }}>
            View payslip
          </button>
        )}
      />
      {showPayslip && <Payslip payroll={payslip} onClose={() => setShowPayslip(false)} />}
    </section>
  );
}

function IncomeBlock({ title, prefix, f, ro }) {
  return (
    <>
      <h2 className="sheet-title">{title}</h2>
      <div className="sheet-block grid g3">
        <Money label="Rate / Hour" name={`${prefix}_rate`} f={f} />
        <Field label="No. of Hours / Cut Off" name={`${prefix}_hours`} type="number" min="0" step="0.5" inputMode="decimal" {...f} />
        <Field label="Income / Cut Off" {...ro(`${prefix}_income`)} />
      </div>
    </>
  );
}

const Money = ({ label, name, f }) => (
  <Field label={label} name={name} type="number" min="0" step="0.01" inputMode="decimal" {...f} />
);

const ReadOnly = ({ label, value }) => (
  <label className="field">
    <span>{label}</span>
    <input value={value} readOnly tabIndex={-1} />
  </label>
);
