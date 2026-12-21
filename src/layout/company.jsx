import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { auth, settings } from '../api/index.js';
import { API_MODE, tokenStore } from '../api/client.js';

const Ctx = createContext(null); export const useCompany = () => useContext(Ctx);
const START = { name: 'Abdullah Traders', phone: '', address: 'Lahore', ntn: '', email: '' };
export function CompanyProvider({ children }) {
  const [company, setC] = useState(START), [user, setUser] = useState(null), [signedIn, setIn] = useState(() => (API_MODE === 'rest' ? !!tokenStore.get() : tokenStore.get() !== 'out'));
  useEffect(() => { if (!signedIn) return; settings.get('company').then((c) => setC({ ...START, ...c }), () => {}); auth.me().then(setUser, () => {}); }, [signedIn]);
  useEffect(() => { const f = () => { tokenStore.set(null); setIn(false); }; window.addEventListener('daftar:signed-out', f); return () => window.removeEventListener('daftar:signed-out', f); }, []);
  const saveCompany = useCallback(async (c) => { await settings.save('company', c); setC(c); }, []);
  const signIn = async (e, p) => { setUser(await auth.signIn(e, p)); setIn(true); }, signOut = () => { if (API_MODE === 'rest') auth.signOut(); else tokenStore.set('out'); setIn(false); };
  return <Ctx.Provider value={{ company, saveCompany, user, setUser, signedIn, signIn, signOut }}>{children}</Ctx.Provider>;
}
