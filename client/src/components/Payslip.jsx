import { Printer, X } from 'lucide-react';
import { fullName } from '../options.js';

const money = (n) => Number(n ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Printable payslip for one saved payroll (shown after Save / Update on the Payroll page).
export default function Payslip({ payroll: p, onClose }) {
  if (!p) return null;
  const e = p.employee ?? {};
  const earnings = [
    ['Basic Pay', p.basic_hours, p.basic_rate, p.basic_income],
    ['Honorarium', p.honorarium_hours, p.honorarium_rate, p.honorarium_income],
    ['Other Income', p.other_hours, p.other_rate, p.other_income],
  ];
  const deductions = [
    ['Withholding Tax', p.income_tax],
    ['SSS Contribution', p.sss_contribution],
    ['PhilHealth Contribution', p.philhealth_contribution],
    ['Pag-IBIG Contribution', p.pagibig_contribution],
    ['SSS Loan', p.sss_loan],
    ['Pag-IBIG Loan', p.pagibig_loan],
    ['Faculty Savings Deposit', p.faculty_savings_deposit],
    ['Faculty Savings Loan', p.faculty_savings_loan],
    ['Salary Loan', p.salary_loan],
    ['Other Loans', p.other_loans],
  ].filter(([, v], i) => i < 4 || Number(v) > 0); // always show the four regular deductions

  return (
    <div className="modal-backdrop payslip-backdrop" onClick={onClose}>
      <article className="payslip" role="dialog" aria-modal="true" aria-label="Payslip" onClick={(ev) => ev.stopPropagation()}>
        <header className="payslip-head">
          <div>
            <h2>Suki<b>Mart</b></h2>
            <p>Payslip · Paydate {p.paydate}</p>
          </div>
          <div className="payslip-tools">
            <button type="button" onClick={() => window.print()}><Printer size={18} aria-hidden="true" /> Print</button>
            <button type="button" className="secondary" onClick={onClose} aria-label="Close payslip"><X size={18} aria-hidden="true" /></button>
          </div>
        </header>

        <dl className="payslip-who">
          <div><dt>Employee Number</dt><dd>{e.employee_number}</dd></div>
          <div><dt>Employee Name</dt><dd>{fullName(e)}</dd></div>
          <div><dt>Department</dt><dd>{e.department ?? '—'}</dd></div>
          <div><dt>Designation</dt><dd>{e.designation ?? '—'}</dd></div>
          <div><dt>Qualified Dep. Status</dt><dd>{p.qualified_dep_status ?? '—'}</dd></div>
          <div><dt>Pay Period</dt><dd>Cut-off ending {p.paydate}</dd></div>
        </dl>

        <div className="payslip-cols">
          <table>
            <caption>Earnings</caption>
            <thead><tr><th>Item</th><th className="num">Hours</th><th className="num">Rate</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {earnings.map(([label, hrs, rate, amt]) => (
                <tr key={label}><td>{label}</td><td className="num">{money(hrs)}</td><td className="num">{money(rate)}</td><td className="num">{money(amt)}</td></tr>
              ))}
            </tbody>
            <tfoot><tr><th colSpan={3}>Gross Income</th><td className="num">{money(p.gross_income)}</td></tr></tfoot>
          </table>
          <table>
            <caption>Deductions</caption>
            <thead><tr><th>Item</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {deductions.map(([label, amt]) => (
                <tr key={label}><td>{label}</td><td className="num">{money(amt)}</td></tr>
              ))}
            </tbody>
            <tfoot><tr><th>Total Deductions</th><td className="num">{money(p.total_deductions)}</td></tr></tfoot>
          </table>
        </div>

        <p className="payslip-net"><span>Net Pay</span><strong>₱{money(p.net_income)}</strong></p>
      </article>
    </div>
  );
}
