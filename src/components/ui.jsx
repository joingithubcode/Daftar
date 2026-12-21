import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { CircleAlert, CircleCheck, Inbox, X } from 'lucide-react';

export const cx = (...a) => a.filter(Boolean).join(' ');
export function Btn({ to, icon: I, primary, ghost, danger, sm, busy, children, className, ...p }) {
  const c = cx('btn', primary && 'primary', ghost && 'ghost', danger && 'danger', sm && 'sm', className), inner = <>{I && <I size={17} aria-hidden />}{busy ? 'Working…' : children}</>;
  return to ? <Link to={to} className={c} {...p}>{inner}</Link> : <button type="button" className={c} disabled={busy || p.disabled} {...p}>{inner}</button>;
}
export const Icon = ({ icon: I, label, size = 18, className, fill = 'none', ...p }) => <button type="button" className={cx('icon', className)} aria-label={label} title={label} {...p}><I size={size} fill={fill} aria-hidden /></button>;
const TONE = { Approved: 'good', Draft: 'warn', Void: 'bad', Open: 'good', Closed: '', Complete: 'good', 'In review': 'warn' };
export const Status = ({ value }) => (value ? <span className={cx('tag', TONE[value])}>{value}</span> : null);
export const Empty = ({ icon: I = Inbox, title, children, action }) => <div className="empty"><I size={34} strokeWidth={1.4} aria-hidden /><h3>{title}</h3>{children && <p>{children}</p>}{action}</div>;
export const Failed = ({ error, retry }) => <Empty icon={CircleAlert} title="This could not be loaded" action={retry && <Btn onClick={retry}>Try again</Btn>}>{error?.message}</Empty>;
export const Loading = ({ rows = 6 }) => <div className="pad stack" role="status" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <div key={i} className="skel" style={{ width: `${92 - (i % 4) * 14}%` }} />)}</div>;
export const Switch = ({ on, onChange, label, disabled }) => <button type="button" role="switch" aria-checked={!!on} aria-label={label} disabled={disabled} className="switch" onClick={() => onChange(!on)}><i /></button>;

export function Field({ label, required, error, hint, span, children }) {
  const id = useId();
  return <div className={cx('field', span === 2 && 'span2', span === 4 && 'span4')}>{label && <label htmlFor={id}>{label}{required && <span className="req"> *</span>}</label>}{typeof children === 'function' ? children(id) : children}{error ? <span className="err" role="alert">{error}</span> : hint ? <span className="hint">{hint}</span> : null}</div>;
}

/** Panel attached to an element. It is drawn on top of the page, so tables never cut it off. */
export function Popover({ anchor, open, onClose, children, width, align = 'left', className }) {
  const box = useRef(null), [pos, set] = useState(null);
  const place = useCallback(() => {
    const a = anchor.current?.getBoundingClientRect(), b = box.current; if (!a || !b) return;
    const vw = window.innerWidth, vh = window.innerHeight, w = Math.min(width === 'anchor' ? Math.max(a.width, 230) : b.scrollWidth + 2, vw - 16), h = Math.min(b.scrollHeight + 2, 420);
    const below = vh - a.bottom - 12, up = below < Math.min(h, 220) && a.top > below;
    set({ left: Math.max(8, Math.min(align === 'right' ? a.right - w : a.left, vw - w - 8)), width: width === 'anchor' ? w : undefined, maxWidth: vw - 16, maxHeight: Math.max(120, Math.min(className === 'mega-pop' ? 640 : 420, up ? a.top - 12 : below)), ...(up ? { bottom: vh - a.top + 6 } : { top: a.bottom + 6 }) });
  }, [anchor, width, align, className]);
  useLayoutEffect(() => { if (open) place(); else set(null); }, [open, place, children]);
  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => { if (!box.current?.contains(e.target) && !anchor.current?.contains(e.target) && !e.target.closest?.('.pop')) onClose(); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); anchor.current?.querySelector?.('button,input')?.focus?.(); } };
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key, true); window.addEventListener('scroll', place, true); window.addEventListener('resize', place);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key, true); window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); };
  }, [open, onClose, place, anchor]);
  return open ? createPortal(<div ref={box} className={cx('pop', className)} style={pos || { visibility: 'hidden', top: 0, left: 0 }}>{children}</div>, document.body) : null;
}
/** items: [{ label, icon, onClick, to, bad, hint, disabled } | '-'] */
export function Menu({ trigger, items, align = 'right', children, className }) {
  const [open, set] = useState(false), ref = useRef(null), close = useCallback(() => set(false), []);
  return <><span ref={ref} style={{ display: 'inline-flex' }}>{trigger({ onClick: (e) => { e.stopPropagation(); set((o) => !o); }, 'aria-expanded': open, 'aria-haspopup': 'menu' })}</span>
    <Popover anchor={ref} open={open} onClose={close} align={align} className={className}>{children ? children(close) : items.filter(Boolean).map((x, i) => (x === '-' ? <hr key={i} /> : x.to ? <Link key={i} className="item" to={x.to} onClick={close}>{x.icon && <x.icon size={16} />}{x.label}</Link> : <button key={i} type="button" className={cx('item', x.bad && 'bad')} disabled={x.disabled} onClick={(e) => { e.stopPropagation(); close(); x.onClick(); }}>{x.icon && <x.icon size={16} />}{x.label}{x.hint && <small>{x.hint}</small>}</button>))}</Popover></>;
}
export function Modal({ title, onClose, children, footer, wide }) {
  const ref = useRef(null), id = useId(), close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const back = document.activeElement; (ref.current.querySelector('.body input:not([disabled]), .body select, .body textarea') || ref.current).focus();
    const key = (e) => { if (e.key === 'Escape' && !document.querySelector('.pop')) close.current(); if (e.key === 'Tab') { const f = [...ref.current.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])')]; if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } } };
    const el = ref.current; el.addEventListener('keydown', key); return () => { el.removeEventListener('keydown', key); back?.focus?.(); };
  }, []);
  return createPortal(<div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div ref={ref} className={cx('modal', wide && 'wide')} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}><header><h2 id={id}>{title}</h2><Icon icon={X} label="Close" onClick={onClose} /></header><div className="body">{children}</div>{footer && <footer>{footer}</footer>}</div></div>, document.body);
}

const Ctx = createContext(null);
export const useUi = () => useContext(Ctx);
/** notify(text, 'good' | 'bad') and await confirm({ title, text, action, danger }) */
export function UiProvider({ children }) {
  const [toasts, set] = useState([]), [ask, setAsk] = useState(null), n = useRef(0);
  const drop = (id) => set((t) => t.filter((x) => x.id !== id));
  const notify = useCallback((text, tone = 'good') => { const id = ++n.current; set((t) => [...t.slice(-2), { id, text, tone }]); setTimeout(() => drop(id), tone === 'bad' ? 7000 : 3500); }, []);
  const confirm = useCallback((o) => new Promise((resolve) => setAsk({ ...o, resolve })), []);
  const done = (v) => { ask.resolve(v); setAsk(null); };
  const value = useRef({ notify, confirm }).current;
  return <Ctx.Provider value={value}>{children}
    {ask && <Modal title={ask.title} onClose={() => done(false)} footer={<><Btn onClick={() => done(false)}>{ask.cancel || 'Cancel'}</Btn><Btn primary={!ask.danger} danger={ask.danger} onClick={() => done(true)}>{ask.action || 'Continue'}</Btn></>}><p>{ask.text}</p></Modal>}
    <div className="toasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className={cx('toast', t.tone)}>{t.tone === 'bad' ? <CircleAlert size={20} /> : <CircleCheck size={20} />}<span>{t.text}</span><button type="button" aria-label="Dismiss" style={{ border: 0, background: 'none', padding: 2 }} onClick={() => drop(t.id)}><X size={16} /></button></div>)}</div>
  </Ctx.Provider>;
}
export const PillMark = ({ className }) => <svg className={className} viewBox="0 0 30 28" aria-hidden="true"><rect width="30" height="13" rx="6.5" fill="#6d7cb0" /><rect y="7" width="30" height="13" rx="6.5" fill="#b3c0e6" /><rect y="14" width="30" height="13" rx="6.5" fill="#f5f8ff" /></svg>;
