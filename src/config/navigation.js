import { House, LayoutDashboard, Users, ChartNoAxesColumn, ShoppingCart, MonitorSmartphone, Landmark, Boxes, Factory, FileChartColumn, Map, Download, Gift } from 'lucide-react';

const r = (label, to) => ({ label, to });
export const NAV = [
  { label: 'Home', to: '/', icon: House },
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'CRM', icon: Users, items: [r('Tickets', '/crm/tickets'), r('Leads', '/crm/leads'), r('Lead desk', '/crm/desk/my-day'), r('Events', '/crm/events'), r('Calls', '/crm/calls')] },
  { label: 'Sales', icon: ChartNoAxesColumn, items: [r('Quotations', '/sales/quotations'), r('Orders', '/sales/orders'), r('Deliveries', '/sales/deliveries'), r('Invoices', '/sales/invoices'), r('Recurring invoices', '/sales/recurring-invoices'), r('Returns', '/sales/returns'), r('Receive payment', '/sales/payments'), r('Refunds', '/sales/refunds'), r('Settlements', '/sales/settlements')] },
  { label: 'Purchases', icon: ShoppingCart, items: [r('Orders', '/purchases/orders'), r('Good receiving', '/purchases/receipts'), r('Invoices', '/purchases/invoices'), r('Import invoices', '/purchases/import-invoices'), r('Bills inbox', '/purchases/bills-inbox'), r('Returns', '/purchases/returns'), r('Make payment', '/purchases/payments'), r('Refunds', '/purchases/refunds'), r('Settlements', '/purchases/settlements')] },
  { label: 'POS', icon: MonitorSmartphone, items: [r('Checkout counters', '/pos-manager/counters'), r('Open POS', '/pos'), r('POS offline', '/pos-manager/offline'), r('Barcode templates', '/pos-manager/barcodes'), r('Daily summary', '/pos-manager/daily-summary')] },
  { label: 'Accounts', icon: Landmark, items: [r('Expenses', '/accounts/expenses'), r('Journal entries', '/accounts/entries'), r('Chart of accounts', '/accounts/chart-of-accounts'), r('Bank accounts', '/accounts/bank-accounts'), r('Bank deposits', '/accounts/deposits'), r('Bank reconciliation', '/accounts/bank-reconciliation'), r('Credit notes', '/accounts/credit-notes'), r('Debit notes', '/accounts/debit-notes'), r('Funds transfer', '/accounts/funds-transfer'), r('Other collections', '/accounts/other-collections'), r('Other payments', '/accounts/other-payments'), r('Instruments', '/accounts/instruments'), r('Other settlements', '/accounts/other-settlements')] },
  { label: 'Inventory', icon: Boxes, items: [r('Products', '/setup/products'), r('Stock movement', '/inventory/stock-movements'), r('Stock adjustment', '/inventory/stock-adjustments'), r('Stock audit', '/inventory/stock-audits'), r('Scheduled valuation', '/inventory/valuations')] },
  { label: 'Manufacturing', icon: Factory, items: [r('Job orders', '/manufacturing/job-orders'), r('Disassembling', '/manufacturing/disassemblings')] },
  { label: 'Reports', to: '/reports', icon: FileChartColumn },
  { label: 'Weekly route', to: '/weekly-route', icon: Map },
  { label: 'Downloads', to: '/downloads', icon: Download },
  { label: 'Refer and earn', to: '/refer', icon: Gift },
];
export const CREATE = [r('Sales quotation', '/sales/quotations/new'), r('Sales invoice', '/sales/invoices/new'), r('Receive payment', '/sales/payments/new'), r('Purchase order', '/purchases/orders/new'), r('Good receiving note', '/purchases/receipts/new'), r('Purchase invoice', '/purchases/invoices/new'), r('Make payment', '/purchases/payments/new'), r('Expense', '/accounts/expenses/new'), r('Job order', '/manufacturing/job-orders/new'), r('POS sale', '/pos')];
const s = (label, key) => r(label, `/setup/${key}`);
export const SETUP = [
  { label: 'Lists', items: [s('Customers', 'customers'), s('Vendors', 'vendors'), s('Products', 'products'), s('Sales persons', 'sales-persons'), s('Teams', 'teams'), s('Users', 'users'), s('Other contacts', 'other-contacts'), s('Prospects', 'prospects'), s('Couriers', 'couriers'), s('Customer portal', 'customer-portal')] },
  { label: 'Categories', items: [s('Customer categories', 'customer-categories'), s('Other contact categories', 'other-contact-categories'), s('Vendor categories', 'vendor-categories'), s('Product categories', 'product-categories'), s('Brands', 'brands')] },
  { label: 'General', items: [s('Taxes', 'taxes'), s('Warehouses', 'warehouses'), s('Adjustment types', 'adjustment-types'), s('Consignments', 'consignments'), s('Custom fields', 'custom-fields'), s('Tags', 'tags'), s('Import data', 'import'), s('Price levels', 'price-levels'), s('Targets and commissions', 'sales-targets')] },
  { label: 'Payroll', items: [s('Employees', 'employees'), s('Departments', 'departments'), s('Designations', 'designations')] },
  { label: 'CRM', items: [s('Ticket tags', 'ticket-tags'), s('Event tags', 'event-tags'), s('Ticket statuses', 'ticket-statuses'), s('Industries', 'industries'), s('Projects', 'projects'), s('Lead sources', 'lead-sources'), s('Lead statuses', 'lead-statuses'), s('Event types', 'event-types'), s('Event statuses', 'event-statuses'), s('Pricing calculator', 'pricing-calculator')] },
];
