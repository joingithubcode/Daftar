const EMBEDDED = import.meta.env.MODE === 'preview';

/** Saves a file. In the embedded preview downloads are blocked, so the text is copied instead. */
export async function saveFile(name, content, type = 'text/csv') {
  if (EMBEDDED) { await navigator.clipboard.writeText(content); return `${name} copied to the clipboard`; }
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  return `${name} downloaded`;
}
export function printPage(notify) { if (EMBEDDED) notify('Printing works when you run the app on your computer', 'bad'); else window.print(); }

const cell = (v) => { let s = String(v ?? ''); if (typeof v !== 'number' && /^[=+\-@]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const toCsv = (columns, rows) => `\ufeff${[columns.map((c) => cell(c.label)), ...rows.map((r) => columns.map((c) => cell(r[c.key])))].map((r) => r.join(',')).join('\r\n')}`;
export function parseCsv(text) {
  const rows = []; let row = [], v = '', q = false; const t = text.replace(/^\ufeff/, '');
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += c; } else if (c === '"') q = true; else if (c === ',') { row.push(v); v = ''; } else if (c === '\n') { row.push(v.replace(/\r$/, '')); rows.push(row); row = []; v = ''; } else v += c; }
  if (v || row.length) { row.push(v.replace(/\r$/, '')); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}
