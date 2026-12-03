import { useState } from 'react';
import { LogIn } from 'lucide-react';
import { useAuth } from '../auth.jsx';
import Modal from '../components/Modal.jsx';
import logoStacked from '../assets/logo/sukimart-stacked-reversed.svg';
import logoRow from '../assets/logo/sukimart-horizontal-reversed.svg';

export default function Login() {
  const { login, notice } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      {/* the store's floor: the one full-pattern element on this screen, with the sign plaque laid into it */}
      <section className="login-floor">
        <div className="login-plaque">
          <h1>
            <picture>
              <source media="(max-width: 900px)" srcSet={logoRow} />
              <img className="plaque-logo" src={logoStacked} alt="SukiMart" width="643" height="402" />
            </picture>
          </h1>
        </div>
      </section>

      <main className="login-side">
        <form className="login-form" onSubmit={submit}>
          <div className="login-head">
            <h2>Log in</h2>
            <p>Use the account your admin set up for you.</p>
          </div>
          <label className="field">
            <span>Username</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required maxLength={40} />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </label>
          {notice && !error && <p className="note" role="status">{notice}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn primary block" disabled={busy}>
            <LogIn size={18} aria-hidden="true" />
            {busy ? 'Logging in…' : 'Log in'}
          </button>
          <button type="button" className="link login-forgot" onClick={() => setForgot(true)}>
            Forgot Password?
          </button>
        </form>
      </main>
      <Modal
        tone="info"
        message={forgot ? 'Ask your admin to reset your password on the User Account page.' : ''}
        onClose={() => setForgot(false)}
      />
    </div>
  );
}
