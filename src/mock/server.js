/**
 * Browser ke andar chalne wala farzi backend. REST jaisa hi interface:
 *   handle('GET', '/sales-invoices', { page: 1 })
 * VITE_API_MODE=rest karte hi yeh file istemal nahi hoti.
 */
import { RESOURCES } from '../config/resources.js';
import { ACCOUNT_GROUPS, ACC } from './coa.js';
import { derive, docTotal } from './ledger.js';
import { runReport } from './reports.js';
import { emptyDb, sampleDb } from './seed.js';
import { calcTotals } from '../lib/totals.js';
import { addDays, daysBetween, isoDate, monthLabel, num, parseDate, periodRange, round2, today, whole } from '../lib/format.js';

const KEY = 'daftar-db-v1';
const fail = (status, message, fields) => { throw Object.assign(new Error(message), { status, fields }); };
const copy = (x) => JSON.parse(JSON.stringify(x));

export function createServer(store) {
  let db, cache;
  const load = () => { if (!db) { try { db = JSON.parse(store.getItem(KEY)); } catch { db = null; } if (!db?.meta) db = sampleDb(); } return db; };
  const save = () => { cache = null; try { store.setItem(KEY, JSON.stringify(db)); } catch { /* storage full or blocked: memory still works */ } };
  const L = () => (cache ||= derive(load()));
  const log = (action, key, d) => { db.audit.unshift({ at: `${today()}T${new Date().toTimeString().slice(0, 8)}`, user: 'Umama', action, docType: key, docId: d.id, label: d.number || d.name || d.title || d.company || RESOURCES[key]?.one }); db.audit.length = Math.min(db.audit.length, 400); };

  const rowsOf = (key) => {
    const d = load();
    if (key === 'contacts') return ['customers', 'vendors', 'other-contacts'].flatMap((k) => d[k].map((c) => ({ ...c, kind: RESOURCES[k].one })));
    if (key === 'cash-accounts') return d.accounts.filter((a) => ['111', '112'].includes(a.groupId) || a.id === ACC.UNDEPOSITED);
    if (key === 'account-groups') return ACCOUNT_GROUPS;
    if (key === 'bank-accounts') return d.accounts.filter((a) => a.groupId === '112');
    if (key === 'instruments') return Object.keys(RESOURCES).filter((k) => RESOURCES[k].payDir).flatMap((k) => d[k].flatMap((x) => (x.payments || []).filter((p) => p.mode === 'Cheque').map((p, i) => ({ id: `${x.id}-${i}`, mode: p.mode, bankName: p.bankName, instrumentNo: p.instrumentNo, date: p.instrumentDate || x.date, contactId: x.contactId, amount: num(p.amount), status: x.status, _link: [k, x.id] }))));
    if (!d[key]) fail(404, 'This list does not exist.');
    return d[key];
  };
  const label = (key, id) => { if (!id) return ''; const x = rowsOf(key).find((r) => r.id === id); return x ? x.name || x.company || x.subject || x.number || '' : ''; };
  const contactOf = (id) => ['customers', 'vendors', 'other-contacts', 'prospects'].reduce((f, k) => f || load()[k].find((c) => c.id === id), null);

  /** Adds readable names (xxxId -> xxxName) and calculated figures. */
  const expand = (key, row) => {
    const r = RESOURCES[key]; if (!r) return { ...row };
    const o = { ...row };
    for (const f of r.fields) if (f.type === 'ref' && row[f.name]) o[f.name.replace(/Id$/, 'Name')] = label(f.resource, row[f.name]);
    if (key === 'instruments') o.contactName = contactOf(row.contactId)?.name || '';
    if (key === 'tickets') { const c = contactOf(row.contactId); o.contactPhone = c?.phone; o.contactCity = c?.city; o.age = `${Math.max(0, daysBetween(row.date, today()))} days`; }
    if (key === 'leads') o.contactPhone = contactOf(row.contactId)?.phone;
    if (r.kind === 'document') { const t = calcTotals(row); Object.assign(o, { gross: t.gross, net: t.net, total: docTotal(key, row) }); const s = L().openById[row.id]; o.balance = s ? s.balance : r.side && row.status === 'Draft' ? round2((r.payDoc || r.note ? o.total : t.balance) - (r.payDoc || r.note ? t.allocated : 0)) : 0; if (row.audit) o.products = row.audit.length; }
    if (key === 'accounts' || key === 'bank-accounts') o.balance = L().balances[row.id] || 0;
    if (['customers', 'vendors', 'other-contacts'].includes(key)) o.balance = (key === 'vendors' ? -1 : 1) * (L().contactBalances[row.id] || 0);
    if (key === 'products') { const s = L().stock[row.id]; o.stock = s?.qty || 0; o.avgCost = s?.avg || num(row.cost); o.byWh = s?.byWh || {}; }
    return o;
  };

  const list = (key, q = {}) => {
    const { page = 1, pageSize = 20, search = '', sort, dir = 'desc', from, to, showVoid, min, max, ...eq } = q;
    let rows = rowsOf(key);
    if (from) rows = rows.filter((r) => (r.date || '') >= from);
    if (to) rows = rows.filter((r) => (r.date || '') <= to);
    for (const [k, v] of Object.entries(eq)) if (v !== '' && v != null) rows = rows.filter((r) => String(r[k] ?? '') === String(v));
    if (!eq.status && !showVoid && RESOURCES[key]?.kind === 'document') rows = rows.filter((r) => r.status !== 'Void');
    rows = rows.map((r) => expand(key, r));
    if (min) rows = rows.filter((r) => num(r.total ?? r.net) >= num(min));
    if (max) rows = rows.filter((r) => num(r.total ?? r.net) <= num(max));
    const s = search.trim().toLowerCase();
    if (s) rows = rows.filter((r) => Object.entries(r).some(([k, v]) => !/Id$|^id$/.test(k) && (typeof v === 'string' || typeof v === 'number') && String(v).toLowerCase().includes(s)));
    const by = sort || (rows[0]?.date ? 'date' : 'name'), sign = !sort && by === 'name' ? 1 : dir === 'asc' ? 1 : -1;
    rows.sort((a, b) => { const x = a[by] ?? '', y = b[by] ?? ''; const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en', { numeric: true }); return sign * (c || String(a.number || '').localeCompare(String(b.number || ''))); });
    return { items: copy(rows.slice((page - 1) * pageSize, page * pageSize)), total: rows.length, sums: { net: round2(rows.reduce((t, r) => t + num(r.net ?? r.total), 0)), balance: round2(rows.reduce((t, r) => t + num(r.balance), 0)) } };
  };
  const find = (key, id) => rowsOf(key).find((r) => r.id === id) || fail(404, `This ${RESOURCES[key]?.one || 'record'} no longer exists.`);
  const nextNumber = (key) => { const p = RESOURCES[key].prefix; const n = Math.max(0, ...load()[key].map((d) => (String(d.number).startsWith(`${p}-`) ? num(String(d.number).slice(p.length + 1)) : 0))) + 1; return { number: `${p}-${String(n).padStart(6, '0')}` }; };
  const inputOnly = ({ gross, net, total, balance, stock, avgCost, byWh, age, contactPhone, contactCity, products, ...b }) => Object.fromEntries(Object.entries(b).filter(([k]) => !(/Name$/.test(k) && `${k.slice(0, -4)}Id` in b)));

  const check = (key, body, id) => {
    const r = RESOURCES[key], bad = {};
    for (const f of r.fields) if (f.required && (body[f.name] === '' || body[f.name] == null) && !(f.bank)) bad[f.name] = `${f.label} is required`;
    if (body.number && r.prefix && load()[key].some((d) => d.id !== id && d.number === body.number)) bad.number = 'This number is already used';
    if (key === 'accounts' && load().accounts.some((a) => a.id !== id && a.code === body.code)) bad.code = 'This code is already used';
    if (key === 'products' && body.sku && load().products.some((a) => a.id !== id && a.sku === body.sku)) bad.sku = 'This SKU is already used';
    if (Object.keys(bad).length) fail(422, 'Check the highlighted fields.', bad);
  };
  /** Approve se pehle ke rules. */
  const guard = (key, d) => {
    const r = RESOURCES[key], total = docTotal(key, d), t = calcTotals(d);
    if (d.status === 'Approved') return;
    if (r.blocks?.includes('lines') && !(d.lines || []).some((l) => l.productId && num(l.qty) > 0)) fail(422, 'Add at least one product with a quantity.');
    if (key === 'journal-entries') { const c = round2(d.journal.reduce((s, l) => s + num(l.credit), 0)); if (!total || c !== total) fail(422, 'Debit and credit totals must be equal.'); }
    if ((r.payDoc || r.note || ['expenses', 'funds-transfers', 'bank-deposits'].includes(key)) && total <= 0) fail(422, 'Enter an amount greater than zero.');
    if (key === 'funds-transfers' && d.fromId === d.toId) fail(422, 'Choose two different accounts.');
    if (key === 'stock-movements' && d.fromId === d.toId) fail(422, 'Choose two different warehouses.');
    if ([...(d.expenses || []), ...(d.accountLines || []), ...(d.adjustments || []), ...(d.payments || [])].some((e) => num(e.amount) && !e.accountId)) fail(422, 'Choose an account on every line with an amount.');
    if (r.side && !r.payDoc && !r.note && t.received > t.net + 0.005) fail(422, 'Payment is more than the net total.');
    if (r.settle) { const s = (x) => round2(d.allocations.filter((a) => a.side === x).reduce((v, a) => v + num(a.amount), 0)); if (!s('D') || s('D') !== s('C')) fail(422, 'Allocated amounts on both sides must be equal.'); }
    const cap = r.payDoc || r.note ? total : t.balance;
    if (!r.settle && t.allocated > cap + 0.005) fail(422, 'You allocated more than the document amount.');
    for (const a of d.allocations || []) { const o = L().openById[a.docId]; if (o && num(a.amount) > o.balance + 0.005) fail(422, `${o.number} has only ${o.balance} left to settle.`); }
    const need = (rows, wh) => { const m = {}; for (const l of rows || []) if (l.productId) m[l.productId] = (m[l.productId] || 0) + num(l.qty); for (const [pid, q] of Object.entries(m)) { const p = load().products.find((x) => x.id === pid); if (p?.type === 'Service') continue; const has = L().stock[pid]?.byWh[wh] || 0; if (q > has) fail(422, `Only ${has} of ${p?.name} in ${label('warehouses', wh)}.`); } };
    if (r.stockCheck) need(d.lines, d.warehouseId || 'wh1');
    if (key === 'purchase-returns') need(d.lines, d.warehouseId || 'wh1');
    if (key === 'stock-movements') need(d.lines, d.fromId);
    if (key === 'stock-adjustments' && load()['adjustment-types'].find((x) => x.id === d.typeId)?.direction === 'Subtract') need(d.lines, d.warehouseId);
    if (['job-orders', 'disassemblings'].includes(key)) { if (!(d.inputs || []).some((l) => l.productId && num(l.qty)) || !(d.outputs || []).some((l) => l.productId && num(l.qty))) fail(422, 'Add at least one input and one output product.'); need(d.inputs, d.warehouseId); }
  };
  const create = (key, body) => {
    load(); check(key, body); const k = key === 'bank-accounts' ? 'accounts' : key;
    const d = { ...inputOnly(copy(body)), id: k === 'accounts' ? body.code : `${{ customers: 'cu', vendors: 've', 'other-contacts': 'oc', prospects: 'pr', products: 'p' }[k] || k + '-'}${++db.meta.seq}`, createdBy: 'Umama', createdAt: new Date().toISOString() };
    const wants = d.status; if (RESOURCES[k].kind === 'document') { d.status = 'Draft'; if (wants === 'Approved') { guard(k, d); d.status = 'Approved'; } }
    if (k === 'cash-registers') d.status = 'Closed';
    db[k].push(d); log(d.status === 'Approved' ? 'Approved' : 'Created', k, d); save(); return expand(k, copy(d));
  };
  const update = (key, id, body) => {
    const d = find(key, id); if (d.status === 'Approved' && RESOURCES[key]?.kind === 'document') fail(409, 'Approved documents cannot be edited. Void it and create a new one.');
    const next = { ...d, ...inputOnly(copy(body)), id }; check(key, next, id); const wants = next.status;
    if (RESOURCES[key]?.kind === 'document') { next.status = d.status; if (wants === 'Approved') { guard(key, next); next.status = 'Approved'; } }
    Object.assign(d, next); log(next.status === 'Approved' ? 'Approved' : 'Updated', key, d); save(); return expand(key, copy(d));
  };
  const setStatus = (key, id, status) => {
    const d = find(key, id);
    if (status === 'Approved') { if (d.status === 'Void') fail(409, 'A void document cannot be approved.'); guard(key, d); }
    if (status === 'Void' && L().openById[id]?.settledBy.length) fail(409, `Void ${L().openById[id].settledBy.join(', ')} first. It is settled against this document.`);
    d.status = status; log(status === 'Void' ? 'Voided' : 'Approved', key, d); save(); return expand(key, copy(d));
  };
  const usedIn = (id) => Object.entries(load()).some(([k, rows]) => Array.isArray(rows) && k !== 'audit' && rows.some((r) => r.id !== id && JSON.stringify(r).includes(`"${id}"`)));
  const remove = (key, id) => {
    const d = find(key, id), k = key === 'bank-accounts' ? 'accounts' : key;
    if (RESOURCES[k].kind === 'document' && d.status === 'Approved') fail(409, 'Approved documents cannot be deleted. Void it instead.');
    if (k === 'accounts' && d.systemName) fail(409, 'System accounts cannot be deleted.');
    if (usedIn(id)) fail(409, `${d.name || d.number || 'This record'} is used in other records, so it cannot be deleted.`);
    db[k] = db[k].filter((r) => r.id !== id); log('Deleted', k, d); save(); return { ok: true };
  };

  /* ---------- Dashboard ---------- */
  const inRange = (d, [a, b]) => d.date >= a && d.date <= b;
  const sumDocs = (key, range) => round2(load()[key].filter((d) => d.status === 'Approved' && inRange(d, range)).reduce((s, d) => s + docTotal(key, d), 0));
  const flow = (type, range, only) => round2(L().entries.filter((e) => inRange(e, range) && L().typeOf(e.accountId) === type && (!only || only(e))).reduce((s, e) => s + (type === 'Revenue' ? e.credit - e.debit : e.debit - e.credit), 0));
  const dashboard = ({ period = 'month' }) => {
    const d = load(), now = today(), R = periodRange(period);
    const cards = ['today', 'week', 'month', 'year'].map((k) => { const p = periodRange(k); const f = (r) => ({ sales: sumDocs('sales-invoices', r), returns: sumDocs('sales-returns', r) }); const c = f(p.cur), v = f(p.prev); return { key: k, ...c, prevSales: v.sales, prevReturns: v.returns, net: round2(c.sales - c.returns), prev: round2(v.sales - v.returns) }; });
    const cu = new Set(d.customers.map((c) => c.id)), buckets = [['Not due', 0], ['1 to 30 days', 0], ['31 to 60 days', 0], ['61 to 90 days', 0], ['Over 90 days', 0]];
    const recv = L().open.filter((o) => cu.has(o.contactId) && o.side === 'D' && o.balance > 0.004);
    for (const o of recv) { const late = daysBetween(o.dueDate, now); buckets[late <= 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : late <= 90 ? 3 : 4][1] += o.balance; }
    const [a, b] = R.cur, span = daysBetween(a, b) + 1, daily = span <= 31, series = [];
    if (daily) { const step = span > 14 ? 3 : 1; for (let i = 0; i < span; i += step) { const s = addDays(a, i), e = addDays(a, Math.min(span - 1, i + step - 1)); if (s > now) break; series.push({ label: `${Number(s.slice(8))}${step > 1 && s !== e ? `-${Number(e.slice(8))}` : ''}`, range: [s, e] }); } }
    else { let m = parseDate(a); while (isoDate(m) <= b) { const e = isoDate(new Date(m.getFullYear(), m.getMonth() + 1, 0)); series.push({ label: monthLabel(isoDate(m).slice(0, 7)), range: [isoDate(m), e] }); m = new Date(m.getFullYear(), m.getMonth() + 1, 1); } }
    const spend = (r) => flow('Expenses', r);
    const chart = series.map((s) => ({ label: s.label, revenue: flow('Revenue', s.range), expense: spend(s.range) }));
    const top = (rows) => { const s = Object.values(rows).sort((x, y) => y.value - x.value), all = s.reduce((t, x) => t + x.value, 0), first = s.slice(0, 5), rest = all - first.reduce((t, x) => t + x.value, 0); return { total: round2(all), items: [...first, ...(rest > 0.004 ? [{ name: 'Everyone else', value: round2(rest) }] : [])].map((x) => ({ ...x, share: all ? x.value / all : 0 })) }; };
    const inv = d['sales-invoices'].filter((x) => x.status === 'Approved' && inRange(x, R.cur)), byC = {}, byP = {};
    for (const x of inv) { const n = calcTotals(x).net; (byC[x.contactId] ||= { name: contactOf(x.contactId)?.name, value: 0 }).value += n; for (const l of x.lines || []) { const p = d.products.find((q) => q.id === l.productId); if (p) (byP[p.id] ||= { name: p.name, value: 0 }).value += calcTotals({ lines: [l] }).net; } }
    const topP = top(byP); topP.items.forEach((x) => { if (x.name === 'Everyone else') x.name = 'Other products'; });
    const topC = top(byC); topC.items.forEach((x) => { if (x.name === 'Everyone else') x.name = 'Other customers'; });
    const orders = d['sales-orders'].filter((o) => o.status === 'Approved' && inRange(o, R.cur)), sent = new Set(d['sales-deliveries'].filter((x) => x.status === 'Approved').map((x) => x.orderId));
    const ord = (f) => { const o = orders.filter(f); return { count: o.length, amount: round2(o.reduce((s, x) => s + calcTotals(x).net, 0)) }; };
    const revenue = flow('Revenue', R.cur), expense = spend(R.cur), cogs = flow('Expenses', R.cur, (e) => L().account(e.accountId).groupId === '301');
    const exp = Object.values(L().entries.filter((e) => inRange(e, R.cur) && L().typeOf(e.accountId) === 'Expenses' && L().account(e.accountId).groupId !== '301').reduce((m, e) => { (m[e.accountId] ||= { name: L().account(e.accountId).name, value: 0 }).value += e.debit - e.credit; return m; }, {})).filter((x) => x.value > 0).sort((x, y) => y.value - x.value);
    const low = d.products.filter((p) => p.type !== 'Service' && num(p.minStock) && (L().stock[p.id]?.qty || 0) <= num(p.minStock)), late = recv.filter((o) => o.dueDate < now), drafts = Object.keys(RESOURCES).filter((k) => RESOURCES[k].kind === 'document').reduce((s, k) => s + d[k].filter((x) => x.status === 'Draft').length, 0), bills = L().open.filter((o) => String(o.contactId).startsWith('ve') && o.side === 'C' && o.balance > 0.004 && o.dueDate <= addDays(now, 7));
    const alerts = [late.length && { tone: 'bad', title: `${late.length} customer ${late.length === 1 ? 'invoice is' : 'invoices are'} overdue`, detail: `PKR ${whole(late.reduce((s, o) => s + o.balance, 0))} to collect`, to: '/reports/customer-due-invoices' }, bills.length && { tone: 'warn', title: `${bills.length} vendor ${bills.length === 1 ? 'bill is' : 'bills are'} due within 7 days`, detail: `PKR ${whole(bills.reduce((s, o) => s + o.balance, 0))} to pay`, to: '/reports/vendor-net-outstanding-balance' }, low.length && { tone: 'warn', title: `${low.length} ${low.length === 1 ? 'product is' : 'products are'} running low`, detail: low.slice(0, 3).map((p) => p.name).join(', '), to: '/reports/low-inventory-report' }, drafts && { tone: 'info', title: `${drafts} drafts waiting for approval`, detail: 'Drafts do not affect stock or accounts', to: '/sales/quotations?status=Draft' }].filter(Boolean);
    const collected = round2(L().entries.filter((e) => inRange(e, R.cur) && e.accountId === ACC.AR && e.credit && ['customer-payments', 'sales-invoices'].includes(e.docType)).reduce((s, e) => s + e.credit, 0));
    return { cards, alerts, receivable: { total: round2(recv.reduce((s, o) => s + o.balance, 0)), count: recv.length, buckets: buckets.map(([label, value]) => ({ label, value: round2(value) })) }, activity: d.audit.slice(0, 7), health: { revenue: sumDocs('sales-invoices', R.cur), prevRevenue: sumDocs('sales-invoices', R.prev), collected, orders: orders.length, delivered: ord((o) => sent.has(o.id)), undelivered: ord((o) => !sent.has(o.id)) }, chart, revenue, expense, cogs, expenses: exp, income: { invoiced: sumDocs('sales-invoices', R.cur), returns: sumDocs('sales-returns', R.cur), overdue: round2(late.reduce((s, o) => s + o.balance, 0)) }, topCustomers: topC, topProducts: topP, cash: rowsOf('cash-accounts').map((x) => ({ id: x.id, name: x.name, balance: L().balances[x.id] || 0 })) };
  };

  /** Simple question matcher. Backend mein isay real AI se jorein. */
  const assistant = ({ question = '' }) => {
    const s = question.toLowerCase(), D = dashboard({}), card = (k) => D.cards.find((c) => c.key === k);
    if (/stock|low|khatam/.test(s)) { const p = list('products', { pageSize: 500 }).items; const hit = p.find((x) => s.includes(x.name.split(',')[0].toLowerCase())); return hit ? { answer: `${hit.name}: ${hit.stock} in stock.`, to: '/setup/products' } : { answer: `${p.filter((x) => num(x.minStock) && x.stock <= num(x.minStock)).map((x) => `${x.name} (${x.stock} left)`).join(', ') || 'Nothing'} at or under minimum stock.`, to: '/reports/low-inventory-report' }; }
    if (/owe|receiv|udhaar|balance|collect/.test(s)) return { answer: `Customers owe you PKR ${whole(D.receivable.total)} across ${D.receivable.count} open documents.`, to: '/reports/customer-balances-report' };
    if (/profit|munafa/.test(s)) return { answer: `This month: revenue PKR ${whole(D.revenue)}, costs PKR ${whole(D.expense)}, net profit PKR ${whole(D.revenue - D.expense)}.`, to: '/reports/profit-and-loss' };
    if (/cash|bank/.test(s)) return { answer: D.cash.map((c) => `${c.name}: PKR ${whole(c.balance)}`).join('. ') + '.', to: '/accounts/chart-of-accounts' };
    if (/top|best/.test(s)) return { answer: `Best sellers this month: ${D.topProducts.items.slice(0, 3).map((x) => x.name).join(', ') || 'no sales yet'}.`, to: '/reports/product-sales-report' };
    if (/sale|bikri|today|aaj/.test(s)) return { answer: `Sales today are PKR ${whole(card('today').net)}, and PKR ${whole(card('month').net)} this month.`, to: '/sales/invoices' };
    return { answer: 'I can answer questions about sales, profit, stock, cash and customer balances. Try "How much profit this month?"' };
  };

  return function handle(method, path, data = {}) {
    load();
    const [key, id, action] = path.replace(/^\//, '').split('/').map(decodeURIComponent);
    if (key === 'dashboard') return dashboard(data);
    if (key === 'assistant') return assistant(data);
    if (key === 'reports') return runReport(db, L(), id, data);
    if (key === 'open-documents') return { items: L().open.filter((o) => o.contactId === data.contactId && o.balance > 0.004 && o.id !== data.exclude).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1)) };
    if (key === 'undeposited') { const used = new Set(db['bank-deposits'].filter((d) => d.status !== 'Void' && d.id !== data.exclude).flatMap((d) => (d.receipts || []).map((r) => r.docId))); return { items: L().entries.filter((e) => e.accountId === ACC.UNDEPOSITED && e.debit && !used.has(e.docId)).map((e) => ({ docId: e.docId, number: e.number, date: e.date, contactName: contactOf(rowsOf(e.docType).find((d) => d.id === e.docId)?.contactId)?.name || '', amount: e.debit })) }; }
    if (key === 'bank-lines') return { items: L().entries.filter((e) => e.accountId === data.bankId && e.date >= addDays(data.from, -10) && e.date <= addDays(data.to, 10)).map((e, i) => ({ id: `${e.docId}:${i}`, docId: e.docId, date: e.date, number: e.number, memo: e.memo, amount: round2(e.debit - e.credit) })) };
    if (key === 'settings') { if (method === 'GET') return copy(db.settings[id] || {}); db.settings[id] = copy(data); save(); return data; }
    if (key === 'company-data') { if (method === 'GET') return copy(db); if (data.mode === 'empty') db = emptyDb(); else db = sampleDb(); save(); return { ok: true }; }
    if (key === 'valuations' && method === 'POST') { const v = Object.values(L().stock); const row = { id: `val-${++db.meta.seq}`, date: today(), narration: 'Run by hand', products: v.length, value: round2(v.reduce((s, x) => s + x.value, 0)), status: 'Complete' }; db.valuations.push(row); save(); return row; }
    if (method === 'GET' && !id) return list(key, data);
    if (method === 'GET' && id === 'next-number') return nextNumber(key);
    if (method === 'GET') return expand(key, copy(find(key, id)));
    if (method === 'POST' && !id) return create(key, data);
    if (method === 'POST' && action === 'approve') return setStatus(key, id, 'Approved');
    if (method === 'POST' && action === 'void') return setStatus(key, id, 'Void');
    if (method === 'PUT') return update(key, id, data);
    if (method === 'DELETE') return remove(key, id);
    return fail(404, 'Not found.');
  };
}
