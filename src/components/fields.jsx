import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, FileText, Paperclip, Plus, RefreshCw, X } from 'lucide-react';
import { api } from '../api/index.js';
import { RESOURCES } from '../config/resources.js';
import { amount, qty } from '../lib/format.js';
import { useDebounced } from '../lib/hooks.js';
import { Btn, Field, Icon, Modal, Popover, cx, useUi } from './ui.jsx';
import { defaults, isRequiredMissing } from '../lib/forms.js';

const nameOf = (r) => r.name || r.company || r.subject || r.number || '';
const sideOf = (key, r) => (key === 'products' ? `${qty(r.stock)} in stock` : key === 'accounts' ? r.code : key === 'contacts' ? r.kind : key === 'customers' || key === 'vendors' ? (r.balance ? amount(r.balance) : r.city) : r.phone || '');

/** Search and pick a record from the API. New setup records can be added from here. */
export function RefSelect({ id, resource, value, label, onChange, disabled, invalid, placeholder, filter, autoFocus }) {
  const [open, setOpen] = useState(false), [text, setText] = useState(''), [items, setItems] = useState(null), [hi, setHi] = useState(0), [name, setName] = useState(label || ''), [adding, setAdding] = useState(false);
  const ref = useRef(null), q = useDebounced(text, 160), r = RESOURCES[resource], canAdd = r?.setup || resource === 'projects';
  const known = useRef(null);
  useEffect(() => { if (!value) { setName(''); return undefined; } if (known.current === value) return undefined; if (label) { setName(label); return undefined; } let on = true; api(resource).get(value).then((x) => on && setName(nameOf(x)), () => {}); return () => { on = false; }; }, [value, label, resource]);
  useEffect(() => { if (!open) return undefined; let on = true; api(resource).list({ search: q, pageSize: 40, sort: r?.columns?.some((c) => c.key === 'number') ? 'number' : 'name', dir: r?.columns?.some((c) => c.key === 'number') ? 'desc' : 'asc', ...filter }).then((x) => { if (on) { const s = q.trim().toLowerCase(), top = (y) => (s && nameOf(y).toLowerCase().startsWith(s) ? 0 : 1); setItems([...x.items].sort((a, b) => top(a) - top(b))); setHi(0); } }, () => on && setItems([])); return () => { on = false; }; }, [open, q, resource, JSON.stringify(filter)]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = useCallback(() => { setOpen(false); setText(''); }, []);
  const choose = (x) => { known.current = x?.id; setName(x ? nameOf(x) : ''); onChange(x ? x.id : '', x); close(); };
  const key = (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) setOpen(true); else setHi((h) => Math.min(h + 1, (items?.length || 1) - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); } else if (e.key === 'Enter' && open) { e.preventDefault(); if (items?.[hi]) choose(items[hi]); } else if (e.key === 'Tab') close(); };
  return <div className="combo" ref={ref}>
    <input id={id} className={cx('in', invalid && 'invalid')} role="combobox" aria-expanded={open} aria-invalid={!!invalid} autoComplete="off" autoFocus={autoFocus} disabled={disabled} value={open ? text : name} placeholder={open && name ? name : placeholder || `Search ${r?.one || (resource === 'contacts' ? 'contact' : 'account')}`} onClick={() => setOpen(true)} onChange={(e) => { setText(e.target.value); setOpen(true); }} onKeyDown={key} />
    {!disabled && (value ? <button type="button" aria-label="Clear" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(null)}><X size={15} /></button> : <button type="button" tabIndex={-1} aria-hidden onMouseDown={(e) => { e.preventDefault(); ref.current.querySelector('input').focus(); setOpen((o) => !o); }}><ChevronDown size={16} /></button>)}
    <Popover anchor={ref} open={open} onClose={close} width="anchor">
      {!items ? <p className="muted" style={{ padding: 10 }}>Loading…</p> : items.length ? items.map((x, i) => <button type="button" key={x.id} tabIndex={-1} className={cx('item', i === hi && 'hi')} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(x)}><span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{nameOf(x)}</span><small>{sideOf(resource, x)}</small></button>) : <p className="muted" style={{ padding: '8px 12px' }}>No match{text && ` for "${text}"`}</p>}
      {canAdd && <button type="button" tabIndex={-1} className="item" style={{ color: 'var(--primary)', fontWeight: 600 }} onMouseDown={(e) => e.preventDefault()} onClick={() => { setOpen(false); setAdding(true); }}><Plus size={16} />Add {r.one}</button>}
    </Popover>
    {adding && <QuickAdd resource={resource} start={text} onClose={() => { setAdding(false); setText(''); }} onDone={(x) => { setAdding(false); choose(x); }} />}
  </div>;
}
function QuickAdd({ resource, start, onClose, onDone }) {
  const r = RESOURCES[resource], list = r.fields.filter((f, i) => f.required || i < 3), { notify } = useUi();
  const [v, set] = useState(() => ({ ...defaults(r), name: start || '' })), [err, setErr] = useState({}), [busy, setBusy] = useState(false);
  const save = async (e) => { e?.preventDefault(); e?.stopPropagation(); const bad = isRequiredMissing(list, v); if (Object.keys(bad).length) return setErr(bad); setBusy(true); try { const x = await api(resource).create(v); notify(`${x.name} added`); onDone(x); } catch (x) { setErr(x.fields || {}); notify(x.message, 'bad'); setBusy(false); } return null; };
  return <Modal title={`Add ${r.one}`} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn primary busy={busy} onClick={save}>Add {r.one}</Btn></>}><form onSubmit={save} className="stack">{list.map((f) => <AutoField key={f.name} f={{ ...f, span: 0 }} value={v[f.name]} error={err[f.name]} onChange={(x) => set((o) => ({ ...o, [f.name]: x }))} />)}<button type="submit" hidden /></form></Modal>;
}

/** Draws the right control for a field definition from config/resources.js */
export function AutoField({ f, value, row, onChange, error, disabled, resource, isNew }) {
  const p = { disabled, 'aria-invalid': !!error, className: cx('in', error && 'invalid') }, v = value ?? '';
  if (f.type === 'check') return <div className={cx('field', f.span === 2 && 'span2')}><span className="lab">&nbsp;</span><label className="opt" style={{ minHeight: 40 }}><input type="checkbox" checked={!!value} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />{f.label}</label></div>;
  if (f.type === 'radio') return <div className="field" role="radiogroup" aria-label={f.label}><span className="lab">{f.label}</span><div className="opts">{f.options.map((o) => <label key={o} className="opt"><input type="radio" checked={(value || f.options[0]) === o} disabled={disabled} onChange={() => onChange(o)} />{o}</label>)}</div></div>;
  return <Field label={f.label} required={f.required} error={error} hint={f.hint} span={f.span}>{(id) => {
    if (f.type === 'ref') return <RefSelect id={id} resource={f.resource} value={value} label={row?.[f.name.replace(/Id$/, 'Name')]} onChange={onChange} disabled={disabled} invalid={!!error} />;
    if (f.type === 'select') return <select id={id} {...p} value={v} onChange={(e) => onChange(e.target.value)}>{!f.options.includes('Not set') && <option value="">Choose</option>}{f.options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}</select>;
    if (f.type === 'textarea') return <textarea id={id} {...p} value={v} onChange={(e) => onChange(e.target.value)} />;
    if (f.type === 'docno') return <div className="docno"><input id={id} {...p} value={v} onChange={(e) => onChange(e.target.value)} /><button type="button" disabled={disabled || !isNew} aria-label="Get next number" title="Get next number" onClick={() => api(resource).nextNumber().then((n) => onChange(n.number))}><RefreshCw size={16} /></button></div>;
    return <input id={id} {...p} type={f.type} value={v} step={f.type === 'number' ? 'any' : undefined} inputMode={f.type === 'number' ? 'decimal' : undefined} onChange={(e) => onChange(e.target.value)} />;
  }}</Field>;
}
export const NumIn = ({ value, onChange, label, ...p }) => <input className="in num" type="number" step="any" min="0" inputMode="decimal" aria-label={label} value={value ?? ''} placeholder="0" onChange={(e) => onChange(e.target.value)} onWheel={(e) => e.currentTarget.blur()} {...p} />;

export function Attachments({ value = [], onChange, disabled }) {
  const [over, setOver] = useState(false), input = useRef(null);
  const add = (list) => onChange([...value, ...[...list].map((x) => ({ name: x.name, size: x.size }))]);
  return <div className="stack-s"><span className="lab">Attachments</span>
    {!disabled && <div className={cx('drop', over && 'over')} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}><Paperclip size={18} aria-hidden />Drop files here or<Btn sm onClick={() => input.current.click()}>Browse files</Btn><input ref={input} type="file" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} /></div>}
    {value.length > 0 && <ul className="files">{value.map((x, i) => <li key={i}><FileText size={16} aria-hidden /><span className="grow">{x.name} <span className="muted small">{Math.max(1, Math.round(x.size / 1024))} KB</span></span>{!disabled && <Icon icon={X} label={`Remove ${x.name}`} size={15} onClick={() => onChange(value.filter((_, j) => j !== i))} />}</li>)}</ul>}
    {disabled && !value.length && <p className="muted">No files</p>}
  </div>;
}
