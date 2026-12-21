import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/mock/server.js';
import { REPORTS } from '../src/config/reports.js';
import { RESOURCES } from '../src/config/resources.js';
import { today, round2 } from '../src/lib/format.js';

const make = () => { const m = {}; return createServer({ getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }); };
const trial = (h) => { const r = h('GET', '/reports/trial-balance', { to: today() }).rows.at(-1); assert.equal(round2(r.debit - r.credit), 0); return r; };
const acc = (h, id) => h('GET', `/accounts/${id}`).balance;

test('sample books balance, and inventory account equals stock value', () => {
  const h = make(); trial(h);
  const v = h('GET', '/reports/stock-valuation-report').rows.at(-1).value;
  assert.ok(Math.abs(v - acc(h, '113-00010')) < 1, `${v} vs ${acc(h, '113-00010')}`);
  const bs = h('GET', '/reports/balance-sheet', { to: today() }).rows, d = today();
  assert.ok(Math.abs(bs.find((r) => r.name === 'Total assets')[d] - bs.at(-1)[d]) < 0.05);
  for (const p of h('GET', '/products', { pageSize: 100 }).items) assert.ok(p.stock >= 0, `${p.name} ${p.stock}`);
});
test('customer balances match receivables', () => {
  const h = make(); const s = h('GET', '/customers', { pageSize: 100 }).sums.balance; assert.ok(Math.abs(s - acc(h, '110-00055')) < 0.05);
});
test('every report runs and every list loads', () => {
  const h = make(); for (const k of Object.keys(REPORTS)) { const r = h('GET', `/reports/${k}`, { from: '2026-01-01', to: today(), pick: 'cu3' }); assert.ok(Array.isArray(r.rows), k); }
  for (const k of Object.keys(RESOURCES)) assert.ok(h('GET', `/${k}`).items, k);
});
test('invoice, payment, settlement and void flow', () => {
  const h = make(); const cu = h('POST', '/customers', { name: 'Test buyer' });
  const st = h('GET', '/products/p3').stock;
  const inv = h('POST', '/sales-invoices', { ...h('GET', '/sales-invoices/next-number'), contactId: cu.id, date: today(), dueDate: today(), status: 'Approved', lines: [{ productId: 'p3', qty: 2, price: 1000, disc: 10, discType: 'percent' }], discount: 100, discountType: 'flat' });
  assert.equal(inv.net, 1700); assert.equal(inv.balance, 1700); assert.equal(h('GET', '/products/p3').stock, st - 2);
  const pay = h('POST', '/customer-payments', { ...h('GET', '/customer-payments/next-number'), contactId: cu.id, date: today(), status: 'Approved', payments: [{ mode: 'Cash', accountId: '111-00010', amount: 700 }], allocations: [{ docId: inv.id, amount: 700 }] });
  assert.equal(pay.balance, 0); assert.equal(h('GET', `/sales-invoices/${inv.id}`).balance, 1000); assert.equal(h('GET', `/customers/${cu.id}`).balance, 1000);
  assert.throws(() => h('POST', `/sales-invoices/${inv.id}/void`), /first/);
  h('POST', `/customer-payments/${pay.id}/void`); h('POST', `/sales-invoices/${inv.id}/void`); assert.equal(h('GET', `/customers/${cu.id}`).balance, 0); assert.equal(h('GET', '/products/p3').stock, st); trial(h);
});
test('other documents keep the books balanced', () => {
  const h = make(); const add = (k, b) => { const d = h('POST', `/${k}`, { ...h('GET', `/${k}/next-number`), date: today(), dueDate: today(), status: 'Approved', ...b }); trial(h); return d; };
  const L = [{ productId: 'p1', qty: 3, price: 2000 }], cash = (amount) => [{ mode: 'Cash', accountId: '111-00010', amount }];
  add('import-invoices', { contactId: 've1', lines: L, expenses: [{ accountId: '303-00324', amount: 600 }] });
  add('purchase-returns', { contactId: 've1', lines: [{ ...L[0], qty: 1 }] }); add('vendor-refunds', { contactId: 've1', payments: cash(500) }); add('customer-refunds', { contactId: 'cu2', payments: cash(300) });
  add('sales-returns', { contactId: 'cu2', lines: [{ ...L[0], qty: 1 }], payments: cash(100) }); add('credit-notes', { contactId: 'cu2', accountId: '303-00326', amount: 50 }); add('debit-notes', { contactId: 've2', accountId: '303-00327', amount: 70 });
  add('expenses', { payFromId: '111-00010', accountLines: [{ accountId: '303-00333', amount: 100, tax: 18 }] }); add('other-collections', { contactId: 'oc1', accountId: '501-00028', payments: cash(40) }); add('other-payments', { contactId: 'oc1', accountId: '303-00335', payments: cash(40) });
  add('stock-adjustments', { typeId: 'at3', warehouseId: 'wh1', lines: [{ productId: 'p2', qty: 2, price: 1500 }] }); add('stock-audits', { warehouseId: 'wh1', audit: [{ productId: 'p2', system: 50, counted: 47 }] });
  add('job-orders', { productId: 'p18', quantity: 1, warehouseId: 'wh1', inputs: [{ productId: 'p3', qty: 1 }], expenses: [{ accountId: '303-00342', amount: 200 }], outputs: [{ productId: 'p18', qty: 1, costPct: 100 }] });
  add('disassemblings', { productId: 'p18', quantity: 1, warehouseId: 'wh1', inputs: [{ productId: 'p18', qty: 1 }], outputs: [{ productId: 'p3', qty: 1 }, { productId: 'p4', qty: 1 }] });
  add('customer-payments', { contactId: 'cu2', payments: [{ mode: 'Cheque', accountId: '110-00056', amount: 900 }] }); const u = h('GET', '/undeposited').items; assert.equal(u.length, 1); add('bank-deposits', { bankId: '112-00001', receipts: u.map((x) => ({ docId: x.docId, amount: x.amount })) }); assert.equal(acc(h, '110-00056'), 0);
  assert.throws(() => add('sales-invoices', { contactId: 'cu2', lines: [{ productId: 'p1', qty: 99999, price: 1 }] }), /Only/);
  assert.throws(() => add('journal-entries', { journal: [{ accountId: '111-00010', debit: 5 }] }), /equal/);
  const v = h('GET', '/reports/stock-valuation-report').rows.at(-1).value; assert.ok(Math.abs(v - acc(h, '113-00010')) < 1);
});
test('settlement clears an invoice against a credit', () => {
  const h = make(); const base = { date: today(), dueDate: today(), status: 'Approved', contactId: 'cu4' }; const n = (k) => h('GET', `/${k}/next-number`);
  const inv = h('POST', '/sales-invoices', { ...base, ...n('sales-invoices'), lines: [{ productId: 'p3', qty: 1, price: 500 }] }); const cn = h('POST', '/credit-notes', { ...base, ...n('credit-notes'), accountId: '303-00326', amount: 200 });
  h('POST', '/customer-settlements', { ...base, ...n('customer-settlements'), allocations: [{ side: 'D', docId: inv.id, amount: 200 }, { side: 'C', docId: cn.id, amount: 200 }] });
  assert.equal(h('GET', `/sales-invoices/${inv.id}`).balance, 300); assert.equal(h('GET', `/credit-notes/${cn.id}`).balance, 0);
});
test('empty company works', () => { const h = make(); h('POST', '/company-data', { mode: 'empty' }); assert.equal(h('GET', '/dashboard').cards[0].net, 0); for (const k of Object.keys(REPORTS)) h('GET', `/reports/${k}`, { from: '2026-01-01', to: today() }); });
