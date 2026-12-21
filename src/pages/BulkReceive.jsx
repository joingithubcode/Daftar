import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, Plus, Trash2 } from 'lucide-react';
import { api, getOpenDocuments } from '../api/index.js';
import { PAY_MODES } from '../config/resources.js';
import { amount, num, today } from '../lib/format.js';
import { autoAllocate } from '../lib/totals.js';
import { useTitle } from '../lib/hooks.js';
import { Btn, Field, Icon, useUi } from '../components/ui.jsx';
import { NumIn, RefSelect } from '../components/fields.jsx';

const blank = () => ({ contactId: '', mode: 'Cash', accountId: '111-00010', reference: '', amount: '' });
export default function BulkReceive() {
  useTitle('Bulk receive payment'); const nav = useNavigate(), { notify } = useUi(), [date, setDate] = useState(today()), [auto, setAuto] = useState(true), [rows, setRows] = useState([blank(), blank(), blank()]), [busy, setBusy] = useState(false), put = (i, x) => setRows((r) => r.map((y, j) => (j === i ? { ...y, ...x } : y))), use = rows.filter((r) => r.contactId || num(r.amount)), total = use.reduce((s, r) => s + num(r.amount), 0);
  const save = async () => {
    if (!use.length || use.some((r) => !r.contactId || !num(r.amount) || !r.accountId)) return notify('Each line needs a customer, an account and an amount.', 'bad'); setBusy(true); let left = [...rows]; let n = 0;
    try { for (const r of use) { const open = auto ? (await getOpenDocuments({ contactId: r.contactId })).items.filter((o) => o.side === 'D') : []; await api('customer-payments').create({ number: (await api('customer-payments').nextNumber()).number, contactId: r.contactId, date, reference: r.reference, status: 'Approved', payments: [{ mode: r.mode, accountId: r.accountId, amount: r.amount }], allocations: autoAllocate(r.amount, open) }); left = left.filter((x) => x !== r); n++; } notify(`${n} payments received`); nav('/sales/payments'); } catch (e) { setRows(left); notify(`${n} saved. ${e.message}`, 'bad'); setBusy(false); } return null;
  };
  return <><div className="head"><div><Link className="crumb" to="/sales/payments"><ChevronLeft size={16} />Received payments</Link><h1>Bulk receive payment</h1></div></div><div className="card"><div className="pad stack"><div className="row" style={{ alignItems: 'flex-end' }}><Field label="Date" required>{(id) => <input id={id} type="date" className="in" value={date} onChange={(e) => setDate(e.target.value)} />}</Field><label className="opt" style={{ minHeight: 40 }}><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />Settle invoices automatically, oldest first</label></div>
    <div className="lines"><div className="scroll"><table style={{ minWidth: 860 }}><thead><tr><th style={{ width: '28%' }}>Customer</th><th>Mode</th><th style={{ width: '22%' }}>Account</th><th>Reference</th><th className="num">Amount</th><th className="tight" /></tr></thead><tbody>{rows.map((r, i) => <tr key={i}><td><RefSelect resource="customers" value={r.contactId} onChange={(x) => put(i, { contactId: x })} /></td><td><select className="in" aria-label="Mode" value={r.mode} onChange={(e) => put(i, { mode: e.target.value })}>{PAY_MODES.map((m) => <option key={m}>{m}</option>)}</select></td><td><RefSelect resource="cash-accounts" value={r.accountId} onChange={(x) => put(i, { accountId: x })} /></td><td><input className="in" aria-label="Reference" value={r.reference} onChange={(e) => put(i, { reference: e.target.value })} /></td><td><NumIn label="Amount" value={r.amount} onChange={(x) => put(i, { amount: x })} /></td><td><Icon icon={Trash2} size={16} label="Remove line" onClick={() => setRows(rows.filter((_, j) => j !== i))} /></td></tr>)}</tbody></table></div><div className="foot"><Btn sm ghost icon={Plus} onClick={() => setRows([...rows, blank()])}>Add line</Btn><b style={{ marginLeft: 'auto', alignSelf: 'center' }}>Total PKR {amount(total)}</b></div></div></div><div className="formfoot"><Btn to="/sales/payments">Cancel</Btn><Btn primary busy={busy} onClick={save}>Receive payments</Btn></div></div></>;
}
