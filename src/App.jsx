import { lazy } from 'react';
import { createBrowserRouter, createMemoryRouter, Navigate, RouterProvider, useRouteError } from 'react-router-dom';
import { RESOURCES } from './config/resources.js';
import Shell from './layout/Shell.jsx';
import { CompanyProvider } from './layout/company.jsx';
import { Btn, Empty, UiProvider } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ListPage from './pages/ListPage.jsx';
import FormPage from './pages/FormPage.jsx';
import ViewPage from './pages/ViewPage.jsx';
import * as M from './pages/Misc.jsx';

const pick = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })));
const accounts = () => import('./pages/Accounts.jsx'), rec = () => import('./pages/Reconcile.jsx'), reports = () => import('./pages/Reports.jsx');
const Coa = pick(accounts, 'ChartOfAccounts'), AccountForm = pick(accounts, 'AccountForm'), Recs = pick(rec, 'Reconciliations'), RecImport = pick(rec, 'ReconcileImport'), RecMatch = pick(rec, 'ReconcileMatch'), RecSettings = pick(rec, 'ReconcileSettings'), Reports = pick(reports, 'Reports'), ReportView = pick(reports, 'ReportView');
const LeadDesk = lazy(() => import('./pages/LeadDesk.jsx')), Pos = lazy(() => import('./pages/Pos.jsx')), Barcode = lazy(() => import('./pages/Barcode.jsx')), Bulk = lazy(() => import('./pages/BulkReceive.jsx'));

function Broken() { const e = useRouteError(); console.error(e); return <div className="card"><Empty title={e?.status === 404 ? 'This page does not exist' : 'This page stopped working'} action={<Btn primary onClick={() => window.location.assign('/')}>Go to home</Btn>}>{e?.status === 404 ? '' : 'Reload the page. If it happens again, note what you did just before.'}</Empty></div>; }

/** Har resource ke list, new, edit aur view routes config se bante hain. */
const CUSTOM = ['accounts', 'reconciliations', 'bills-inbox'];
const crud = Object.values(RESOURCES).filter((r) => !CUSTOM.includes(r.key)).flatMap((r) => {
  const p = r.path.slice(1), list = [{ path: p, element: <ListPage key={r.key} r={r} /> }];
  if (r.readOnly || r.formPath) return list;
  if (r.key === 'barcode-templates') return [...list, { path: `${p}/new`, element: <Barcode key="new" /> }, { path: `${p}/:id`, element: <Barcode /> }];
  const isDoc = r.kind === 'document';
  return [...list, { path: `${p}/new`, element: <FormPage key={r.key} r={r} /> }, { path: `${p}/:id`, element: isDoc ? <ViewPage key={r.key} r={r} /> : <FormPage key={r.key} r={r} /> }, ...(isDoc ? [{ path: `${p}/:id/edit`, element: <FormPage key={r.key} r={r} /> }] : [])];
});
const at = (path, element) => ({ path, element });
const routes = [{ errorElement: <Broken />, children: [at('login', <M.Login />), at('pos', <Pos />), { element: <Shell />, children: [{ errorElement: <Broken />, children: [
  { index: true, element: <Home /> }, at('dashboard', <Dashboard />), at('crm/desk', <Navigate to="/crm/desk/my-day" replace />), at('crm/desk/:tab', <LeadDesk />), at('sales/payments/bulk', <Bulk />),
  at('accounts/chart-of-accounts', <Coa />), at('accounts/chart-of-accounts/new', <AccountForm key="new" />), at('accounts/chart-of-accounts/:id', <AccountForm />), at('accounts/bank-reconciliation', <Recs />), at('accounts/bank-reconciliation/import', <RecImport />), at('accounts/bank-reconciliation/settings', <RecSettings />), at('accounts/bank-reconciliation/:id', <RecMatch />),
  at('purchases/bills-inbox', <M.BillsInbox />), at('pos-manager/offline', <M.PosOffline />), at('reports', <Reports />), at('reports/:key', <ReportViewKeyed />), at('weekly-route', <M.WeeklyRoute />), at('downloads', <M.Downloads />), at('refer', <M.Refer />), at('setup/import', <M.ImportData />), at('setup/pricing-calculator', <M.PricingCalculator />), at('setup/customer-portal', <M.CustomerPortal />),
  at('settings/company', <M.CompanySettings />), at('settings/profile', <M.Profile />), at('settings/security', <M.Security />), at('settings/subscription', <M.Subscription />), at('whats-new', <M.WhatsNew />), at('support', <M.Support />),
  ...crud, at('*', <div className="card"><Empty title="This page does not exist" action={<Btn primary to="/">Go to home</Btn>} /></div>)] }] }] }];
function ReportViewKeyed() { return <ReportView />; }
export const router = import.meta.env.MODE === 'preview' ? createMemoryRouter(routes) : createBrowserRouter(routes);
export default function App() { return <UiProvider><CompanyProvider><RouterProvider router={router} /></CompanyProvider></UiProvider>; }
