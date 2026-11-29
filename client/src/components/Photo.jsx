import { useRef, useState } from 'react';
import { ImageUp, UserRound } from 'lucide-react';
import { api } from '../api.js';

// Photo box. Read-only wherever an employee is looked up (Payroll, User Account).
export function PhotoSlot({ url, label = 'Employee photo' }) {
  return (
    <div className="photo-slot" role="img" aria-label={url ? label : 'No photo'}>
      {url ? <img src={url} alt="" /> : <UserRound size={64} strokeWidth={1.25} aria-hidden="true" />}
    </div>
  );
}

// Shrinks an image file to a JPEG at most `max` px on its longest side.
function shrink(file, max = 600) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('That file is not an image'));
    img.src = URL.createObjectURL(file);
  });
}

// Employee Registration: "Choose File" that uploads right away and reports the stored path.
export function PhotoPicker({ url, onUploaded }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const choose = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const data = await shrink(file);
      const res = await api('/employees/photo', { method: 'POST', body: { data } });
      onUploaded(res.picture_path);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="photo-picker">
      <PhotoSlot url={url} />
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} hidden />
      <button type="button" className="secondary" onClick={() => input.current.click()} disabled={busy}>
        <ImageUp size={18} aria-hidden="true" /> {busy ? 'Uploading…' : 'Choose File'}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
