import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Building2, ChevronDown, ChevronRight, CircleQuestionMark, LogOut, Menu as MenuIcon, Moon, Plus, Search, Send, Settings, ShieldCheck, Sparkles, Sun, UserRound, X } from 'lucide-react';
import { APP } from '../config/app.js';
import { CREATE, NAV, SETUP } from '../config/navigation.js';
import { askAssistant } from '../api/index.js';
import { useStored } from '../lib/hooks.js';
import { Btn, Icon, Loading, Menu, Modal, PillMark, cx } from '../components/ui.jsx';
import { useCompany } from './company.jsx';

export function ThemeToggle() {
  const [dark, set] = useState(document.documentElement.dataset.theme === 'dark');
  useEffect(() => { const root = document.documentElement, o = new MutationObserver(() => set(root.dataset.theme === 'dark')); o.observe(root, { attributes: true, attributeFilter: ['data-theme'] }); return () => o.disconnect(); }, []);
  const flip = () => { const t = dark ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('daftar-theme', t); } catch { /* storage blocked */ } set(!dark); };
  return <button type="button" role="switch" aria-checked={dark} aria-label="Dark theme" title={dark ? 'Switch to light theme' : 'Switch to dark theme'} className="theme" onClick={flip}><span>{dark ? <Moon size={15} /> : <Sun size={15} />}</span></button>;
}
export default function Shell() {
  const loc = useLocation(), [slim, setSlim] = useStored('daftar-slim', false), [drawer, setDrawer] = useState(false), [find, setFind] = useState(false), { company, signedIn, signOut } = useCompany();
  const inside = NAV.find((g) => g.items?.some((i) => loc.pathname.startsWith(i.to)))?.label, [open, setOpen] = useState(inside);
  useEffect(() => { setDrawer(false); if (inside) setOpen(inside); window.scrollTo(0, 0); }, [loc.pathname, inside]);
  useEffect(() => { const f = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setFind(true); } }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);
  if (!signedIn) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  const wide = () => window.innerWidth > 860, group = (g) => { if (slim && wide()) { setSlim(false); setOpen(g.label); } else setOpen((o) => (o === g.label ? null : g.label)); };
  return <div className={cx('shell', slim && 'slim', drawer && 'menu-open')}>
    <aside className="side"><Link to="/" className="brand"><PillMark className="mark" /><span>{APP.name}</span></Link>
      <nav aria-label="Main">{NAV.map((g) => (g.to ? <NavLink key={g.label} to={g.to} end={g.to === '/'} title={g.label} className={({ isActive }) => cx(isActive && 'on')}><g.icon size={18} aria-hidden /><span className="lbl">{g.label}</span></NavLink> : <div key={g.label}><button type="button" title={g.label} aria-expanded={open === g.label} className={cx(inside === g.label && 'inside')} onClick={() => group(g)}><g.icon size={18} aria-hidden /><span className="lbl">{g.label}</span><ChevronRight size={15} className="chev" aria-hidden /></button>{open === g.label && <div className="sub">{g.items.map((i) => <NavLink key={i.to} to={i.to} className={({ isActive }) => cx((isActive || (i.to.startsWith('/crm/desk') && loc.pathname.startsWith('/crm/desk'))) && 'on')}>{i.label}</NavLink>)}</div>}</div>))}</nav></aside>
    <button type="button" className="veil" aria-label="Close menu" onClick={() => setDrawer(false)} />
    <div style={{ minWidth: 0 }}><header className="top"><Icon icon={MenuIcon} label="Toggle menu" onClick={() => (wide() ? setSlim((s) => !s) : setDrawer(true))} /><button type="button" className="find" aria-label="Find a page" onClick={() => setFind(true)}><Search size={17} aria-hidden /><span>Find a page or action</span><kbd>Ctrl K</kbd></button>
      <Menu trigger={(p) => <Btn primary icon={Plus} {...p}><span className="cap">Create</span></Btn>} items={CREATE} />
      <Menu className="mega-pop" trigger={(p) => <Btn ghost icon={Settings} {...p}><span className="cap">Setup</span></Btn>}>{(close) => <div className="mega">{SETUP.map((g) => <div key={g.label}><h3>{g.label}</h3>{g.items.map((i) => <Link key={i.to} className="item" to={i.to} onClick={close}>{i.label}</Link>)}</div>)}</div>}</Menu>
      <Link to="/support" className="icon hide-m" aria-label="Help" title="Help"><CircleQuestionMark size={19} /></Link><Assistant /><ThemeToggle />
      <Menu trigger={(p) => <Btn ghost icon={Building2} aria-label="Company menu" {...p}><span className="hide-m">{company.name}</span><ChevronDown size={15} className="hide-m" /></Btn>} items={[{ label: 'Company settings', icon: Building2, to: '/settings/company' }, { label: 'My profile', icon: UserRound, to: '/settings/profile' }, { label: 'Security and password', icon: ShieldCheck, to: '/settings/security' }, { label: 'Subscription', to: '/settings/subscription' }, { label: "What's new", to: '/whats-new' }, { label: 'Help and support', to: '/support' }, '-', { label: 'Sign out', icon: LogOut, onClick: signOut }]} /></header>
      <main className="main" id="main"><Suspense fallback={<div className="card"><Loading /></div>}><Outlet /></Suspense></main></div>
    {find && <Finder onClose={() => setFind(false)} />}
  </div>;
}
function Finder({ onClose }) {
  const nav = useNavigate(), [q, set] = useState(''), [hi, setHi] = useState(0);
  const all = useMemo(() => [...CREATE.map((c) => ({ ...c, label: `New ${c.label.toLowerCase()}`, group: 'Create' })), ...NAV.flatMap((g) => (g.to ? [{ label: g.label, to: g.to, group: '' }] : g.items.map((i) => ({ ...i, group: g.label })))), ...SETUP.flatMap((g) => g.items.map((i) => ({ ...i, group: `Setup, ${g.label.toLowerCase()}` })))], []);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), hits = all.filter((x) => words.every((w) => `${x.group} ${x.label}`.toLowerCase().includes(w))).slice(0, 9), go = (x) => { onClose(); nav(x.to); };
  return <Modal title="Find a page or action" onClose={onClose}><input className="in" aria-label="Find" placeholder="Type a name, for example sales invoice" value={q} onChange={(e) => { set(e.target.value); setHi(0); }} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, hits.length - 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); } if (e.key === 'Enter' && hits[hi]) go(hits[hi]); }} /><div className="pop" style={{ position: 'static', border: 0, boxShadow: 'none', padding: '10px 0 0' }}>{hits.map((x, i) => <button key={x.to + x.label} type="button" className={cx('item', i === hi && 'hi')} onClick={() => go(x)}>{x.label}<small>{x.group}</small></button>)}{!hits.length && <p className="muted">No page matches "{q}".</p>}</div></Modal>;
}
const ASK = ['Sales today', 'Who owes me money?', 'Profit this month', 'What is low in stock?'];
function Assistant() {
  const [open, set] = useState(false), [log, setLog] = useState([]), [q, setQ] = useState(''), end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [log]);
  const ask = useCallback(async (t) => { if (!t.trim()) return; setQ(''); setLog((l) => [...l, { me: true, text: t }]); try { const a = await askAssistant(t); setLog((l) => [...l, { text: a.answer, to: a.to }]); } catch (e) { setLog((l) => [...l, { text: e.message }]); } }, []);
  return <>{open && <section className="card chat" aria-label="Assistant"><div className="tools" style={{ padding: '10px 10px 10px 18px' }}><h2 className="grow">Ask about your business</h2><Icon icon={X} label="Close assistant" onClick={() => set(false)} /></div><div className="log">{!log.length && <><p>Ask about sales, profit, stock, cash or balances.</p><div className="chips">{ASK.map((a) => <button key={a} type="button" className="chip" onClick={() => ask(a)}>{a}</button>)}</div></>}{log.map((m, i) => <p key={i} className={cx(m.me && 'me')}>{m.text}{m.to && <> <Link to={m.to}>See details</Link></>}</p>)}<span ref={end} /></div><form onSubmit={(e) => { e.preventDefault(); ask(q); }}><input className="in" aria-label="Your question" placeholder="Your question" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn primary" type="submit" aria-label="Send"><Send size={17} /></button></form></section>}<Btn ghost icon={Sparkles} aria-expanded={open} aria-label="Ask about your business" onClick={() => set((o) => !o)}><span className="hide-m">Ask</span></Btn></>;
}
