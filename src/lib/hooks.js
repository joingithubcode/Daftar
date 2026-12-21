import { useCallback, useEffect, useRef, useState } from 'react';

/** Loads data and exposes loading, error and reload. */
export function useAsync(fn, deps) {
  const [state, set] = useState({ loading: true, data: null, error: null });
  const run = useRef(0);
  const load = useCallback(() => {
    const id = ++run.current; set((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve().then(fn).then((data) => id === run.current && set({ loading: false, data, error: null }), (error) => id === run.current && set((s) => ({ ...s, loading: false, error })));
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); return () => { run.current++; }; }, [load]);
  return { ...state, reload: load };
}
export function useDebounced(value, ms = 250) {
  const [v, set] = useState(value);
  useEffect(() => { const t = setTimeout(() => set(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
export function useStored(key, initial) {
  const [v, set] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? initial; } catch { return initial; } });
  const save = useCallback((next) => set((old) => { const n = typeof next === 'function' ? next(old) : next; try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* storage blocked */ } return n; }), [key]);
  return [v, save];
}
export function useTitle(title) { useEffect(() => { document.title = title ? `${title} | Daftar` : 'Daftar accounts'; }, [title]); }
