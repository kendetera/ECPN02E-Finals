import { CircleCheck, Info, TriangleAlert } from 'lucide-react';

// Pop-up box.
// - default: a "done" message with OK
// - tone="info": a neutral notice with OK
// - onConfirm: a Yes/No confirmation
// - extra: more buttons shown before OK (e.g. "View payslip")
export default function Modal({ message, onClose, onConfirm, confirmLabel = 'Yes, delete', tone = 'ok', extra }) {
  if (!message) return null;
  const icon = onConfirm
    ? <span className="modal-icon"><TriangleAlert size={28} aria-hidden="true" /></span>
    : tone === 'info'
      ? <span className="modal-icon info"><Info size={28} aria-hidden="true" /></span>
      : <span className="modal-icon ok"><CircleCheck size={30} aria-hidden="true" /></span>;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role={onConfirm ? 'alertdialog' : 'dialog'} aria-modal="true" aria-label={message} onClick={(e) => e.stopPropagation()}>
        {icon}
        <p>{message}</p>
        <div className="actions">
          {onConfirm ? (
            <>
              <button className="secondary" onClick={onClose} autoFocus>Cancel</button>
              <button className="danger" onClick={onConfirm}>{confirmLabel}</button>
            </>
          ) : (
            <>
              {extra}
              <button autoFocus onClick={onClose}>OK</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
