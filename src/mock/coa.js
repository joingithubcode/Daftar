const a = (groupId, rows) => rows.map(([code, name, systemName = '']) => ({ id: code, code, name, systemName, groupId, nature: 'Transactional' }));

export const ACCOUNT_GROUPS = [
  { id: '110', name: 'Current Assets', type: 'Assets' }, { id: '111', name: 'Cash', type: 'Assets' }, { id: '112', name: 'Bank', type: 'Assets' }, { id: '113', name: 'Inventory', type: 'Assets' },
  { id: '120', name: 'Non Current Assets', type: 'Assets' }, { id: '121', name: 'Fixed Assets', type: 'Assets' },
  { id: '201', name: 'Equity', type: 'Equity' },
  { id: '301', name: 'Direct Costs', type: 'Expenses' }, { id: '302', name: 'Depreciation', type: 'Expenses' }, { id: '303', name: 'Expense', type: 'Expenses' }, { id: '304', name: 'Other Expense', type: 'Expenses' },
  { id: '401', name: 'Current Liability', type: 'Liabilities' }, { id: '402', name: 'Long Term Liability', type: 'Liabilities' },
  { id: '501', name: 'Revenue', type: 'Revenue' }, { id: '502', name: 'Other Income', type: 'Revenue' },
];
const expense = ['Bank Revaluations', ['Exchange Gain or Loss', 'ExchangeGainOrLoss'], 'Advertising', 'Bank Fees', 'Cleaning', 'Consulting & Accounting', 'Depreciation', 'Entertainment', 'Freight & Courier', ['General Expenses', 'DefaultExpense'], ['Discounts Given', 'DiscountsGiven'], ['Discounts Received', 'DiscountsTaken'], 'Income Tax Expense', 'Insurance', 'Legal expenses', 'Light, Power, Heating', 'Motor Vehicle Expenses', 'Office Expenses', 'Printing & Stationery', 'Rent', 'Repairs and Maintenance', 'Subscriptions', 'Provident Fund', 'Telephone & Internet', 'Travel - International', 'Travel - National', 'Wages and Salaries', ['Lost or Theft', 'LostOrTheft'], ['Expire', 'Expire'], ['Break', 'Break'], ['Production Waste', 'ProductionWaste'], ['Stock Count Shortage', 'StockCountShortage'], ['Rounding', 'Rounding'], ['Shipping Charges', 'ShippingCharges'], ['Cash Short / Excess', 'CashShortOrExcess']];
const liability = [['Accounts Payable', 'AccountsPayable'], ['Shipping Payable', 'ShippingPayable'], 'Historical Adjustment', ['Sales Tax', 'DefaultTaxIn'], 'Tracking Transfers', 'Unpaid Expense Claims', 'Wages Payable', 'Employee Tax Payable', 'Income Tax Payable', 'Owner A Drawings', 'Owner A Funds Introduced', 'Provident Fund Payable', 'EOBI Payable', 'Social Security Payable', 'Suspense', ['WHT on Sales', 'DefaultWHTTaxIn']];
const run = (prefix, start, list) => list.map((x, i) => [`${prefix}-${String(start + i).padStart(5, '0')}`, ...[].concat(x)]);

export const COA = [
  ...a('110', run('110', 55, [['Accounts Receivable', 'AccountsReceivable'], ['Undeposited Funds', 'UndepositedFunds'], 'Prepayments', ['Prepaid Sales Tax', 'DefaultTaxOut'], ['WHT on Purchase', 'DefaultWHTTaxOut'], 'Employee Loans and Advances'])),
  ...a('111', [['111-00010', 'Cash In Hand', 'Cash']]),
  ...a('113', [['113-00010', 'Inventory', 'DefaultInventory']]),
  ...a('120', [['120-00010', 'Loan']]),
  ...a('121', run('121', 37, ['Computer Equipment', 'Less Accumulated Depreciation on Computer Equipment', 'Less Accumulated Depreciation on Office Equipment', 'Office Equipment'])),
  ...a('201', run('201', 37, [['Current Earnings', 'CurrentEarnings'], ['Retained Earnings', 'RetainedEarnings'], "Owner's Share Capital", ['Opening Balance Equity', 'OpeningBalanceEquity']])),
  ...a('301', [['301-00010', 'Cost of Goods Sold', 'DefaultCostOfGoodSold']]),
  ...a('303', run('303', 316, expense)),
  ...a('401', run('401', 145, liability)),
  ...a('402', [['402-00010', 'Gratuity Provision']]),
  ...a('501', [['501-00028', 'Other Revenue'], ['501-00029', 'Sales', 'DefaultSales'], ['501-00030', 'Sales Return', 'SalesReturn']]),
  ...a('502', [['502-00010', 'Stock Count Excess', 'StockCountExcess']]),
];
export const ACC = { AR: '110-00055', UNDEPOSITED: '110-00056', TAX_OUT: '110-00058', CASH: '111-00010', INVENTORY: '113-00010', AP: '401-00145', SALES: '501-00029', RETURNS: '501-00030', COGS: '301-00010', OPENING: '201-00040', SHORTAGE: '303-00347', EXCESS: '502-00010' };
