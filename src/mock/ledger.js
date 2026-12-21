/**
 * Double entry engine. Approved documents se journal entries, stock aur open balances nikalta hai.
 * Backend mein yehi rules server par lagenge; tab yeh file delete ho sakti hai.
 */
import { ACC, ACCOUNT_GROUPS } from './coa.js';
import { RESOURCES } from '../config/resources.js';
import { calcTotals, lineAmount } from '../lib/totals.js';
import { num, round2 } from '../lib/format.js';

const POSTING = ['purchase-invoices', 'import-invoices', 'vendor-payments', 'vendor-refunds', 'purchase-returns', 'job-orders', 'disassemblings', 'stock-movements', 'stock-adjustments', 'stock-audits', 'sales-invoices', 'sales-returns', 'customer-payments', 'customer-refunds', 'expenses', 'journal-entries', 'credit-notes', 'debit-notes', 'funds-transfers', 'other-collections', 'other-payments', 'bank-deposits'];
const SIDES = { ...Object.fromEntries(Object.values(RESOURCES).filter((r) => r.side).map((r) => [r.key, r.side])), 'other-collections': 'C', 'other-payments': 'D' };

export function docTotal(key, d) {
  const r = RESOURCES[key], t = calcTotals(d);
  if (r.payDoc) return t.received;
  if (r.note || key === 'funds-transfers') return round2(d.amount);
  if (key === 'expenses') return round2((d.accountLines || []).reduce((s, l) => s + num(l.amount) * (1 + num(l.tax) / 100), 0));
  if (key === 'journal-entries') return round2((d.journal || []).reduce((s, l) => s + num(l.debit), 0));
  if (key === 'bank-deposits') return round2((d.receipts || []).reduce((s, l) => s + num(l.amount), 0) + (d.accountLines || []).reduce((s, l) => s + num(l.amount), 0));
  if (r.settle) return round2((d.allocations || []).filter((a) => a.side === 'D').reduce((s, a) => s + num(a.amount), 0));
  return t.net;
}

export function derive(db) {
  const entries = [], moves = [], stock = {};
  const acct = Object.fromEntries(db.accounts.map((a) => [a.id, a]));
  const S = (pid) => (stock[pid] ||= { qty: 0, value: 0, avg: num(db.products.find((p) => p.id === pid)?.cost), byWh: {} });
  const isStock = Object.fromEntries(db.products.map((p) => [p.id, p.type !== 'Service']));
  const post = (doc, type, rows, memo) => rows.forEach(([accountId, debit, credit, contactId]) => {
    debit = round2(debit); credit = round2(credit);
    if (debit < 0) { credit = round2(credit - debit); debit = 0; }
    if (credit < 0) { debit = round2(debit - credit); credit = 0; }
    if (debit || credit) entries.push({ date: doc.date, accountId, debit, credit, contactId, docType: type, docId: doc.id, number: doc.number || 'Opening', memo: memo || doc.reference || doc.comments || '' });
  });
  /** Moves stock at weighted average cost and returns the value moved. */
  const move = (doc, type, pid, whId, q, value) => {
    if (!isStock[pid] || !q) return 0;
    const s = S(pid), v = value ?? round2(s.avg * q);
    s.qty = round2(s.qty + q); s.value = round2(s.value + v);
    if (s.qty > 0 && s.value > 0) s.avg = s.value / s.qty;
    s.byWh[whId] = round2((s.byWh[whId] || 0) + q);
    moves.push({ date: doc.date, productId: pid, warehouseId: whId, qty: q, value: v, docType: type, docId: doc.id, number: doc.number || 'Opening', contactId: doc.contactId });
    return Math.abs(v);
  };

  const start = db.meta.start;
  for (const p of db.products) if (num(p.openingStock)) { const v = round2(num(p.openingStock) * num(p.cost)); const o = { id: `open-${p.id}`, date: start }; move(o, 'opening', p.id, 'wh1', num(p.openingStock), v); if (isStock[p.id]) post(o, 'opening', [[ACC.INVENTORY, v, 0], [ACC.OPENING, 0, v]], `Opening stock, ${p.name}`); }
  for (const list of ['customers', 'vendors', 'other-contacts']) for (const c of db[list]) if (num(c.openingBalance)) { const v = num(c.openingBalance), o = { id: `open-${c.id}`, date: start }; post(o, 'opening', list === 'vendors' ? [[ACC.OPENING, v, 0], [ACC.AP, 0, v, c.id]] : [[ACC.AR, v, 0, c.id], [ACC.OPENING, 0, v]], 'Opening balance'); }

  const docs = POSTING.flatMap((k, i) => db[k].filter((d) => d.status === 'Approved').map((d) => ({ k, d, i }))).sort((a, b) => (a.d.date < b.d.date ? -1 : a.d.date > b.d.date ? 1 : a.i - b.i || (a.d.number < b.d.number ? -1 : 1)));
  for (const { k, d } of docs) {
    const t = calcTotals(d), total = docTotal(k, d), w = d.warehouseId || 'wh1', c = d.contactId, share = t.gross ? t.net / t.gross : 1;
    const pay = (dir, ctrl) => (d.payments || []).forEach((p) => post(d, k, dir === 'in' ? [[p.accountId, p.amount, 0], [ctrl, 0, p.amount, c]] : [[ctrl, p.amount, 0, c], [p.accountId, 0, p.amount]], p.reference));
    const adj = (dir, ctrl) => (d.adjustments || []).forEach((p) => p.accountId && post(d, k, dir === 'in' ? [[p.accountId, p.amount, 0], [ctrl, 0, p.amount, c]] : [[ctrl, p.amount, 0, c], [p.accountId, 0, p.amount]]));
    const goods = (sign, valued) => round2((d.lines || []).reduce((s, l) => s + (l.productId ? move(d, k, l.productId, w, sign * num(l.qty), valued ? sign * valued(l) : undefined) : 0), 0));
    switch (k) {
      case 'sales-invoices': { post(d, k, [[ACC.AR, t.net, 0, c], [ACC.SALES, 0, t.net]]); const v = goods(-1); post(d, k, [[ACC.COGS, v, 0], [ACC.INVENTORY, 0, v]]); pay('in', ACC.AR); adj('in', ACC.AR); break; }
      case 'sales-returns': { post(d, k, [[ACC.RETURNS, t.net, 0], [ACC.AR, 0, t.net, c]]); const v = goods(1); post(d, k, [[ACC.INVENTORY, v, 0], [ACC.COGS, 0, v]]); pay('out', ACC.AR); break; }
      case 'purchase-invoices': case 'import-invoices': {
        const extra = t.expenses, v = goods(1, (l) => { const a = lineAmount(l) * share; return round2(a + (t.net ? (a / t.net) * extra : 0)); });
        post(d, k, [[ACC.INVENTORY, v, 0], ['303-00325', round2(t.net + extra - v), 0], [ACC.AP, 0, t.net, c]]);
        (d.expenses || []).forEach((e) => e.accountId && post(d, k, [[e.accountId, 0, e.amount]], e.description)); pay('out', ACC.AP); break; }
      case 'purchase-returns': { const v = goods(-1); post(d, k, [[ACC.AP, t.net, 0, c], [ACC.INVENTORY, 0, v], [ACC.COGS, v - t.net, 0]]); break; }
      case 'customer-payments': pay('in', ACC.AR); adj('in', ACC.AR); break;
      case 'customer-refunds': pay('out', ACC.AR); adj('out', ACC.AR); break;
      case 'vendor-payments': pay('out', ACC.AP); adj('out', ACC.AP); break;
      case 'vendor-refunds': pay('in', ACC.AP); adj('in', ACC.AP); break;
      case 'expenses': (d.accountLines || []).forEach((l) => { const tax = num(l.amount) * num(l.tax) / 100; post(d, k, [[l.accountId, l.amount, 0], [ACC.TAX_OUT, tax, 0], [d.payFromId, 0, num(l.amount) + tax]], l.description); }); break;
      case 'journal-entries': (d.journal || []).forEach((l) => post(d, k, [[l.accountId, l.debit, l.credit, l.contactId || undefined]], l.description)); break;
      case 'credit-notes': post(d, k, [[d.accountId, d.amount, 0], [String(c).startsWith('ve') ? ACC.AP : ACC.AR, 0, d.amount, c]]); break;
      case 'debit-notes': post(d, k, [[String(c).startsWith('ve') ? ACC.AP : ACC.AR, d.amount, 0, c], [d.accountId, 0, d.amount]]); break;
      case 'funds-transfers': post(d, k, [[d.toId, d.amount, 0], [d.fromId, 0, d.amount]]); break;
      case 'other-collections': (d.payments || []).forEach((p) => post(d, k, [[p.accountId, p.amount, 0], [d.accountId, 0, p.amount, c]])); break;
      case 'other-payments': (d.payments || []).forEach((p) => post(d, k, [[d.accountId, p.amount, 0, c], [p.accountId, 0, p.amount]])); break;
      case 'bank-deposits': { const u = (d.receipts || []).reduce((s, r) => s + num(r.amount), 0); post(d, k, [[d.bankId, total, 0], [ACC.UNDEPOSITED, 0, u], ...(d.accountLines || []).map((l) => [l.accountId, 0, l.amount])]); break; }
      case 'stock-movements': (d.lines || []).forEach((l) => { const v = move(d, k, l.productId, d.fromId, -num(l.qty)); move(d, k, l.productId, d.toId, num(l.qty), v); }); break;
      case 'stock-adjustments': { const ty = db['adjustment-types'].find((x) => x.id === d.typeId); const add = ty?.direction !== 'Subtract'; const v = goods(add ? 1 : -1, add ? lineAmount : null); post(d, k, add ? [[ACC.INVENTORY, v, 0], [ty?.accountId || ACC.EXCESS, 0, v]] : [[ty?.accountId || ACC.SHORTAGE, v, 0], [ACC.INVENTORY, 0, v]]); break; }
      case 'stock-audits': (d.audit || []).forEach((l) => { const diff = num(l.counted) - num(l.system); if (!diff) return; const v = move(d, k, l.productId, w, diff); post(d, k, diff > 0 ? [[ACC.INVENTORY, v, 0], [ACC.EXCESS, 0, v]] : [[ACC.SHORTAGE, v, 0], [ACC.INVENTORY, 0, v]]); }); break;
      case 'job-orders': case 'disassemblings': {
        const cost = (d.inputs || []).reduce((s, l) => s + (l.productId ? move(d, k, l.productId, w, -num(l.qty)) : 0), 0) + t.expenses;
        const outs = (d.outputs || []).filter((l) => l.productId && num(l.qty)); const given = outs.reduce((s, l) => s + num(l.costPct), 0); const qtyAll = outs.reduce((s, l) => s + num(l.qty), 0);
        const made = outs.reduce((s, l) => s + move(d, k, l.productId, w, num(l.qty), round2(cost * (given ? num(l.costPct) / given : num(l.qty) / qtyAll))), 0);
        (d.expenses || []).forEach((e) => e.accountId && post(d, k, [[e.accountId, 0, e.amount]], e.description));
        post(d, k, [[ACC.INVENTORY, made - (cost - t.expenses), 0], ['303-00346', cost - made, 0]]); break; }
      default:
    }
  }

  const balances = {}, contactBalances = {};
  for (const e of entries) { balances[e.accountId] = round2((balances[e.accountId] || 0) + e.debit - e.credit); if (e.contactId) contactBalances[e.contactId] = round2((contactBalances[e.contactId] || 0) + e.debit - e.credit); }

  /* Kis document par kitna adjust ho chuka hai */
  const settled = {}; const add = (id, v) => { settled[id] = round2((settled[id] || 0) + num(v)); };
  const refs = {}; const link = (id, x) => (refs[id] ||= []).push(x);
  for (const key of Object.keys(RESOURCES)) for (const d of db[key] || []) {
    if (d.status !== 'Approved' || !d.allocations) continue;
    for (const a of d.allocations) { add(a.docId, a.amount); link(a.docId, d.number); if (!RESOURCES[key].settle) add(d.id, a.amount); }
  }
  const open = [];
  for (const [key, side] of Object.entries(SIDES)) for (const d of db[key]) {
    if (d.status !== 'Approved') continue;
    const t = calcTotals(d), total = docTotal(key, d), inline = RESOURCES[key].payDoc || RESOURCES[key].note ? 0 : t.received;
    open.push({ id: d.id, docType: key, number: d.number, date: d.date, dueDate: d.dueDate || d.date, reference: d.reference || '', contactId: d.contactId, side, total, adjusted: round2(inline + (settled[d.id] || 0)), balance: round2(total - inline - (settled[d.id] || 0)), settledBy: refs[d.id] || [] });
  }
  for (const list of ['customers', 'vendors', 'other-contacts']) for (const c of db[list]) if (num(c.openingBalance) > 0) { const id = `open-${c.id}`, total = num(c.openingBalance); open.push({ id, docType: 'opening', number: 'Opening balance', date: start, dueDate: start, reference: '', contactId: c.id, side: list === 'vendors' ? 'C' : 'D', total, adjusted: settled[id] || 0, balance: round2(total - (settled[id] || 0)), settledBy: refs[id] || [] }); }

  const types = Object.fromEntries(ACCOUNT_GROUPS.map((g) => [g.id, g.type]));
  return { entries, moves, stock, balances, contactBalances, open, openById: Object.fromEntries(open.map((o) => [o.id, o])), typeOf: (id) => types[acct[id]?.groupId], account: (id) => acct[id] };
}
