# Daftar accounts

Accounting, inventory, POS aur CRM ka React frontend. Rang Barvinok (periwinkle) palette se hain, light aur dark theme ke sath.

## Chalana

Node.js 20.19+ ya 22.12+ chahiye.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # accounts ke hisaab ke tests
npm run build    # production files dist/ mein
```

Shuru mein **mock mode** hai: data browser ke localStorage mein rehta hai aur sample company khulti hai. Home page ke neeche se khali company shuru kar sakte hain.

## Backend jorna

1. `.env.example` ki copy `.env` naam se banayein.
2. `VITE_API_MODE=rest` aur `VITE_API_URL` mein apna API address likhein.
3. `docs/API.md` wale endpoints banayein, phir dev server dobara chalayein.

Pages kabhi seedha `fetch` nahi karte. Sab kuch `src/api/index.js` se guzarta hai, is liye UI mein koi change nahi hoga.

## Files

| Jagah | Kaam |
|---|---|
| `src/config/app.js` | App ka naam, currency, support number |
| `src/config/resources.js` | Har module ke fields, columns, number prefix |
| `src/config/navigation.js` | Sidebar, Create aur Setup menu |
| `src/config/reports.js` | Reports ki list |
| `src/styles/tokens.css` | Dono themes ke rang |
| `src/api/` | API client, backend yahan judta hai |
| `src/mock/` | Test backend: ledger, stock, reports, sample data |
| `src/components/`, `src/layout/`, `src/pages/` | UI |

Naya field: `resources.js` mein us module ke `fields` mein ek line add karein. Form aur API body mein khud aa jayega. List mein dikhana ho to `columns` mein bhi likhein.

## Hisaab ke rules

- Sirf **Approved** documents stock aur accounts par asar karte hain. Approved document edit nahi hota, Void hota hai.
- Stock **invoice** se kam ya zyada hota hai. Delivery aur good receiving sirf record hain.
- Stock ki cost weighted average hai.
- Discount line par bhi lagta hai aur poore document par bhi.
- Sales tax abhi invoice total mein nahi lagta (screenshots mein bhi nahi tha). Expense par tax hai.

## Jo backend ke baghair poora nahi hota

Login aur passwords, user roles ki pabandi, files ka upload (abhi sirf naam aur size save hota hai), Bills inbox mein AI se bill parhna, recurring invoices ka khud banna, payroll attendance, loyalty points, batch aur expiry, customer portal.
