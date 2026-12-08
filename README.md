# Banca Services — website, admin panel and backend

React (Vite) website + React admin panel + Node.js (Express) backend + MySQL.
One Node server runs everything (it serves the built React app from `frontend/dist`):

| Address | What |
|---|---|
| `http://localhost:5000/` | Website |
| `http://localhost:5000/admin` | Admin panel |
| `http://localhost:5000/api/...` | API used by both |

## Folders

```
banca/
├── backend/                   (unchanged API — Node + Express + MySQL)
│   ├── src/
│   │   ├── server.js          starts everything
│   │   ├── routes/site.js     serves the React build, SEO tags per page, sitemap.xml, robots.txt
│   │   ├── routes/public.js   website API
│   │   ├── routes/admin.js    admin API
│   │   └── …                  payments, mailer, fulfil, invoice, tools
│   ├── uploads/               product images uploaded in the admin panel
│   └── package.json
└── frontend/                  React + Vite
    ├── index.html             storefront entry
    ├── admin/index.html       admin panel entry
    ├── public/assets/img/     logo.svg  logo-white.svg  icon.svg
    ├── src/storefront/        store.js (API + cart), components/, pages/
    ├── src/admin/             lib.jsx (API + helpers), views/
    ├── src/styles/            the same CSS as before
    ├── vite.config.js         dev server + /api proxy to port 5000
    └── dist/                  the built site that Node serves (rebuild after changes)
```

Website addresses are the same as before (`/gift-cards`, `/greeting-cards/<slug>`, `/checkout.html`,
`/track-order.html`, `/policies/<slug>` …), so order emails, payment returns and password-reset links keep working.
The admin panel is at `/admin` (pages are now `#/orders/BS123` style links; old `#orders/BS123` links still work).

## First-time setup (Windows)

1. **Database** — in phpMyAdmin select (or create) the `banca` database → **Import** → your `banca.sql` export → Go.
   Then **Import** `backend/sql/2026-11-24-gst-and-policies.sql` → Go. It adds the GSTIN + registered company name
   to Settings and installs the final policy pages (safe to run more than once).
2. **Settings** — copy `backend/.env.example` to `backend/.env` and fill in:
   - `DB_USER` / `DB_PASSWORD` (XAMPP default: `root` / empty)
   - `JWT_SECRET` — any long random text (40+ characters)
3. **Install** — in PowerShell:
   ```powershell
   cd C:\Users\khush\Documents\banca\backend
   npm install
   ```
4. **Create your admin login**:
   ```powershell
   npm run create-admin -- you@example.com "Your Name" "a-strong-password"
   ```
5. **Build the website** (once, and again after changing anything in `frontend/`):
   ```powershell
   cd C:\Users\khush\Documents\banca\frontend
   npm install
   npm run build
   ```
6. **Run**:
   ```powershell
   cd C:\Users\khush\Documents\banca\backend
   npm run dev
   ```
   Open http://localhost:5000 and http://localhost:5000/admin

## Working on the frontend
Run the backend (`npm run dev` in `backend`) and, in a second window, `npm run dev` in `frontend`.
Open http://localhost:5173 (website) and http://localhost:5173/admin/ (admin). Changes appear instantly;
API calls are forwarded to the backend on port 5000. When you're done, `npm run build` so Node serves the new version.

To try the site without MySQL: `npm run preview` in `backend` (read-only demo, no admin login or payments).

## Payments
- **Razorpay**: Admin → Settings → tick Razorpay, enter Key ID + Secret (or put them in `.env`).
  Dashboard webhook: `https://YOUR-DOMAIN/api/payments/razorpay/webhook` (payment.captured, payment.failed), secret → `RAZORPAY_WEBHOOK_SECRET`.
- **SabPaisa**: put `SABPAISA_*` keys in `.env`, restart, then tick SabPaisa in Admin → Settings.
  Webhook: `https://YOUR-DOMAIN/api/payments/sabpaisa/webhook`.
- **Cash on delivery**: only shown when every item is printed/shipped.

## How delivery works (same idea as Electrock, plus digital delivery)
- **E-gift cards**: after payment the system takes an unused code from **Admin → Gift Codes** and emails it
  (to the recipient, or the buyer). Scheduled cards go out on their "send on" date. If no code is left,
  the dashboard shows an alert — add codes, then press **Send digital items now** on the order.
- **E-greeting cards**: emailed on the chosen date.
- **Printed cards / physical gift cards**: flat shipping fee (free above a set amount, Admin → Settings).
  Ship it, then set the order to **Shipped** with courier + tracking number; the customer is emailed.
- Unpaid online orders are cancelled after 2 hours and their stock is released.

## Emails
Set `SMTP_*` in `.env`. Without it, emails are printed in the terminal instead of being sent (handy for testing).

## Going live checklist
- `NODE_ENV=production`, `PUBLIC_URL=https://your-domain`
- `npm run build` in `frontend`, then HTTPS (SSL) on the server, run `npm start` in `backend` under PM2 or similar
- Real Razorpay/SabPaisa keys + webhooks, SMTP, `ADMIN_NOTIFY_EMAIL`
- Replace the sample products and TEST gift codes; fill the [PLACEHOLDERS] in Admin → Content and Settings
- Policy pages are complete (Terms, Privacy, Refund, Shipping, Cancellation, Payment, Gift Card, Grievance…) and use
  `{{LEGAL_NAME}}`, `{{GSTIN}}`, `{{ADDRESS}}`, `{{EMAIL}}`, `{{PHONE}}` from Admin → Settings — have them reviewed by Banca's legal advisor
- Google Search Console: submit `https://your-domain/sitemap.xml`; GA4 ID in Admin → Settings
- Daily MySQL backup (hosting panel or `mysqldump`) + copy of `backend/uploads/`
