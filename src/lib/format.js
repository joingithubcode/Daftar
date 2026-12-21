import { APP } from '../config/app.js';

export const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
export const round2 = (v) => Math.round((num(v) + Number.EPSILON) * 100) / 100;

const f2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const fc = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const fq = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });

export const amount = (v) => f2.format(round2(v) || 0);
export const whole = (v) => f0.format(num(v) || 0);
export const compact = (v) => fc.format(num(v) || 0);
export const qty = (v) => fq.format(num(v) || 0);
export const money = (v) => `${APP.currency} ${amount(v)}`;

const pad = (n) => String(n).padStart(2, '0');
export const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => isoDate();
export const parseDate = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return isoDate(d); };
export const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 864e5);
export const showDate = (s) => { if (!s) return ''; const d = parseDate(s); return Number.isNaN(+d) ? '' : `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
export const monthLabel = (ym) => parseDate(`${ym}-01`).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
export const longDate = (d = new Date()) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** Period name -> [from, to], plus the matching previous period. */
export function periodRange(name, base = today()) {
  const d = parseDate(base), y = d.getFullYear(), m = d.getMonth();
  const mk = (a, b) => [isoDate(a), isoDate(b)];
  switch (name) {
    case 'today': return { cur: [base, base], prev: [addDays(base, -1), addDays(base, -1)] };
    case 'week': { const s = addDays(base, -((d.getDay() + 6) % 7)); return { cur: [s, addDays(s, 6)], prev: [addDays(s, -7), addDays(s, -1)] }; }
    case 'last-month': return { cur: mk(new Date(y, m - 1, 1), new Date(y, m, 0)), prev: mk(new Date(y, m - 2, 1), new Date(y, m - 1, 0)) };
    case 'quarter': { const q = Math.floor(m / 3) * 3; return { cur: mk(new Date(y, q, 1), new Date(y, q + 3, 0)), prev: mk(new Date(y, q - 3, 1), new Date(y, q, 0)) }; }
    case 'year': return { cur: mk(new Date(y, 0, 1), new Date(y, 11, 31)), prev: mk(new Date(y - 1, 0, 1), new Date(y - 1, 11, 31)) };
    default: return { cur: mk(new Date(y, m, 1), new Date(y, m + 1, 0)), prev: mk(new Date(y, m - 1, 1), new Date(y, m, 0)) };
  }
}
export const PERIODS = [['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['last-month', 'Last month'], ['quarter', 'This quarter'], ['year', 'This year']];
