import { addDays, today } from './format.js';

export function defaults(r) {
  const o = {};
  for (const f of r.fields) {
    if (typeof f.default === 'string' && f.default.startsWith('today')) o[f.name] = addDays(today(), Number(f.default.split('+')[1] || 0));
    else if (f.default !== undefined) o[f.name] = f.default;
    else if (f.type === 'radio') o[f.name] = f.options[0];
    else if (f.type === 'select' && f.options.includes('Not set')) o[f.name] = 'Not set';
    else o[f.name] = f.type === 'check' ? false : '';
  }
  return o;
}
export const isRequiredMissing = (fields, v) => Object.fromEntries(fields.filter((f) => f.required && (v[f.name] === '' || v[f.name] == null)).map((f) => [f.name, `${f.label} is required`]));
