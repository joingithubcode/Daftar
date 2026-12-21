import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useBlocker, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronLeft } from 'lucide-react';
import { api } from '../api/index.js';
import { RESOURCES, emptyLine } from '../config/resources.js';
import { defaults, isRequiredMissing } from '../lib/forms.js';
import { useAsync, useTitle } from '../lib/hooks.js';
import { today, num } from '../lib/format.js';
import { calcTotals } from '../lib/totals.js';
import { Btn, Failed, Field, Loading, Menu, Status, useUi } from '../components/ui.jsx';
import { Attachments, AutoField } from '../components/fields.jsx';
import { AccountLines, Allocations, Audit, BuildLines, Journal, Lines, Payments, Settle, Totals, Undeposited, newPayment } from '../components/blocks.jsx';

const strip = ({ id, number, status, date, payments, allocations, createdAt, createdBy, balance, ...d }) => d;

/** Warns before leaving a page with unsaved work. */
export function useLeaveGuard(dirty) {
  const { confirm } = useUi(), pass = useRef(false), b = useBlocker(({ currentLocation: a, nextLocation: z }) => dirty && !pass.current && a.pathname !== z.pathname);
  useEffect(() => { if (b.state === 'blocked') confirm({ title: 'Leave without saving?', text: 'What you entered on this page will be lost.', action: 'Leave', cancel: 'Keep editing', danger: true }).then((y) => (y ? b.proceed() : b.reset())); }, [b.state]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!dirty) return undefined; const f = (e) => e.preventDefault(); window.addEventListener('beforeunload', f); return () => window.removeEventListener('beforeunload', f); }, [dirty]);
  return pass;
}
function startDoc(r, query) {
  const d = defaults(r), B = r.blocks || [];
  if (B.includes('lines')) Object.assign(d, { lines: [emptyLine()], discount: '', discountType: 'percent' });
  if (r.payDoc) d.payments = [newPayment()];
  if (B.includes('accountLines') && !r.optionalLines) d.accountLines = [{ accountId: '', amount: '' }];
  if (B.includes('journal')) d.journal = [{ accountId: '', debit: '', credit: '' }, { accountId: '', debit: '', credit: '' }];
  if (B.includes('inputs')) Object.assign(d, { inputs: [{ productId: '', qty: '' }], outputs: [{ productId: '', qty: '', costPct: 100 }] });
  for (const f of r.fields) if (query.get(f.name)) d[f.name] = query.get(f.name);
  return d;
}
const clean = (d) => ({ ...d,
  ...(d.lines && { lines: d.lines.filter((l) => l.productId) }), ...(d.payments && { payments: d.payments.filter((p) => num(p.amount)) }), ...(d.accountLines && { accountLines: d.accountLines.filter((l) => l.accountId || num(l.amount)) }), ...(d.expenses && { expenses: d.expenses.filter((l) => l.accountId || num(l.amount)) }), ...(d.adjustments && { adjustments: d.adjustments.filter((l) => l.accountId || num(l.amount)) }),
  ...(d.journal && { journal: d.journal.filter((l) => l.accountId || num(l.debit) || num(l.credit)) }), ...(d.inputs && { inputs: d.inputs.filter((l) => l.productId) }), ...(d.outputs && { outputs: d.outputs.filter((l) => l.productId) }), ...(d.audit && { audit: d.audit.filter((l) => l.counted !== '') }) });

export default function FormPage({ r }) {
  const { id } = useParams(), [query] = useSearchParams(), { state: from, key: visit } = useLocation(), isNew = !id;
  const { data, error, reload } = useAsync(async () => {
    const extra = (await api('custom-fields').list({ appliesTo: r.key, pageSize: 50 })).items;
    if (!isNew) return { doc: await api(r.key).get(id), extra, k: visit };
    const doc = startDoc(r, query), copy = query.get('copy');
    if (r.prefix) doc.number = (await api(r.key).nextNumber()).number;
    if (copy) Object.assign(doc, strip(await api(r.key).get(copy)), { number: doc.number, date: today() });
    if (from?.source) { const s = from.source; Object.assign(doc, { contactId: s.contactId || '', contactName: s.contactName, reference: s.number, ...(s.lines && doc.lines && { lines: [...s.lines.map((l) => ({ ...l })), emptyLine()] }), discount: s.discount || '', discountType: s.discountType || 'percent', ...(from.key === 'sales-orders' && r.key === 'sales-deliveries' && { orderId: s.id }) }); }
    return { doc, extra, k: visit };
  }, [r.key, id, visit]);
  if (error) return <div className="card"><Failed error={error} retry={reload} /></div>;
  if (!data || data.k !== visit) return <div className="card"><Loading /></div>;
  return <Form key={data.k} r={r} first={data.doc} extra={data.extra} isNew={isNew} touched={!!from?.source} />;
}

function Form({ r, first, extra, isNew, touched }) {
  const nav = useNavigate(), { notify } = useUi(), [doc, setDoc] = useState(first), [dirty, setDirty] = useState(touched), [err, setErr] = useState({}), [busy, setBusy] = useState(false), [level, setLevel] = useState(0), [adj, setAdj] = useState(!!first.adjustments?.length);
  const isDoc = r.kind === 'document', off = isDoc && doc.status && doc.status !== 'Draft', B = r.blocks || [], t = calcTotals(doc), pass = useLeaveGuard(dirty && !busy), label = `${r.one[0].toUpperCase()}${r.one.slice(1)}`;
  useTitle(isNew ? `New ${r.one}` : `${doc.number || doc.name || label}`);
  const patch = useCallback((p) => { setDoc((d) => ({ ...d, ...p })); if (!('allocations' in p && Object.keys(p).length === 1)) setDirty(true); }, []), set = (k) => (v) => patch({ [k]: v });
  useEffect(() => { if (r.party !== 'customer' && r.key !== 'sales-orders' && r.key !== 'sales-quotations') return; if (!doc.contactId) return setLevel(0); api('customers').get(doc.contactId).then((c) => (c.priceLevelId ? api('price-levels').get(c.priceLevelId).then((p) => setLevel(num(p.percent))) : setLevel(0))).catch(() => setLevel(0)); }, [doc.contactId]); // eslint-disable-line react-hooks/exhaustive-deps
  const setField = (f) => (v) => { const n = { [f.name]: v }; if (f.type === 'ref') n[f.name.replace(/Id$/, 'Name')] = undefined; if (f.name === 'contactId') Object.assign(n, { allocations: [] }); if (f.name === 'productId' && B.includes('outputs')) { if (r.key === 'job-orders') n.outputs = [{ productId: v, qty: doc.quantity || 1, costPct: 100 }]; else n.inputs = [{ productId: v, qty: doc.quantity || 1 }]; } if (f.name === 'quantity') { if (r.key === 'job-orders') n.outputs = doc.outputs.map((o, i) => (i ? o : { ...o, qty: v })); else if (r.key === 'disassemblings') n.inputs = doc.inputs.map((o, i) => (i ? o : { ...o, qty: v })); } patch(n); if (err[f.name]) setErr((e) => ({ ...e, [f.name]: undefined })); };
  const save = async (status, after) => {
    const bad = isRequiredMissing(r.fields, doc); if (Object.keys(bad).length) { setErr(bad); notify('Fill in the highlighted fields', 'bad'); document.querySelector('.fields')?.scrollIntoView({ block: 'center' }); return; }
    setBusy(true);
    try {
      const body = clean({ ...doc, ...(status && { status }) }), saved = isNew ? await api(r.key).create(body) : await api(r.key).update(doc.id, body);
      pass.current = true; setDirty(false); notify(`${saved.number || saved.name || label} ${saved.status === 'Approved' ? 'approved' : 'saved'}`);
      if (after === 'new') nav(`${r.path}/new`, { replace: true }); else if (after === 'print') nav(`${r.path}/${saved.id}?print=1`, { replace: true }); else if (isDoc) nav(`${r.path}/${saved.id}`, { replace: true }); else nav(r.path);
    } catch (e) { setErr(e.fields || {}); notify(e.message, 'bad'); setBusy(false); pass.current = false; }
  };
  const total = r.payDoc ? t.received : r.note ? num(doc.amount) : t.balance;
  const accountText = B.includes('accountLines') && r.key === 'expenses';
  return <div><div className="head"><div style={{ marginRight: 'auto' }}><Link className="crumb" to={r.path}><ChevronLeft size={16} />{r.title}</Link><h1>{isNew ? `New ${r.one}` : doc.number || doc.name || label}</h1></div>{isDoc && <Status value={doc.status || 'Draft'} />}</div>
    <div className="card"><fieldset className="pad stack" style={{ gap: 26 }}>
      <div className="fields">{r.fields.filter((f) => !f.bank).map((f) => <AutoField key={f.name} f={f} resource={r.key} isNew={isNew} value={doc[f.name]} row={doc} error={err[f.name]} disabled={off} onChange={setField(f)} />)}
        {extra.map((x) => <AutoField key={x.id} f={{ name: x.id, label: x.name, type: { Number: 'number', Date: 'date' }[x.inputType] || 'text' }} value={doc.custom?.[x.id]} disabled={off} onChange={(v) => patch({ custom: { ...doc.custom, [x.id]: v } })} />)}</div>
      {B.includes('lines') && <Lines r={r} rows={doc.lines} off={off} onChange={set('lines')} priceLevel={r.buying ? 0 : level} />}
      {B.includes('undeposited') && <Undeposited doc={doc} set={patch} off={off} />}
      {B.includes('inputs') && <BuildLines title="Input, products used" rows={doc.inputs} warehouseId={doc.warehouseId} off={off} onChange={set('inputs')} />}
      {B.includes('expenses') && <AccountLines title={r.landed ? 'Import expenses' : 'Production expenses'} note={r.landed ? 'Freight, duty and clearing. The amount is added to product cost in proportion to value.' : 'Labour, power or other costs to add to the finished product.'} rows={doc.expenses} off={off} onChange={set('expenses')} addLabel="Add expense" />}
      {B.includes('outputs') && <BuildLines output title="Output, products made" rows={doc.outputs} off={off} onChange={set('outputs')} />}
      {B.includes('accountLines') && <AccountLines title={accountText ? 'Expense lines' : 'Other money deposited'} tax={accountText} rows={doc.accountLines} off={off} onChange={set('accountLines')} />}
      {B.includes('journal') && <Journal rows={doc.journal} off={off} onChange={set('journal')} />}
      {B.includes('settle') && <Settle doc={doc} set={patch} off={off} r={r} />}
      {B.includes('audit') && <Audit doc={doc} set={patch} off={off} />}
      {r.payDoc && <Payments title="Payment lines" rows={doc.payments} off={off} onChange={set('payments')} />}
      {(B.includes('comments') || B.includes('attachments')) && <div className={B.includes('totals') || r.payDoc ? 'duo' : 'g2'}><div className="stack">{B.includes('comments') && <Field label={r.key === 'journal-entries' ? 'Memo' : 'Comments'}>{(i) => <textarea id={i} className="in" disabled={off} value={doc.comments || ''} onChange={(e) => patch({ comments: e.target.value })} />}</Field>}{B.includes('attachments') && <Attachments value={doc.attachments} disabled={off} onChange={set('attachments')} />}</div>
        {B.includes('totals') ? <Totals doc={doc} set={patch} off={off} r={r} /> : r.payDoc ? <div className="totals" style={{ alignSelf: 'start' }}>{t.adjusted > 0 && <div><span>Adjustments</span><span>{t.adjusted.toLocaleString()}</span></div>}<div className="big" style={{ border: 0, margin: 0, padding: 0 }}><span>Total amount (PKR)</span><span className="num">{t.received.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></div></div> : null}</div>}
      {B.includes('adjustments') && (adj ? <AccountLines title="Account adjustments" note="For example WHT or a rebate" rows={doc.adjustments} off={off} onChange={set('adjustments')} /> : !off && <label className="opt"><input type="checkbox" checked={false} onChange={() => { setAdj(true); patch({ adjustments: [{ accountId: '', amount: '' }] }); }} />Add account adjustments, such as WHT or a rebate</label>)}
      {B.includes('payments') && !r.payDoc && <Payments title={r.payTitle} rows={doc.payments} off={off} due={t.balance} onChange={set('payments')} />}
      {B.includes('allocations') && <Allocations doc={doc} set={patch} off={off} r={r} total={Math.max(0, total)} />}
    </fieldset>
    {!off && <div className="formfoot"><Btn to={r.path}>Cancel</Btn>{isDoc ? <><Btn busy={busy} onClick={() => save('Draft')}>Save draft</Btn><span className="split"><Btn primary busy={busy} onClick={() => save('Approved')}>Approve</Btn><Menu trigger={(p) => <button type="button" className="btn primary" aria-label="More ways to save" {...p}><ChevronDown size={17} /></button>} items={[{ label: 'Approve and print', onClick: () => save('Approved', 'print') }, { label: 'Approve and start a new one', onClick: () => save('Approved', 'new') }]} /></span></> : <>{isNew && <Btn busy={busy} onClick={() => save(null, 'new')}>Save and add another</Btn>}<Btn primary busy={busy} onClick={() => save()}>Save {r.one}</Btn></>}</div>}
    </div></div>;
}
