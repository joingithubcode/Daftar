import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, HandCoins, MonitorSmartphone, PackagePlus, Receipt, UserPlus } from 'lucide-react';
import { api, companyData, getDashboard } from '../api/index.js';
import { API_MODE } from '../api/client.js';
import { useAsync, useTitle } from '../lib/hooks.js';
import { amount, whole } from '../lib/format.js';
import { Btn, Failed, Loading, Status, useUi } from '../components/ui.jsx';
import { useCompany } from '../layout/company.jsx';
import { greeting } from './Dashboard.jsx';

const ACTIONS = [['Sales invoice', '/sales/invoices/new', FileText, 'Bill a customer'], ['Receive payment', '/sales/payments/new', HandCoins, 'Record money received'], ['Purchase invoice', '/purchases/invoices/new', PackagePlus, 'Add stock you bought'], ['Expense', '/accounts/expenses/new', Receipt, 'Rent, bills and fuel'], ['Customer', '/setup/customers/new', UserPlus, 'Add someone new']];
export default function Home() {
  useTitle('Home'); const { user, company } = useCompany(), { notify, confirm } = useUi(), [busy, setBusy] = useState(false);
  const { data, error, reload } = useAsync(async () => { const [d, inv] = await Promise.all([getDashboard({ period: 'month' }), api('sales-invoices').list({ pageSize: 6 })]); return { d, inv: inv.items }; }, []);
  const reset = async (mode) => { if (!(await confirm({ title: mode === 'empty' ? 'Start with an empty company?' : 'Load the sample company again?', text: 'Everything saved in this browser will be replaced.', action: mode === 'empty' ? 'Start empty' : 'Load sample', danger: true }))) return; setBusy(true); await companyData.reset(mode); setBusy(false); notify(mode === 'empty' ? 'Empty company ready' : 'Sample company loaded'); reload(); };
  const c = data?.d.cards;
  return <div className="stack" style={{ gap: 20 }}><section className="hero"><div className="stack"><h1>{greeting()}{user?.name ? `, ${user.name}` : ''}</h1><p style={{ fontSize: 17 }}>{company.name} is open. Start a sale at the counter, or pick up where you left off.</p><div className="row"><Btn primary icon={MonitorSmartphone} to="/pos">Open POS</Btn><Btn to="/dashboard">See dashboard</Btn></div></div>
    <div className="deck" style={{ paddingTop: 30 }}>{[['Sales today', c?.[0].net, '#4d5a8f', '#fff', '/sales/invoices'], ['Sales this month', c?.[2].net, '#8f9dcc', '#1b2040', '/sales/invoices'], ['Customers owe', data?.d.receivable.total, '#ced8f2', '#1b2040', '/reports/customer-balances-report'], ['Cash and bank', data?.d.cash.reduce((s, x) => s + x.balance, 0), '#f5f8ff', '#1b2040', '/accounts/chart-of-accounts']].map(([l, v, b, k, to]) => <Link key={l} to={to}><span style={{ background: b, color: k, display: 'flex', justifyContent: 'space-between' }}><span style={{ all: 'unset' }}>{l}</span><span style={{ all: 'unset' }}>{v == null ? '' : whole(v)}</span></span></Link>)}</div></section>
    <div className="tiles">{ACTIONS.map(([l, to, I, t]) => <Link key={to} to={to} className="card tile" style={{ color: 'inherit', textDecoration: 'none', gridTemplateColumns: 'auto 1fr', columnGap: 12, alignItems: 'center' }}><I size={22} style={{ gridRow: 'span 2', color: 'var(--primary)' }} aria-hidden /><b style={{ fontSize: 15 }}>{l}</b><span className="muted small">{t}</span></Link>)}</div>
    <div className="g21"><div className="card"><div className="row between pad" style={{ paddingBottom: 10 }}><h2>Latest invoices</h2><Link to="/sales/invoices">See all</Link></div>{error ? <Failed error={error} retry={reload} /> : !data ? <Loading /> : data.inv.length ? <div className="scroll"><table><tbody>{data.inv.map((i) => <tr key={i.id}><td><Link className="strong" to={`/sales/invoices/${i.id}`}>{i.number}</Link></td><td>{i.contactName}</td><td className="num">{amount(i.net)}</td><td className="tight"><Status value={i.status} /></td></tr>)}</tbody></table></div> : <p className="muted pad">No invoices yet. Create your first one above.</p>}</div>
      <div className="card pad stack-s" style={{ alignContent: 'start' }}><h2>Needs attention</h2><ul className="listy">{data?.d.alerts.length ? data.d.alerts.map((a) => <li key={a.title}><Link to={a.to} className="grow">{a.title}</Link></li>) : <li className="muted">Nothing right now.</li>}</ul></div></div>
    {API_MODE !== 'rest' && <div className="note" style={{ alignItems: 'center', flexWrap: 'wrap' }}><span style={{ flex: '1 1 260px' }}>You are in test mode. Names and figures are samples, and data stays in this browser.</span><Btn sm busy={busy} onClick={() => reset('empty')}>Start with an empty company</Btn><Btn sm busy={busy} onClick={() => reset('sample')}>Reload sample data</Btn></div>}
  </div>;
}
