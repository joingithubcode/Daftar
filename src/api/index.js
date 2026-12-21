import { API_MODE, request, tokenStore } from './client.js';

/** CRUD for any resource key, for example api('sales-invoices').list({ page: 1 }) */
export const api = (key) => ({
  list: (query) => request('GET', `/${key}`, query),
  get: (id) => request('GET', `/${key}/${encodeURIComponent(id)}`),
  nextNumber: () => request('GET', `/${key}/next-number`),
  create: (body) => request('POST', `/${key}`, body),
  update: (id, body) => request('PUT', `/${key}/${encodeURIComponent(id)}`, body),
  approve: (id) => request('POST', `/${key}/${encodeURIComponent(id)}/approve`),
  void: (id) => request('POST', `/${key}/${encodeURIComponent(id)}/void`),
  remove: (id) => request('DELETE', `/${key}/${encodeURIComponent(id)}`),
});
export const getDashboard = (query) => request('GET', '/dashboard', query);
export const getReport = (key, query) => request('GET', `/reports/${key}`, query);
export const getOpenDocuments = (query) => request('GET', '/open-documents', query);
export const getUndeposited = (query) => request('GET', '/undeposited', query);
export const getBankLines = (query) => request('GET', '/bank-lines', query);
export const askAssistant = (question) => request('POST', '/assistant', { question });
export const settings = { get: (key) => request('GET', `/settings/${key}`), save: (key, body) => request('PUT', `/settings/${key}`, body) };
export const companyData = { backup: () => request('GET', '/company-data'), reset: (mode) => request('POST', '/company-data', { mode }) };

export const auth = {
  async signIn(email, password) {
    if (API_MODE !== 'rest') { tokenStore.set('mock'); return { name: 'Noor', email }; }
    const r = await request('POST', '/auth/login', { email, password }); tokenStore.set(r.token); return r.user;
  },
  me: async () => (API_MODE !== 'rest' ? { name: 'Noor', email: 'owner@example.com', role: 'Owner', ...(await settings.get('profile')) } : request('GET', '/auth/me')),  signOut: () => tokenStore.set(null),
};
