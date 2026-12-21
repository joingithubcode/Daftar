/**
 * Backend yahan se judta hai. .env mein:
 *   VITE_API_MODE=rest
 *   VITE_API_URL=http://localhost:4000/api
 * Baqi app mein koi change nahi chahiye. Endpoints: docs/API.md
 */
const env = import.meta.env || {};
export const API_MODE = env.VITE_API_MODE || 'mock';
const BASE = (env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN = 'daftar-token';

export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN); } catch { return null; } },
  set: (t) => { try { t ? localStorage.setItem(TOKEN, t) : localStorage.removeItem(TOKEN); } catch { /* storage blocked */ } },
};
export class ApiError extends Error {
  constructor(message, status, fields) { super(message); this.status = status; this.fields = fields || {}; }
}

let mock;
async function viaMock(method, path, data) {
  if (!mock) {
    const { createServer } = await import('../mock/server.js');
    const memory = {}; let store = { getItem: (k) => memory[k] ?? null, setItem: (k, v) => { memory[k] = v; } };
    try { localStorage.setItem('daftar-check', '1'); localStorage.removeItem('daftar-check'); store = localStorage; } catch { /* use memory */ }
    mock = createServer(store);
  }
  await new Promise((r) => setTimeout(r, 90));
  try { return mock(method, path, data); } catch (e) { throw new ApiError(e.status ? e.message : 'Something went wrong. Try again.', e.status || 500, (e.status || console.error(e), e.fields)); }
}
async function viaRest(method, path, data) {
  const query = method === 'GET' && data ? new URLSearchParams(Object.entries(data).filter(([, v]) => v !== '' && v != null)).toString() : '';
  let res;
  try {
    res = await fetch(`${BASE}${path}${query ? `?${query}` : ''}`, {
      method,
      headers: { Accept: 'application/json', ...(method !== 'GET' && { 'Content-Type': 'application/json' }), ...(tokenStore.get() && { Authorization: `Bearer ${tokenStore.get()}` }) },
      body: method === 'GET' ? undefined : JSON.stringify(data ?? {}),
    });
  } catch { throw new ApiError('Could not reach the server. Check your connection and try again.', 0); }
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401) window.dispatchEvent(new Event('daftar:signed-out'));
  if (!res.ok) throw new ApiError(body?.message || `The server returned an error (${res.status}).`, res.status, body?.fields);
  return body;
}
export const request = (method, path, data) => (API_MODE === 'rest' ? viaRest : viaMock)(method, path, data);
