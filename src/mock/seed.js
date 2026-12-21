import { COA } from './coa.js';
import { RESOURCES } from '../config/resources.js';
import { addDays, today, round2, isoDate, parseDate } from '../lib/format.js';
import { calcTotals } from '../lib/totals.js';

const ids = (p, names, more = () => ({})) => names.map((name, i) => ({ id: `${p}${i + 1}`, name, ...more(i) }));
const VIRTUAL = ['bank-accounts', 'instruments'];

/** Khali company: sirf chart of accounts aur zaroori lists. */
export function emptyDb() {
  const db = Object.fromEntries(Object.keys(RESOURCES).filter((k) => !VIRTUAL.includes(k)).map((k) => [k, []]));
  db.meta = { start: `${new Date().getFullYear() - 1}-01-01`, seq: 1000, sample: false };
  db.settings = {}; db.audit = [];
  db.accounts = COA.map((a) => ({ ...a }));
  db.warehouses = ids('wh', ['Main shop', 'Godown'], (i) => ({ address: ['Shop floor', 'Storage'][i] }));
  db.customers = [{ id: 'cu1', name: 'Walk-in customer', city: '', phone: '' }];
  db['ticket-statuses'] = ids('ts', ['Open', 'In progress', 'Waiting on customer', 'Closed']);
  db['lead-statuses'] = ids('ls', ['01 - New', '02 - ATC (Attempt to Connect)', '03 - Connected', 'Interested', 'Qualified', 'Demo Booked', 'Demo Held', 'Negotiation', 'Won', 'Lost Lead', 'Junk Lead', 'Unreachable']);
  db['event-statuses'] = ids('es', ['No Answer', 'Wrong Number', 'Offline', 'Planned', 'Held', 'Rescheduled', 'Cancelled', 'Demo Booked', 'Call Back Requested', 'No show', 'Demo held, not qualified']);
  db['event-types'] = ids('et', ['Call', 'Demo', 'Visit', 'Meeting']);
  db['lead-sources'] = ids('lc', ['Walk-in', 'Referral', 'Facebook', 'Website', 'WhatsApp']);
  db['adjustment-types'] = [{ id: 'at1', name: 'Damaged stock', accountId: '303-00345', direction: 'Subtract' }, { id: 'at2', name: 'Lost or theft', accountId: '303-00343', direction: 'Subtract' }, { id: 'at3', name: 'Stock found', accountId: '502-00010', direction: 'Add' }];
  db.taxes = [{ id: 'tx1', name: 'Sales tax', rate: 18, accountId: '401-00148' }];
  db['cash-registers'] = [{ id: 'cr1', name: 'Front counter', mode: 'Basic', accountId: '111-00010', warehouseId: 'wh1', status: 'Closed' }];
  return db;
}

const PRODUCTS = [['Brake pad set, front', 'BP-1042', 1, 1, 2150, 2950], ['Brake shoe set, rear', 'BS-2210', 1, 2, 1480, 2050], ['Oil filter', 'OF-0091', 2, 3, 340, 550], ['Air filter', 'AF-0312', 2, 3, 620, 950], ['Cabin filter', 'CF-0127', 2, 1, 480, 780], ['Spark plug, iridium', 'SP-7701', 3, 4, 890, 1350], ['Ignition coil', 'IC-3304', 3, 4, 3900, 5400], ['Engine oil 5W-30, 4L', 'EO-5304', 4, 5, 5200, 6400], ['Gear oil 80W-90, 1L', 'GO-8090', 4, 5, 980, 1350], ['Coolant 4L', 'CL-0004', 4, 5, 1250, 1750], ['Timing belt', 'TB-1180', 3, 2, 2700, 3850], ['Water pump', 'WP-0655', 3, 1, 4100, 5900], ['Clutch plate', 'CP-4410', 5, 2, 5600, 7800], ['Shock absorber, front', 'SA-9021', 5, 1, 6400, 8900], ['Headlight bulb H4', 'HB-0H4', 6, 4, 420, 750], ['Wiper blade pair', 'WB-2224', 6, 3, 540, 950], ['Car battery 65Ah', 'CB-0065', 6, 4, 17500, 21500], ['Service kit, 1300cc', 'SK-1300', 2, 3, 0, 8900]];

/** Testing ke liye sample company. Sab naam aur figures farzi hain. */
export function sampleDb() {
  let x = 20261221; const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), one = (a) => a[int(0, a.length - 1)];
  const db = emptyDb(), now = today(); db.meta.sample = true;
  const by = 'Umama';
  db['product-categories'] = ids('pc', ['Brakes', 'Filters', 'Engine', 'Fluids', 'Suspension and clutch', 'Electrical']);
  db.brands = ids('br', ['Hadi', 'Rahbar', 'Safa', 'Noor', 'Falak']);
  db.products = PRODUCTS.map(([name, sku, c, b, cost, price], i) => ({ id: `p${i + 1}`, name, sku, barcode: `89640010${String(1000 + i * 37)}`, categoryId: `pc${c}`, brandId: `br${b}`, unit: i === 17 ? 'Kit' : 'Pcs', type: i === 17 ? 'Assembly' : 'Inventory', cost, price, openingStock: i === 17 ? 0 : i === 16 ? 14 : int(70, 120), minStock: i === 11 ? 12 : i === 16 ? 6 : 10 }));
  db['customer-categories'] = ids('cc', ['Workshop', 'Retail', 'Fleet']);
  db['vendor-categories'] = ids('vc', ['Importer', 'Local distributor']);
  const cust = ['Al-Noor Motors', 'City Auto Workshop', 'Bilal Autos', 'Karwan Transport', 'Shaheen Garage', 'Madina Auto Care', 'Rehman and Sons', 'Punjab Car Service', 'Green Line Rentals'];
  const cities = ['Lahore', 'Karachi', 'Faisalabad', 'Multan', 'Gujranwala'];
  db.customers.push(...cust.map((name, i) => ({ id: `cu${i + 2}`, name, phone: `0300-55500${10 + i}`, city: cities[i % 5], categoryId: `cc${(i % 3) + 1}`, salesPersonId: `sp${(i % 3) + 1}`, openingBalance: i === 2 ? 18000 : i === 6 ? 9500 : 0, creditLimit: 150000 })));
  db.vendors = ['Indus Parts Traders', 'Hadi Auto Imports', 'Ravi Lubricants', 'Star Electric Store', 'Chenab Filters'].map((name, i) => ({ id: `ve${i + 1}`, name, phone: `042-55501${10 + i}`, city: cities[i % 3], categoryId: `vc${(i % 2) + 1}`, openingBalance: i === 1 ? 42000 : 0 }));
  db['other-contacts'] = [{ id: 'oc1', name: 'Shop landlord', phone: '0300-5550901', city: 'Lahore' }, { id: 'oc2', name: 'Goods transport', phone: '0300-5550902', city: 'Lahore' }];
  db['sales-persons'] = ids('sp', ['Hamza Tariq', 'Sana Iqbal', 'Usman Ghani'], (i) => ({ phone: `0300-55507${10 + i}`, commission: 2, teamId: 'tm1' }));
  db.teams = [{ id: 'tm1', name: 'Counter and field sales', lead: 'Hamza Tariq' }];
  db.departments = ids('dp', ['Sales', 'Store', 'Accounts']); db.designations = ids('dg', ['Sales executive', 'Store keeper', 'Accountant']);
  db.employees = ids('em', ['Hamza Tariq', 'Sana Iqbal', 'Usman Ghani', 'Adeel Raza'], (i) => ({ phone: `0300-55507${10 + i}`, departmentId: `dp${i === 3 ? 2 : 1}`, designationId: `dg${i === 3 ? 2 : 1}`, joined: `${now.slice(0, 4) - 2}-03-01`, salary: 45000 + i * 5000 }));
  db.users = [{ id: 'us1', name: 'Umama', email: 'owner@example.com', role: 'Owner' }, { id: 'us2', name: 'Adeel Raza', email: 'store@example.com', role: 'Cashier' }];
  db.industries = ids('in', ['Auto workshop', 'Transport', 'Car rental', 'Retail']); db.projects = ids('pj', ['Workshop supply 2026']); db['ticket-tags'] = ids('tt', ['Warranty', 'Delivery', 'Billing']); db['event-tags'] = ids('eg', ['First visit', 'Follow-up']);
  db['price-levels'] = [{ id: 'pl1', name: 'Workshop rate', percent: -5 }, { id: 'pl2', name: 'Fleet rate', percent: -8 }]; db.customers[1].priceLevelId = 'pl1';
  db.couriers = [{ id: 'co1', name: 'City Riders', phone: '0300-5550800' }];
  db['sales-targets'] = ['sp1', 'sp2', 'sp3'].map((s, i) => ({ id: `sg${i + 1}`, salesPersonId: s, month: now.slice(0, 7), target: 300000 - i * 40000, commission: 2 }));
  db.accounts.push({ id: '112-00001', code: '112-00001', name: 'Meridian Bank, current', groupId: '112', nature: 'Transactional', bankName: 'Meridian Bank', branch: 'Main Boulevard', accountTitle: 'Abdullah Traders', accountNumber: '0000-1234567' });

  const seqs = {};
  const add = (key, d) => { const n = (seqs[key] = (seqs[key] || 0) + 1), r = RESOURCES[key]; const o = { id: `${key}-${n}`, ...(r.prefix ? { number: `${r.prefix}-${String(n).padStart(6, '0')}` } : {}), status: 'Approved', createdBy: by, ...d }; db[key].push(o); return o; };
  const lines = (n, buy) => { const used = new Set(); return Array.from({ length: n }, () => { let i; do i = int(0, 15); while (used.has(i)); used.add(i); const p = db.products[i]; return { productId: p.id, qty: buy ? int(9, 20) : int(1, 5), price: buy ? p.cost : p.price, disc: !buy && rnd() > 0.8 ? 5 : 0, discType: 'percent' }; }); };

  add('journal-entries', { date: db.meta.start, comments: 'Owner capital introduced', journal: [{ accountId: '112-00001', debit: 900000, credit: 0 }, { accountId: '111-00010', debit: 150000, credit: 0 }, { accountId: '201-00039', debit: 0, credit: 1050000 }] });
  // 14 mahine ki sales, December ke qareeb thori zyada
  const base = parseDate(now);
  for (let m = 13; m >= 0; m--) {
    const first = isoDate(new Date(base.getFullYear(), base.getMonth() - m, 1)), last = m ? isoDate(new Date(base.getFullYear(), base.getMonth() - m + 1, 0)) : now, days = Number(last.slice(8));
    const at = (n) => `${first.slice(0, 8)}${String(Math.min(days, Math.max(1, n))).padStart(2, '0')}`;
    const buys = lines(5, true), pi = add('purchase-invoices', { contactId: `ve${(m % 5) + 1}`, date: at(2), dueDate: addDays(at(2), 30), lines: buys, discount: 0, discountType: 'percent' });
    if (m > 1) { const net = calcTotals(pi).net; add('vendor-payments', { contactId: pi.contactId, date: at(24), payments: [{ mode: 'Bank transfer', accountId: '112-00001', amount: net }], allocations: [{ docId: pi.id, amount: net }] }); }
    const count = 9 + Math.round((13 - m) * 0.45) + int(0, 2);
    for (let i = 0; i < count; i++) {
      const date = at(Math.ceil(((i + 0.7) / count) * days)), walk = rnd() > 0.7, contactId = walk ? 'cu1' : `cu${int(2, 10)}`;
      const inv = { contactId, date, dueDate: addDays(date, walk ? 0 : 15), salesPersonId: `sp${int(1, 3)}`, lines: lines(int(1, 4)), discount: 0, discountType: 'percent' }, net = calcTotals(inv).net;
      if (walk) inv.payments = [{ mode: 'Cash', accountId: '111-00010', amount: net }];
      const s = add('sales-invoices', inv);
      if (!walk && (m > 1 || rnd() > 0.45)) { const paid = addDays(date, int(3, 20)) > now ? now : addDays(date, int(3, 20)); const part = rnd() > 0.9 ? round2(net / 2) : net; const cheque = rnd() > 0.75; add('customer-payments', { contactId, date: paid > now ? now : paid, payments: [{ mode: cheque ? 'Cheque' : 'Cash', accountId: cheque ? '112-00001' : '111-00010', amount: part, ...(cheque ? { bankName: 'City Bank', instrumentNo: `0045${int(100, 999)}`, instrumentDate: paid } : {}) }], allocations: [{ docId: s.id, amount: part }] }); }
    }
    add('expenses', { date: at(5), payFromId: '112-00001', comments: 'Shop rent', accountLines: [{ accountId: '303-00335', description: 'Shop rent', amount: 22000 }] });
    add('expenses', { date: at(9), payFromId: '111-00010', comments: 'Bills and freight', accountLines: [{ accountId: '303-00331', description: 'Electricity bill', amount: int(6000, 11000) }, { accountId: '303-00324', description: 'Goods transport', amount: int(2000, 5000) }] });
    add('expenses', { date: at(m ? 28 : days), payFromId: '112-00001', comments: 'Staff salaries', accountLines: [{ accountId: '303-00342', description: 'Staff salaries', amount: 32000 }] });
    if (m) add('funds-transfers', { date: at(27), fromId: '111-00010', toId: '112-00001', amount: 200000 });
  }
  const last = db['sales-invoices'].at(-4);
  add('sales-returns', { contactId: last.contactId, date: now, lines: [{ ...last.lines[0], qty: 1 }], comments: 'Wrong size' });
  for (let i = 0; i < 4; i++) add('sales-quotations', { contactId: `cu${i + 3}`, date: addDays(now, -i * 3), dueDate: addDays(now, 27 - i * 3), lines: lines(3), status: i ? 'Approved' : 'Draft' });
  for (let i = 0; i < 5; i++) add('sales-orders', { contactId: `cu${i + 2}`, date: addDays(now, -i * 2), dueDate: addDays(now, 3 - i * 2), lines: lines(2), status: i > 3 ? 'Draft' : 'Approved' });
  db['sales-orders'].slice(1, 3).forEach((o) => add('sales-deliveries', { contactId: o.contactId, orderId: o.id, warehouseId: 'wh1', date: o.dueDate > now ? now : o.dueDate, lines: o.lines }));
  add('recurring-invoices', { contactId: 'cu5', date: now, frequency: 'Monthly', invoiceStatus: 'Draft', lines: lines(2) });
  for (let i = 0; i < 3; i++) add('purchase-orders', { contactId: `ve${i + 1}`, date: addDays(now, -i * 4), dueDate: addDays(now, 7 - i * 4), lines: lines(3, true), status: i ? 'Approved' : 'Draft' });
  add('good-receivings', { contactId: 've2', warehouseId: 'wh1', date: addDays(now, -3), lines: db['purchase-orders'][1].lines });
  add('stock-movements', { fromId: 'wh1', toId: 'wh2', date: addDays(now, -12), lines: [{ productId: 'p8', qty: 10 }, { productId: 'p17', qty: 3 }] });
  add('stock-adjustments', { typeId: 'at1', warehouseId: 'wh1', date: addDays(now, -6), lines: [{ productId: 'p15', qty: 2, price: 420 }], comments: 'Broken in transit' });
  add('job-orders', { productId: 'p18', quantity: 4, warehouseId: 'wh1', date: addDays(now, -10), dueDate: addDays(now, -8), inputs: [{ productId: 'p3', qty: 4 }, { productId: 'p4', qty: 4 }, { productId: 'p8', qty: 4 }], outputs: [{ productId: 'p18', qty: 4, costPct: 100 }] });
  db.prospects = ['Kashif Mehmood', 'Nadia Aslam', 'Imran Butt', 'Farhan Ali', 'Zara Khan', 'Omar Sheikh', 'Tahir Javed', 'Hina Malik'].map((name, i) => ({ id: `pr${i + 1}`, name, phone: `0321-55506${10 + i}`, city: cities[i % 5], email: `contact${i + 1}@example.com` }));
  ['Mehmood Workshop', 'Aslam Rentals', 'Butt Transport', 'Ali Auto Point', 'Khan Car Care', 'Sheikh Logistics', 'Javed Motors', 'Malik Fleet'].forEach((company, i) => add('leads', { status: undefined, date: addDays(now, -int(0, 25)), company, contactId: `pr${i + 1}`, sourceId: `lc${(i % 5) + 1}`, statusId: `ls${[1, 2, 3, 4, 6, 8, 9, 1][i]}`, industryId: `in${(i % 4) + 1}`, assignedId: i === 7 ? '' : `em${(i % 3) + 1}`, annualRevenue: 0 }));
  [['Call', 1, 4, 1, 0], ['Product demo', 2, 4, 5, 0], ['Shop visit', 3, 4, 6, 2], ['Follow-up call', 1, 4, 3, 1], ['Product demo', 2, 5, 7, -4]].forEach(([sub, ty, st, ld, off], i) => add('events', { status: undefined, subject: `${sub}, ${db.leads[ld - 1].company}`, typeId: `et${ty}`, statusId: `es${st}`, leadId: `leads-${ld}`, date: addDays(now, off), endDate: addDays(now, off), startTime: `${10 + i}:00`, endTime: `${10 + i}:30`, assignedId: `em${(i % 3) + 1}`, priority: 'Medium' }));
  [[3, 5, 6, 0], [2, 1, 0, 0], [4, 5, 9, -1], [6, 8, 12, -2]].forEach(([ld, oc, mins, off], i) => add('calls', { status: undefined, leadId: `leads-${ld}`, outcomeId: `es${oc}`, date: addDays(now, off), time: `${11 + i}:15`, duration: mins, nextStep: 'Follow-up call', notes: '' }));
  [['Wrong brake pads delivered', 'cu3', 'High', 'ts1'], ['Invoice copy needed', 'cu5', 'Low', 'ts2'], ['Battery warranty claim', 'cu8', 'Urgent', 'ts1']].forEach(([title, contactId, priority, statusId], i) => add('tickets', { status: undefined, title, contactId, priority, statusId, date: addDays(now, -i * 2 - 1), assignedId: `em${i + 1}`, tagId: `tt${[2, 3, 1][i]}` }));
  add('pos-sessions', { counterId: 'cr1', date: addDays(now, -1), startTime: '09:10', endTime: '20:45', opening: 5000, sales: 38450, cash: 30200, card: 8250, bank: 0, credit: 0, closing: 35200, status: 'Closed' });
  db.audit = db['sales-invoices'].slice(-8).reverse().map((d) => ({ at: `${d.date}T12:00:00`, user: by, action: 'Approved', docType: 'sales-invoices', docId: d.id, label: d.number }));
  db.settings['weekly-route'] = { plan: { sp1: { Mon: ['cu2', 'cu7'], Wed: ['cu5'] }, sp2: { Tue: ['cu3'], Thu: ['cu8', 'cu10'] } } };
  return db;
}
