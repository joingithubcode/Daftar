/**
 * Har module ki definition yahan hai: fields, columns, number prefix aur API endpoint.
 * List page, form page, mock API aur backend, sab isi ko follow karte hain.
 */
const f = (type) => (name, label, o = {}) => ({ name, label, type, ...o });
const text = f('text'), area = f('textarea'), number = f('number'), date = f('date'), check = f('check'), time = f('time');
const pick = (name, label, options, o = {}) => ({ name, label, type: 'select', options, ...o });
const radio = (name, label, options, o = {}) => ({ name, label, type: 'radio', options, ...o });
const ref = (name, label, resource, o = {}) => ({ name, label, type: 'ref', resource, ...o });
const col = (key, label, type = 'text', o = {}) => ({ key, label, type, ...o });
const req = { required: true };

const cNo = col('number', 'Number', 'link'), cDate = col('date', 'Date', 'date'), cRef = col('reference', 'Reference'), cStatus = col('status', 'Status', 'status');
const cust = ref('contactId', 'Customer', 'customers', req), vend = ref('contactId', 'Vendor', 'vendors', req);
const anyone = ref('contactId', 'Contact', 'contacts', req);
const no = { name: 'number', label: 'Number', type: 'docno', required: true };
const day = date('date', 'Date', { ...req, default: 'today' });
const due = (l = 'Due date', n = 15) => date('dueDate', l, { ...req, default: `today+${n}` });
const reference = text('reference', 'Reference');
const subject = text('subject', 'Subject', { span: 2 });
const wh = ref('warehouseId', 'Warehouse', 'warehouses', { ...req, default: 'wh1' });
const HIGH = ['Not set', 'Low', 'Medium', 'High', 'Urgent'];

const doc = (o) => ({ kind: 'document', ...o });
const itemDoc = (o) => doc({ blocks: ['lines', 'comments', 'attachments', 'totals'], ...o });
const amounts = [col('gross', 'Gross amount', 'money'), col('net', 'Net amount', 'money')];
const cContact = (l) => col('contactName', l);

export const RESOURCES = {
  /* ---------- CRM ---------- */
  tickets: { title: 'Tickets', one: 'ticket', path: '/crm/tickets', prefix: 'T', kind: 'record', blocks: ['attachments'],
    fields: [no, text('title', 'Title', { ...req, span: 2 }), date('date', 'Date', { ...req, default: 'today' }),
      ref('statusId', 'Status', 'ticket-statuses', { ...req, default: 'ts1' }), ref('contactId', 'Contact', 'contacts', req), ref('projectId', 'Project', 'projects'), ref('tagId', 'Tag', 'ticket-tags'),
      ref('assignedId', 'Assigned to', 'employees'), pick('priority', 'Priority', HIGH), number('estimatedHours', 'Estimated hours'), number('actualHours', 'Actual hours'), area('description', 'Description', { span: 4 })],
    columns: [cNo, cDate, col('title', 'Title'), cContact('Contact'), col('contactPhone', 'Phone'), col('contactCity', 'City'), col('age', 'Ticket age'), col('priority', 'Priority', 'tag'), col('assignedName', 'Assigned to'), col('statusName', 'Status', 'tag')] },
  leads: { title: 'Leads', one: 'lead', path: '/crm/leads', prefix: 'L', kind: 'record',
    fields: [no, day, text('company', 'Company'), text('website', 'Website'), ref('contactId', 'Contact', 'prospects', req), ref('sourceId', 'Lead source', 'lead-sources'), ref('statusId', 'Lead status', 'lead-statuses', { default: 'ls1' }),
      text('tag', 'Tag'), ref('industryId', 'Industry', 'industries'), ref('assignedId', 'Assigned to', 'employees'), number('annualRevenue', 'Annual revenue'), ref('projectId', 'Project', 'projects'), number('employees', 'Number of employees'), area('description', 'Description', { span: 4 })],
    columns: [cNo, cDate, col('company', 'Company'), cContact('Contact'), col('contactPhone', 'Phone'), col('sourceName', 'Lead source'), col('industryName', 'Industry'), col('assignedName', 'Assigned to'), col('statusName', 'Lead status', 'tag')] },
  events: { title: 'Events', one: 'event', path: '/crm/events', prefix: 'EV', kind: 'record', blocks: ['attachments'], calendar: true,
    fields: [no, text('subject', 'Subject', { ...req, span: 2 }), ref('typeId', 'Event type', 'event-types', req), ref('statusId', 'Status', 'event-statuses', { ...req, default: 'es4' }),
      date('date', 'Start date', { ...req, default: 'today' }), time('startTime', 'Start time', { ...req, default: '10:00' }), date('endDate', 'End date', { ...req, default: 'today' }), time('endTime', 'End time', { ...req, default: '10:30' }),
      pick('priority', 'Priority', HIGH), ref('tagId', 'Event tag', 'event-tags'), ref('assignedId', 'Assigned to', 'employees'), text('location', 'Location'), ref('leadId', 'Lead', 'leads'), area('description', 'Description', { span: 4 })],
    columns: [cNo, col('subject', 'Subject'), col('assignedName', 'Assigned to'), col('date', 'Start date', 'date'), col('startTime', 'Time'), col('endDate', 'End date', 'date'), col('typeName', 'Event type'), col('statusName', 'Status', 'tag')] },
  calls: { title: 'Calls', one: 'call', path: '/crm/calls', kind: 'record', addLabel: false,
    fields: [day, ref('leadId', 'Lead', 'leads', req), ref('outcomeId', 'Outcome', 'event-statuses', req), number('duration', 'Duration (minutes)'), pick('nextStep', 'Next step', ['Leave in retries', 'Follow-up call', 'Demo', 'Visit', 'No next step needed']), date('nextDate', 'Next step date'), area('notes', 'Notes', { span: 4 })],
    columns: [cDate, col('time', 'Time'), col('leadName', 'Lead'), col('outcomeName', 'Outcome', 'tag'), col('duration', 'Minutes', 'num'), col('nextStep', 'Next step'), col('notes', 'Notes')] },

  /* ---------- Sales ---------- */
  'sales-quotations': itemDoc({ title: 'Sales quotations', one: 'sales quotation', path: '/sales/quotations', prefix: 'SQ', convert: ['sales-orders', 'sales-invoices'],
    fields: [cust, no, day, due('Expiry date', 30), reference, subject], columns: [cNo, cDate, cContact('Customer'), cRef, col('dueDate', 'Expiry date', 'date'), ...amounts, cStatus] }),
  'sales-orders': itemDoc({ title: 'Sales orders', one: 'sales order', path: '/sales/orders', prefix: 'SO', convert: ['sales-deliveries', 'sales-invoices'],
    fields: [cust, no, day, due('Delivery date', 3), reference, subject], columns: [cNo, cDate, cContact('Customer'), cRef, col('dueDate', 'Delivery date', 'date'), ...amounts, cStatus] }),
  'sales-deliveries': itemDoc({ title: 'Sales deliveries', one: 'delivery', path: '/sales/deliveries', prefix: 'SD', qtyOnly: true, blocks: ['lines', 'comments', 'attachments'], convert: ['sales-invoices'],
    fields: [cust, no, day, wh, reference, ref('orderId', 'Sales order', 'sales-orders'), subject], columns: [cNo, cDate, cContact('Customer'), cRef, col('orderName', 'Sales order'), col('warehouseName', 'Warehouse'), cStatus] }),
  'sales-invoices': itemDoc({ title: 'Sales invoices', one: 'sales invoice', path: '/sales/invoices', prefix: 'SI', side: 'D', party: 'customer', payDir: 'in', stockCheck: true, convert: ['sales-returns', 'sales-deliveries'],
    blocks: ['lines', 'comments', 'attachments', 'totals', 'payments', 'adjustments'], payTitle: 'Receive payment',
    fields: [cust, no, day, due(), reference, ref('salesPersonId', 'Sales person', 'sales-persons'), subject], columns: [cNo, cDate, cContact('Customer'), cRef, col('dueDate', 'Due date', 'date'), col('net', 'Net amount', 'money'), col('balance', 'Balance', 'money'), cStatus] }),
  'recurring-invoices': itemDoc({ title: 'Recurring invoices', one: 'recurring invoice', path: '/sales/recurring-invoices', prefix: 'RI',
    fields: [cust, no, pick('frequency', 'Frequency', ['Weekly', 'Every 2 weeks', 'Monthly', 'Quarterly', 'Yearly'], req), date('date', 'Start date', { ...req, default: 'today' }), date('endDate', 'End date'), pick('invoiceStatus', 'Create invoices as', ['Draft', 'Approved'], req), reference],
    columns: [cNo, cContact('Customer'), col('frequency', 'Frequency'), col('date', 'Start date', 'date'), col('endDate', 'End date', 'date'), col('net', 'Net amount', 'money'), cStatus] }),
  'sales-returns': itemDoc({ title: 'Sales returns', one: 'sales return', path: '/sales/returns', prefix: 'SR', side: 'C', party: 'customer', payDir: 'out', blocks: ['lines', 'comments', 'attachments', 'totals', 'payments', 'allocations'], payTitle: 'Refund now',
    fields: [cust, no, day, reference, subject], columns: [cNo, cDate, cContact('Customer'), cRef, ...amounts, col('balance', 'Unadjusted', 'money'), cStatus] }),
  'customer-payments': doc({ title: 'Received payments', one: 'payment received', path: '/sales/payments', prefix: 'RM', side: 'C', party: 'customer', payDir: 'in', payDoc: true, bulk: '/sales/payments/bulk', blocks: ['payments', 'adjustments', 'comments', 'attachments', 'allocations'],
    fields: [cust, no, day, reference], columns: [cNo, cDate, cContact('Customer'), cRef, col('total', 'Total amount', 'money'), col('balance', 'Unadjusted amount', 'money'), cStatus] }),
  'customer-refunds': doc({ title: 'Customer refunds', one: 'customer refund', path: '/sales/refunds', prefix: 'CR', side: 'D', party: 'customer', payDir: 'out', payDoc: true, blocks: ['payments', 'adjustments', 'comments', 'attachments', 'allocations'],
    fields: [cust, no, day, reference], columns: [cNo, cDate, cContact('Customer'), cRef, col('total', 'Total amount', 'money'), col('balance', 'Unadjusted amount', 'money'), cStatus] }),
  'customer-settlements': doc({ title: 'Customer settlements', one: 'customer settlement', path: '/sales/settlements', prefix: 'CS', party: 'customer', settle: ['Receivables', 'Received'], blocks: ['settle', 'comments'],
    fields: [cust, no, day], columns: [cNo, cDate, cContact('Customer'), col('total', 'Total amount', 'money'), cStatus] }),

  /* ---------- Purchases ---------- */
  'purchase-orders': itemDoc({ title: 'Purchase orders', one: 'purchase order', path: '/purchases/orders', prefix: 'PO', buying: true, convert: ['good-receivings', 'purchase-invoices'],
    fields: [vend, no, day, due('Receipt date', 7), reference, subject], columns: [cNo, cDate, cContact('Vendor'), cRef, col('dueDate', 'Receipt date', 'date'), ...amounts, cStatus] }),
  'good-receivings': itemDoc({ title: 'Good receivings', one: 'good receiving', path: '/purchases/receipts', prefix: 'GR', buying: true, qtyOnly: true, blocks: ['lines', 'comments', 'attachments'], convert: ['purchase-invoices'],
    fields: [vend, no, day, wh, reference, subject], columns: [cNo, cDate, cContact('Vendor'), cRef, col('warehouseName', 'Warehouse'), cStatus] }),
  'purchase-invoices': itemDoc({ title: 'Purchase invoices', one: 'purchase invoice', path: '/purchases/invoices', prefix: 'PI', buying: true, side: 'C', party: 'vendor', payDir: 'out', convert: ['purchase-returns'], blocks: ['lines', 'comments', 'attachments', 'totals', 'payments'], payTitle: 'Pay now',
    fields: [vend, no, day, due(), reference, subject], columns: [cNo, cDate, cContact('Vendor'), cRef, col('dueDate', 'Due date', 'date'), col('net', 'Net amount', 'money'), col('balance', 'Balance', 'money'), cStatus] }),
  'import-invoices': itemDoc({ title: 'Import invoices', one: 'import invoice', path: '/purchases/import-invoices', prefix: 'II', buying: true, side: 'C', party: 'vendor', landed: true, blocks: ['lines', 'expenses', 'comments', 'attachments', 'totals'],
    fields: [vend, no, day, due(), reference, subject], columns: [cNo, cDate, cContact('Vendor'), cRef, col('dueDate', 'Due date', 'date'), col('net', 'Net amount', 'money'), col('balance', 'Balance', 'money'), cStatus] }),
  'purchase-returns': itemDoc({ title: 'Purchase returns', one: 'purchase return', path: '/purchases/returns', prefix: 'PR', buying: true, side: 'D', party: 'vendor', blocks: ['lines', 'comments', 'attachments', 'totals', 'allocations'],
    fields: [vend, no, day, reference, subject], columns: [cNo, cDate, cContact('Vendor'), cRef, ...amounts, col('balance', 'Unadjusted', 'money'), cStatus] }),
  'vendor-payments': doc({ title: 'Payments made', one: 'payment', path: '/purchases/payments', prefix: 'PY', side: 'D', party: 'vendor', payDir: 'out', payDoc: true, blocks: ['payments', 'adjustments', 'comments', 'attachments', 'allocations'],
    fields: [vend, no, day, reference], columns: [cNo, cDate, cContact('Vendor'), cRef, col('total', 'Total amount', 'money'), col('balance', 'Unadjusted amount', 'money'), cStatus] }),
  'vendor-refunds': doc({ title: 'Vendor refunds', one: 'vendor refund', path: '/purchases/refunds', prefix: 'VR', side: 'C', party: 'vendor', payDir: 'in', payDoc: true, blocks: ['payments', 'adjustments', 'comments', 'attachments', 'allocations'],
    fields: [vend, no, day, reference], columns: [cNo, cDate, cContact('Vendor'), cRef, col('total', 'Total amount', 'money'), col('balance', 'Unadjusted amount', 'money'), cStatus] }),
  'vendor-settlements': doc({ title: 'Vendor settlements', one: 'vendor settlement', path: '/purchases/settlements', prefix: 'VS', party: 'vendor', settle: ['Paid', 'Payables'], blocks: ['settle', 'comments'],
    fields: [vend, no, day], columns: [cNo, cDate, cContact('Vendor'), col('total', 'Total amount', 'money'), cStatus] }),
  'bills-inbox': { title: 'Bills inbox', one: 'bill', path: '/purchases/bills-inbox', kind: 'record', custom: true, fields: [], columns: [col('file', 'File'), col('uploaded', 'Uploaded', 'date'), cStatus] },

  /* ---------- POS ---------- */
  'cash-registers': { title: 'Checkout counters', one: 'checkout counter', path: '/pos-manager/counters', kind: 'record',
    fields: [radio('mode', 'Type', ['Basic', 'Checkout']), text('name', 'Checkout counter name', { ...req, span: 2 }), wh, ref('accountId', 'Cash account', 'cash-accounts', { ...req, default: '111-00010' }), pick('searchBy', 'POS search', ['Product', 'Sales order'])],
    columns: [col('name', 'Name', 'link'), col('accountName', 'Cash account'), col('warehouseName', 'Warehouse'), cStatus] },
  'barcode-templates': { title: 'Barcode templates', one: 'barcode template', path: '/pos-manager/barcodes', kind: 'record', custom: true, fields: [text('name', 'Name', req)], columns: [col('name', 'Name', 'link'), col('pageWidth', 'Width', 'num'), col('pageHeight', 'Height', 'num'), col('unit', 'Unit')] },
  'pos-sessions': { title: 'Daily summary', one: 'session', path: '/pos-manager/daily-summary', kind: 'record', readOnly: true, fields: [ref('counterId', 'Counter', 'cash-registers')],
    columns: [cDate, col('counterName', 'Counter'), col('startTime', 'Start'), col('endTime', 'End'), col('opening', 'Opening cash', 'money'), col('sales', 'Sales', 'money'), col('cash', 'Cash', 'money'), col('card', 'Card', 'money'), col('bank', 'Bank transfer', 'money'), col('credit', 'Credit', 'money'), col('closing', 'Closing cash', 'money'), cStatus] },

  /* ---------- Accounts ---------- */
  expenses: doc({ title: 'Expenses', one: 'expense', path: '/accounts/expenses', prefix: 'E', blocks: ['accountLines', 'comments', 'attachments'],
    fields: [ref('payFromId', 'Pay from', 'cash-accounts', { ...req, default: '111-00010' }), no, day, ref('contactId', 'Contact', 'contacts'), reference], columns: [cNo, cDate, cRef, cContact('Contact'), col('payFromName', 'Pay from'), col('comments', 'Comments'), col('total', 'Net amount', 'money'), cStatus] }),
  'journal-entries': doc({ title: 'Journal entries', one: 'journal entry', path: '/accounts/entries', prefix: 'JE', blocks: ['journal', 'comments', 'attachments'],
    fields: [no, day, reference], columns: [cNo, cDate, col('comments', 'Memo'), cRef, col('total', 'Amount', 'money'), cStatus] }),
  accounts: { title: 'Chart of accounts', one: 'account', path: '/accounts/chart-of-accounts', kind: 'record', custom: true,
    fields: [ref('groupId', 'Parent account', 'account-groups', req), text('code', 'Account code', req), text('name', 'Account name', req), radio('nature', 'Account group', ['Transactional', 'Control']),
      text('bankName', 'Bank name', { bank: true }), text('branch', 'Branch name', { bank: true }), text('accountTitle', 'Bank account title', { bank: true }), text('accountNumber', 'Bank account number', { bank: true }), text('iban', 'IBAN', { bank: true }), check('creditCard', 'Use as a credit card account', { bank: true }), area('description', 'Description', { span: 4 })],
    columns: [col('code', 'Code', 'link'), col('name', 'Name'), col('systemName', 'System name'), col('balance', 'Balance', 'money')] },
  'bank-accounts': { title: 'Bank accounts', one: 'bank account', path: '/accounts/bank-accounts', formPath: '/accounts/chart-of-accounts', newQuery: '?group=112', kind: 'record', fields: [],
    columns: [col('bankName', 'Bank name', 'link'), col('branch', 'Branch name'), col('accountTitle', 'Account title'), col('accountNumber', 'Account number'), col('iban', 'IBAN'), col('balance', 'Balance', 'money')] },
  'bank-deposits': doc({ title: 'Bank deposits', one: 'bank deposit', path: '/accounts/deposits', prefix: 'BD', blocks: ['undeposited', 'accountLines', 'comments', 'attachments'], optionalLines: true,
    fields: [ref('bankId', 'Bank account', 'bank-accounts', req), no, day, text('depositNo', 'Deposit number')], columns: [cNo, cDate, col('bankName', 'Bank account'), col('depositNo', 'Deposit no.'), col('total', 'Total amount', 'money'), cStatus] }),
  'credit-notes': doc({ title: 'Credit notes', one: 'credit note', path: '/accounts/credit-notes', prefix: 'CN', side: 'C', note: true, blocks: ['comments', 'attachments', 'allocations'],
    fields: [anyone, no, day, reference, ref('accountId', 'Account', 'accounts', req), number('amount', 'Amount (PKR)', req)], columns: [cNo, cDate, cRef, cContact('Contact'), col('accountName', 'Account'), col('total', 'Amount', 'money'), col('balance', 'Unadjusted amount', 'money'), cStatus] }),
  'debit-notes': doc({ title: 'Debit notes', one: 'debit note', path: '/accounts/debit-notes', prefix: 'DN', side: 'D', note: true, blocks: ['comments', 'attachments', 'allocations'],
    fields: [anyone, no, day, reference, ref('accountId', 'Account', 'accounts', req), number('amount', 'Amount (PKR)', req)], columns: [cNo, cDate, cRef, cContact('Contact'), col('accountName', 'Account'), col('total', 'Amount', 'money'), col('balance', 'Unadjusted amount', 'money'), cStatus] }),
  'funds-transfers': doc({ title: 'Funds transfer', one: 'funds transfer', path: '/accounts/funds-transfer', prefix: 'FT', blocks: ['comments', 'attachments'],
    fields: [no, day, reference, ref('fromId', 'From account', 'cash-accounts', req), ref('toId', 'To account', 'cash-accounts', req), number('amount', 'Amount (PKR)', req)], columns: [cNo, cDate, cRef, col('fromName', 'From account'), col('toName', 'To account'), col('total', 'Amount', 'money'), cStatus] }),
  'other-collections': doc({ title: 'Other collections', one: 'other collection', path: '/accounts/other-collections', prefix: 'OC', payDir: 'in', payDoc: true, blocks: ['payments', 'comments', 'attachments'],
    fields: [ref('contactId', 'Other contact', 'other-contacts', req), ref('accountId', 'Account', 'accounts', req), no, day, reference], columns: [cNo, cDate, cRef, cContact('Other contact'), col('accountName', 'Account'), col('total', 'Total amount', 'money'), cStatus] }),
  'other-payments': doc({ title: 'Other payments', one: 'other payment', path: '/accounts/other-payments', prefix: 'OP', payDir: 'out', payDoc: true, blocks: ['payments', 'comments', 'attachments'],
    fields: [ref('contactId', 'Other contact', 'other-contacts', req), ref('accountId', 'Account', 'accounts', req), no, day, reference], columns: [cNo, cDate, cRef, cContact('Other contact'), col('accountName', 'Account'), col('total', 'Total amount', 'money'), cStatus] }),
  instruments: { title: 'Instruments', one: 'instrument', path: '/accounts/instruments', kind: 'record', readOnly: true, fields: [], columns: [col('mode', 'Payment mode'), col('bankName', 'Bank name'), col('instrumentNo', 'Instrument no.'), col('date', 'Instrument date', 'date'), col('contactName', 'Contact'), col('amount', 'Amount', 'money'), cStatus] },
  'other-settlements': doc({ title: 'Other contact settlements', one: 'contact settlement', path: '/accounts/other-settlements', prefix: 'OCS', settle: ['Receivables', 'Received'], blocks: ['settle', 'comments'],
    fields: [ref('contactId', 'Contact', 'other-contacts', req), no, day], columns: [cNo, cDate, cContact('Contact'), col('total', 'Total amount', 'money'), cStatus] }),
  reconciliations: { title: 'Bank reconciliation', one: 'reconciliation', path: '/accounts/bank-reconciliation', kind: 'record', custom: true, fields: [ref('bankId', 'Bank account', 'bank-accounts')], columns: [] },

  /* ---------- Inventory ---------- */
  'stock-movements': itemDoc({ title: 'Stock movements', one: 'stock movement', path: '/inventory/stock-movements', prefix: 'SM', qtyOnly: true, blocks: ['lines', 'comments', 'attachments'],
    fields: [ref('fromId', 'From warehouse', 'warehouses', { ...req, default: 'wh1' }), ref('toId', 'To warehouse', 'warehouses', req), no, day, reference], columns: [cNo, cDate, cRef, col('fromName', 'From warehouse'), col('toName', 'To warehouse'), cStatus] }),
  'stock-adjustments': itemDoc({ title: 'Stock adjustments', one: 'stock adjustment', path: '/inventory/stock-adjustments', prefix: 'SA', costOnly: true, buying: true, blocks: ['lines', 'comments', 'attachments'], extra: ['/setup/adjustment-types/new', 'Add adjustment type'],
    fields: [ref('typeId', 'Adjustment type', 'adjustment-types', req), no, day, wh, reference], columns: [cNo, cDate, col('typeName', 'Adjustment type'), cRef, col('net', 'Net amount', 'money'), cStatus] }),
  'stock-audits': doc({ title: 'Stock audits', one: 'stock audit', addText: 'Start audit', path: '/inventory/stock-audits', prefix: 'AU', blocks: ['audit', 'comments'],
    fields: [wh, no, day], columns: [cNo, cDate, col('warehouseName', 'Warehouse'), col('products', 'No. of products', 'num'), cStatus] }),
  valuations: { title: 'Scheduled valuations', one: 'valuation', path: '/inventory/valuations', kind: 'record', runNow: 'Run valuation now', readOnly: true, fields: [], columns: [cDate, col('narration', 'Narration'), col('products', 'Products', 'num'), col('value', 'Stock value', 'money'), cStatus] },

  /* ---------- Manufacturing ---------- */
  'job-orders': doc({ title: 'Job orders', one: 'job order', path: '/manufacturing/job-orders', prefix: 'JO', blocks: ['inputs', 'expenses', 'outputs', 'comments', 'attachments'],
    fields: [ref('productId', 'Product to assemble', 'products', req), no, day, due('Due date', 7), number('quantity', 'Quantity to produce', req), wh, reference], columns: [cNo, cDate, cRef, col('productName', 'Assembly product'), col('dueDate', 'Due date', 'date'), col('quantity', 'Quantity', 'num'), cStatus] }),
  disassemblings: doc({ title: 'Disassemblings', one: 'disassembling', path: '/manufacturing/disassemblings', prefix: 'DS', blocks: ['inputs', 'expenses', 'outputs', 'comments'],
    fields: [ref('productId', 'Product to disassemble', 'products', req), no, day, number('quantity', 'Quantity to disassemble', req), wh, reference], columns: [cNo, cDate, cRef, col('productName', 'Assembly product'), col('quantity', 'Quantity', 'num'), cStatus] }),

  /* ---------- Setup: lists ---------- */
  customers: contact('Customers', 'customer', 'customers', [ref('salesPersonId', 'Sales person', 'sales-persons'), ref('priceLevelId', 'Price level', 'price-levels'), number('creditLimit', 'Credit limit')]),
  vendors: contact('Vendors', 'vendor', 'vendors'),
  'other-contacts': contact('Other contacts', 'other contact', 'other-contacts'),
  prospects: contact('Prospects', 'prospect', 'prospects'),
  products: setup('products', 'Products', 'product', [text('name', 'Product name', { ...req, span: 2 }), text('sku', 'SKU', req), text('barcode', 'Barcode'), ref('categoryId', 'Category', 'product-categories'), ref('brandId', 'Brand', 'brands'), text('unit', 'Unit', { default: 'Pcs' }), pick('type', 'Type', ['Inventory', 'Service', 'Assembly']), number('cost', 'Purchase price'), number('price', 'Sale price', req), number('openingStock', 'Opening stock'), number('minStock', 'Minimum stock')],
    [col('name', 'Name', 'link'), col('sku', 'SKU'), col('categoryName', 'Category'), col('brandName', 'Brand'), col('cost', 'Purchase price', 'money'), col('price', 'Sale price', 'money'), col('stock', 'In stock', 'num')]),
  'sales-persons': setup('sales-persons', 'Sales persons', 'sales person', [text('name', 'Name', req), text('phone', 'Phone'), number('commission', 'Commission %'), ref('teamId', 'Team', 'teams')]),
  teams: setup('teams', 'Teams', 'team', [text('name', 'Name', req), text('lead', 'Team lead')]),
  users: setup('users', 'Users', 'user', [text('name', 'Name', req), text('email', 'Email', req), pick('role', 'Role', ['Owner', 'Accountant', 'Sales', 'Cashier', 'Viewer'], req)]),
  couriers: setup('couriers', 'Couriers', 'courier', [text('name', 'Name', req), text('phone', 'Phone'), text('trackingUrl', 'Tracking link')]),
  ...Object.fromEntries([['customer-categories', 'Customer categories', 'customer category'], ['vendor-categories', 'Vendor categories', 'vendor category'], ['other-contact-categories', 'Other contact categories', 'contact category'], ['product-categories', 'Product categories', 'product category'], ['brands', 'Brands', 'brand'],
    ['consignments', 'Consignments', 'consignment'], ['tags', 'Tags', 'tag'], ['departments', 'Departments', 'department'], ['designations', 'Designations', 'designation'], ['ticket-tags', 'Ticket tags', 'ticket tag'], ['event-tags', 'Event tags', 'event tag'], ['ticket-statuses', 'Ticket statuses', 'ticket status'],
    ['industries', 'Industries', 'industry'], ['projects', 'Projects', 'project'], ['lead-sources', 'Lead sources', 'lead source'], ['lead-statuses', 'Lead statuses', 'lead status'], ['event-types', 'Event types', 'event type'], ['event-statuses', 'Event statuses', 'event status']]
    .map(([k, t, o]) => [k, setup(k, t, o, [text('name', 'Name', { ...req, span: 2 }), text('description', 'Description', { span: 2 })])])),
  taxes: setup('taxes', 'Taxes', 'tax', [text('name', 'Name', req), number('rate', 'Rate %', req), ref('accountId', 'Account', 'accounts')]),
  warehouses: setup('warehouses', 'Warehouses', 'warehouse', [text('name', 'Name', req), text('address', 'Address', { span: 2 }), text('phone', 'Phone')]),
  'adjustment-types': setup('adjustment-types', 'Adjustment types', 'adjustment type', [text('name', 'Name', req), ref('accountId', 'Account', 'accounts', req), radio('direction', 'Inventory', ['Add', 'Subtract']), text('description', 'Description', { span: 2 })]),
  'custom-fields': setup('custom-fields', 'Custom fields', 'custom field', [text('name', 'Field label', req), pick('appliesTo', 'Show on', [['sales-invoices', 'Sales invoice'], ['sales-orders', 'Sales order'], ['purchase-invoices', 'Purchase invoice'], ['customers', 'Customer'], ['products', 'Product'], ['leads', 'Lead']], req), pick('inputType', 'Input type', ['Text', 'Number', 'Date'])]),
  'price-levels': setup('price-levels', 'Price levels', 'price level', [text('name', 'Name', req), number('percent', 'Change on sale price %', { ...req, hint: 'Use a minus sign for a discount, for example -5' })]),
  'sales-targets': setup('sales-targets', 'Targets and commissions', 'target', [ref('salesPersonId', 'Sales person', 'sales-persons', req), text('month', 'Month (YYYY-MM)', req), number('target', 'Sales target', req), number('commission', 'Commission %')]),
  employees: setup('employees', 'Employees', 'employee', [text('name', 'Name', req), text('phone', 'Phone'), ref('departmentId', 'Department', 'departments'), ref('designationId', 'Designation', 'designations'), date('joined', 'Joining date'), number('salary', 'Monthly salary')]),
};

function contact(title, one, key, more = []) {
  const cat = { customers: 'customer-categories', vendors: 'vendor-categories', 'other-contacts': 'other-contact-categories' }[key];
  return setup(key, title, one, [text('name', 'Name', { ...req, span: 2 }), text('phone', 'Phone'), text('email', 'Email'), text('city', 'City'), text('address', 'Address', { span: 2 }), text('ntn', 'NTN / CNIC'), ...(cat ? [ref('categoryId', 'Category', cat)] : []), ...more, ...(key === 'prospects' ? [] : [number('openingBalance', 'Opening balance')])],
    [col('name', 'Name', 'link'), col('phone', 'Phone'), col('city', 'City'), ...(cat ? [col('categoryName', 'Category')] : []), ...(key === 'prospects' ? [col('email', 'Email')] : [col('balance', 'Balance', 'money')])]);
}
function setup(key, title, one, fields, columns) {
  return { title, one, path: `/setup/${key}`, kind: 'record', setup: true, fields,
    columns: columns || fields.map((x, i) => col(x.type === 'ref' ? x.name.replace(/Id$/, 'Name') : x.name, x.label, i === 0 && x.type !== 'ref' ? 'link' : x.type === 'number' ? 'num' : 'text')) };
}
for (const [key, r] of Object.entries(RESOURCES)) { r.key = key; r.endpoint = `/${key}`; }

export const SALES_FLOW = ['Draft', 'Approved', 'Void'];
export const PAY_MODES = ['Cash', 'Cheque', 'Bank transfer', 'Card'];
export const emptyLine = () => ({ productId: '', qty: '', price: '', disc: '', discType: 'percent' });
