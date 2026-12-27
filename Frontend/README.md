# Ledgerly — Frontend

> *Every rupee, accounted for.*

Modern, responsive fintech web frontend for the **Bank Transaction System** backend, built with React 18, Vite, Tailwind CSS, shadcn/ui, TanStack Query v5, React Router v6, React Hook Form + Zod, and UUIDv7 idempotency protection.

---

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment (optional)**
   Copy `.env.example` to `.env` if you want to override defaults:
   ```env
   VITE_API_BASE_URL=/api
   ```

3. **Run the development server** (backend must be running on `http://localhost:3000`)
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173).

4. **Production build & lint**
   ```bash
   npm run lint
   npm run build
   npm run preview
   ```

---

## Environment Variables & Proxy

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Base URL used by the shared Axios instance (`src/api/client.js`). |

The backend has no CORS configuration. `vite.config.js` configures a dev-server proxy forwarding:
- `/api` → `http://localhost:3000`
- `/profile` → `http://localhost:3000` (only for API/JSON requests; browser HTML navigation serves `/index.html` so the `/profile` React Router route works seamlessly on refresh)

Authentication uses the server-set `token` cookie (`withCredentials: true`). No token is ever read from JavaScript or stored in `localStorage`.

---

## Folder Map

```
src/
  api/
    client.js             Shared Axios instance + global 401 redirect interceptor
    auth.js               register, login, logout, getCurrentUser (/api/auth/me with /profile fallback)
    accounts.js           getAccounts, createAccount, getAccountBalance, lookupAccount
    transactions.js       getTransactions, createTransaction, seedInitialFunds
  hooks/
    useAuth.js            Session query ["me"] & auth mutations
    useAccounts.js        ["accounts"], account creation & lookup
    useBalances.js        Parallel ["balance", id] queries + server-derived total
    useTransactions.js    ["transactions", filters], send money & initial funds mutations
    useIdempotencyKey.js  UUIDv7 lifecycle helper (ensure / rotate / clear)
    useTheme.jsx          Light/dark theme provider (only value kept in localStorage)
  components/
    ui/                   shadcn/ui primitives (Button, Card, Input, Label, Dialog, DropdownMenu, Select, Skeleton, Badge, Tabs, Sheet, Table, Tooltip)
    layout/               AppLayout, Sidebar, Header, MobileNav, navItems
    common/               Logo, ThemeToggle, MoneyText, StatusBadge, CopyButton, EmptyState, ErrorState, PageHeader, ConfirmDialog, Stepper, ErrorBoundary, NotFoundPage
  features/
    auth/                 LandingPage, LoginPage, RegisterPage
    dashboard/            DashboardPage, CashflowChart (Recharts)
    accounts/             AccountsPage (table/cards + details drawer)
    send-money/           SendMoneyPage (3-step flow with receipt)
    transactions/         TransactionsPage (paginated table/cards, filters, CSV export, drawer)
    profile/              ProfilePage
    admin/                AdminFundsPage (System Admin only)
  lib/
    format.js             PKR currency formatter, shortId, date-fns helpers, CSV escaping
    errors.js             getErrorMessage() guarding against HTML/empty/network errors
    validators.js         Zod schemas, ObjectId regex, password strength scorer
    utils.js              cn() class-merging utility
  routes/
    index.jsx             React Router v6 data router
    ProtectedRoute.jsx    Waits for ["me"], redirects guests to /login
    GuestRoute.jsx        Redirects authenticated users to /dashboard
    AdminRoute.jsx        Guards /admin/funds behind user.isSystemUser
  App.jsx, main.jsx
```

---

## Idempotency Key Flow (Send Money & System Funds)

1. When the user completes Step 1 (**Details**) and enters Step 2 (**Review**), `useIdempotencyKey` generates a single **UUIDv7** (`import { v7 as uuidv7 } from "uuid"`).
2. The key is stored in both a `useRef` and state so double-clicks, network drops, timeouts, or clicking **Try again** after a `500` error **reuse the exact same key**.
3. The **Confirm** button is disabled while the request is in flight (`isPending` + synchronous `inFlightRef` guard), and Axios / TanStack Query never auto-retry financial `POST` requests (`retry: false`).
4. Server outcomes:
   - `200` completed → receipt shown, caches invalidated, key cleared for the next transfer.
   - `200` `"Trasaction already proceed"` → treated as success with note *"This payment was already processed"*, key cleared.
   - `200` `"Transaction is still processing"` → `PENDING` info screen with **Check status** button that re-queries transaction history (key retained).
   - `400` / `500` → friendly error banner with **Try again** keeping the **same** idempotency key.
5. A **new key** is generated only after a finalized successful result or when the user changes `fromAccount`, `toAccount`, or `amount`.

---

## Backend Gaps

While building against the documented API contracts, the following backend gaps / pending additions were identified and handled gracefully in the UI:

1. **`GET /api/auth/me` (pending)** — Used for session check and `isSystemUser` detection. If it returns `404`, the frontend automatically falls back to `GET /profile` and treats `isSystemUser` as `false`.
2. **`GET /api/transactions` (pending)** — Used for Recent Activity, Cash Flow chart, Account Details history, and the Transactions page. If it returns `404`, each screen shows a clean *"Not available yet"* state without crashing.
3. **`GET /api/account/lookup/:accountId` (pending)** — Used to verify the recipient's masked name, currency, and status before sending. If it returns `404`, the Review step displays a helpful warning and still allows verified users to proceed after double-checking the ObjectId.
4. **HTML 500 error pages on invalid registration input** — Weak passwords or malformed emails can return Express's default HTML `500` page. `getErrorMessage()` detects HTML responses and displays a safe friendly message instead of raw markup.
5. **No transaction note/memo field** — The backend `POST /api/transactions` endpoint does not persist notes. The optional note field is displayed locally on the review/receipt view only and is not sent in the request payload.
6. **Typo in backend replay/error messages** — The backend returns strings such as `"Trasaction already proceed"`, `"Imvalid fromAccount and toAccount"`, and `"Transaction is reversed, pleae retry"`. The UI matches `"already proceed"` defensively and displays a clean user-facing message.
7. **Server-side date range filtering** — `GET /api/transactions` supports `page`, `limit`, `accountId`, and `status`; date-range filters are applied client-side on the visible page rows.
8. **No `createdAt` guarantee on `GET /profile`** — If `user.createdAt` is absent, Profile displays `"Not provided"`.

---

## Manual Test Checklist

- [ ] Landing page loads at `/`, toggles light/dark mode cleanly, and redirects signed-in users to `/dashboard`.
- [ ] Register a new user at `/register`: validation errors show on blur/submit, password strength meter updates, duplicate email (`422`) highlights the email field, success navigates to `/dashboard`.
- [ ] Log out from header menu or `/profile`: query cache clears and protected routes redirect to `/login`.
- [ ] Refresh `/dashboard` or `/accounts` while signed in: session restores via `/api/auth/me` (or `/profile` fallback).
- [ ] Refresh `/profile` directly in browser: Vite proxy serves SPA HTML instead of backend JSON.
- [ ] Create a new account on `/dashboard` or `/accounts`: appears with `ACTIVE` status, `PKR` currency, and `Rs 0.00` balance.
- [ ] Send Money 3-step flow:
  - Blocks sending to same account or exceeding balance.
  - Double-clicking Confirm sends only one request.
  - Retrying after a failed attempt keeps the exact same UUIDv7 idempotency key.
  - Receipt displays full IDs with copy buttons and prints cleanly via "Download receipt".
- [ ] Transactions page: filters, pagination, CSV export, row details drawer, and mobile card layout work cleanly (or show graceful 404 state if endpoint not yet added).
- [ ] System Admin (`/admin/funds`): hidden and blocked for non-system users; shows warning banner, lookup preview, confirmation modal, and receipt for system users.
- [ ] Responsive check at 360px, 768px, and 1280px+ with no horizontal overflow or console errors.
