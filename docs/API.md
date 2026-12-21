# API contract

Base URL `VITE_API_URL` hai. Sab JSON hai. Token `Authorization: Bearer <token>` header mein aata hai.

Working reference: `src/mock/server.js` (endpoints aur rules) aur `src/mock/ledger.js` (double entry). Backend ko yehi jawab dene hain.

## Auth

| Method | Path | Body | Jawab |
|---|---|---|---|
| POST | `/auth/login` | `{ email, password }` | `{ token, user: { name, email, role } }` |
| GET | `/auth/me` | | `{ name, email, role }` |

401 par app user ko login page par bhej deti hai.

## Har resource

`:key` wohi hai jo `src/config/resources.js` mein hai, jaise `sales-invoices`, `customers`, `products`.

| Method | Path | Kaam |
|---|---|---|
| GET | `/:key` | List. Query: `page, pageSize, search, sort, dir, status, from, to, min, max, showVoid` aur koi bhi field, jaise `contactId` |
| GET | `/:key/next-number` | `{ number: "SI-000186" }` |
| GET | `/:key/:id` | Ek record |
| POST | `/:key` | Naya record. `status: "Approved"` ho to usi waqt approve |
| PUT | `/:key/:id` | Update (sirf draft, ya setup records). Adhe fields bhi aa sakte hain |
| POST | `/:key/:id/approve` | Approve |
| POST | `/:key/:id/void` | Void |
| DELETE | `/:key/:id` | Delete (sirf draft, ya jo kahin istemal na ho) |

List ka jawab:

```json
{ "items": [], "total": 185, "sums": { "net": 0, "balance": 0 } }
```

Har `xxxId` ke sath `xxxName` bhi bhejein, jaise `contactId` aur `contactName`. Documents mein `gross, net, total, balance` server nikale. Customers aur vendors mein `balance`, products mein `stock, avgCost, byWh` (warehouse id se quantity).

Sirf parhne wali lists: `contacts` (customers + vendors + other contacts), `cash-accounts`, `bank-accounts`, `account-groups`, `instruments`.

## Document

```json
{
  "number": "SI-000186", "contactId": "cu2", "date": "2026-12-21", "dueDate": "2027-01-05", "status": "Draft",
  "lines": [{ "productId": "p3", "qty": 2, "price": 550, "disc": 5, "discType": "percent" }],
  "discount": 100, "discountType": "flat",
  "payments": [{ "mode": "Cash", "accountId": "111-00010", "amount": 500 }],
  "adjustments": [{ "accountId": "110-00059", "amount": 20 }],
  "allocations": [{ "docId": "sales-invoices-12", "amount": 300 }],
  "comments": "", "attachments": [{ "name": "bill.pdf", "size": 20480 }], "custom": {}
}
```

Kuch documents ke apne hissay: `accountLines` (expenses, deposits), `journal` (journal entries), `expenses` (import, job orders), `inputs` aur `outputs` (manufacturing), `audit` (stock audits), `receipts` (bank deposits). Settlements mein har allocation par `side: "D" | "C"` hota hai.

## Baqi endpoints

| Method | Path | Kaam |
|---|---|---|
| GET | `/dashboard?period=month` | Dashboard. Shakal `dashboard()` mein dekhein |
| GET | `/reports/:key?from&to&pick` | `{ columns: [{ key, label, type }], rows: [] }` |
| GET | `/open-documents?contactId&exclude` | Khuli invoices, payments aur credits |
| GET | `/undeposited?exclude` | Jo raqam bank mein jama nahi hui |
| GET | `/bank-lines?bankId&from&to` | Reconciliation ke liye bank entries |
| GET, PUT | `/settings/:key` | `company, profile, kpi-rules, reconciliation, weekly-route, plan-YYYY-MM` |
| POST | `/assistant` | `{ question }` se `{ answer, to }` |
| GET, POST | `/company-data` | Backup. POST `{ mode: "empty" or "sample" }` sirf testing ke liye |

## Errors

```json
{ "message": "Check the highlighted fields.", "fields": { "number": "This number is already used" } }
```

`message` user ko dikhta hai, `fields` form mein us field ke neeche. Codes: 401 login, 404 nahi mila, 409 ijazat nahi (jaise approved ko edit karna), 422 ghalat data.

Totals aur stock hamesha server par dobara check karein. Browser ke hisaab par bharosa na karein.
