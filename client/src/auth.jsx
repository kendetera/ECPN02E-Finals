import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = still checking, null = logged out
  const [notice, setNotice] = useState('');    // shown on the Login page (e.g. "session ended")

  useEffect(() => {
    api('/auth/me').then(setUser).catch(() => setUser(null));
  }, []);

  // Any API call that finds the session gone sends the user back to Login with a reason.
  useEffect(() => {
    const ended = () => {
      setUser((u) => {
        if (u) setNotice('Your session ended. Log in again to continue.');
        return null;
      });
    };
    window.addEventListener('session-ended', ended);
    return () => window.removeEventListener('session-ended', ended);
  }, []);

  const login = async (username, password) => {
    setUser(await api('/auth/login', { method: 'POST', body: { username, password } }));
    setNotice('');
  };
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    setNotice('');
    setUser(null);
  };
  const can = (page) => !!user?.pages?.includes(page);

  return <AuthContext.Provider value={{ user, login, logout, can, notice }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
