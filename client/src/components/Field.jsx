import { MAX_LENGTH, MAX_NUMBER } from '../options.js';

// Labeled input bound to a key of a form state object.
// `className` sizes the field in its grid (e.g. "w2" spans two columns).
// `readOnly` renders a filled-in, non-editable value (computed or looked-up fields).
export default function Field({ label, name, form, setForm, type = 'text', options, required, className = '', readOnly, ...rest }) {
  const value = form[name] ?? '';
  const onChange = (e) => setForm((f) => ({ ...f, [name]: e.target.value }));
  return (
    <label className={`field ${className}`.trim()}>
      <span>{label}{required && ' *'}</span>
      {options && !readOnly ? (
        <select value={value} onChange={onChange} required={required} {...rest}>
          <option value="">-- select one --</option>
          {options.map((o) => {
            const [val, text] = Array.isArray(o) ? o : [o, o];
            return <option key={val} value={val}>{text}</option>;
          })}
        </select>
      ) : (
        <input type={type} value={value} onChange={onChange} required={required} readOnly={readOnly} tabIndex={readOnly ? -1 : undefined}
          maxLength={type === 'number' || type === 'date' ? undefined : MAX_LENGTH[name] ?? 150}
          max={type === 'number' ? MAX_NUMBER[name] : undefined}
          {...rest} />
      )}
    </label>
  );
}
