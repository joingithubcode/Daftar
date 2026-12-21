import { num, round2 } from './format.js';

const off = (base, value, type) => (type === 'flat' ? num(value) : (base * num(value)) / 100);
const sum = (rows, pick) => round2((rows || []).reduce((s, r) => s + num(pick(r)), 0));

export const lineGross = (l) => round2(num(l.qty) * num(l.price));
export const lineAmount = (l) => { const g = lineGross(l); return round2(g - off(g, l.disc, l.discType)); };

/** One place for all document maths. The backend should repeat and verify this. */
export function calcTotals(doc) {
  const gross = sum(doc.lines, lineAmount);
  const discountAmount = round2(off(gross, doc.discount, doc.discountType));
  const net = round2(gross - discountAmount);
  const paid = sum(doc.payments, (p) => p.amount);
  const adjusted = sum(doc.adjustments, (p) => p.amount);
  const allocated = sum(doc.allocations, (a) => a.amount);
  const expenses = sum(doc.expenses, (e) => e.amount);
  return { gross, discountAmount, net, paid, adjusted, allocated, expenses, received: round2(paid + adjusted), balance: round2(net - paid - adjusted) };
}
/** Oldest document first. */
export function autoAllocate(total, open) {
  let left = round2(total);
  return open.flatMap((d) => {
    const amount = round2(Math.min(left, num(d.balance)));
    if (amount <= 0) return [];
    left = round2(left - amount);
    return [{ docId: d.id, amount }];
  });
}
