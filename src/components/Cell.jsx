import { Link } from 'react-router-dom';
import { amount, qty, showDate } from '../lib/format.js';
import { Status } from './ui.jsx';

export const isNum = (t) => t === 'money' || t === 'num';
export function Cell({ type, value, to }) {
  if (type === 'link' && to) return <Link to={to} className="strong" onClick={(e) => e.stopPropagation()}>{value || 'Open'}</Link>;
  if (value === '' || value == null) return <span className="muted">{type === 'money' ? '' : '–'}</span>;
  if (type === 'money') return amount(value);
  if (type === 'num') return qty(value);
  if (type === 'date') return showDate(value);
  if (type === 'datetime') return `${showDate(value)} ${String(value).slice(11, 16)}`;
  if (type === 'status') return <Status value={value} />;
  if (type === 'tag') return value === 'Not set' ? <span className="muted">Not set</span> : <span className="tag">{value}</span>;
  return String(value);
}
