# Micro-SACCO demo accounts

These fictional accounts are for a disposable demonstration environment. They share one password and use synthetic member, savings, share, loan, and ledger data. They do not represent real people, balances, payments, or money issued.

## Sign-in

- Select **Admin**, **Member**, or **Staff** to match the account. Admin sign-in also accepts the super-admin account.
- Default password for the seeded demo administrator, member, and staff accounts: `SaccoDemo2026!`.
- If the backend sets `DEMO_ACCOUNT_PASSWORD`, use that value instead. It must be 12–72 UTF-8 bytes. Demo seeding restores this shared password at each run/startup while demo mode is enabled.
- The sign-in page offers a demo account picker and **Fill demo sign-in** button when demo mode is enabled in the frontend. If you customize the backend password, set `VITE_DEMO_ACCOUNT_PASSWORD` to the same value before building the frontend.

## Admin

| Demo account | Email | What to explore |
|---|---|---|
| Demo Administrator | `demo.admin@example.test` | Staff management and operational administrator dashboard |
| Super administrator | `superadmin@sacco.local` | Select **Admin** at sign-in; full system control; uses configured `SUPER_ADMIN_PASSWORD` |

## Members

| Demo member | Email | What to explore |
|---|---|---|
| Lenny Demo | `lenny.demo@example.test` | Member portal, savings, shares, loans |
| Jane Demo | `jane.demo@example.test` | Member portal and guarantor requests |
| Justin Demo | `justin.demo@example.test` | Active sample loan, repayment, guarantor history |
| Alice Demo | `alice.demo@example.test` | Pending sample loan and guarantor request |
| Manu Demo | `manu.demo@example.test` | Member portal, savings, shares |
| Telvin Demo | `telvin.demo@example.test` | Member portal, savings, shares |
| Malivin Demo | `malivin.demo@example.test` | Member portal, savings, shares |
| Lenny Justin | `lenny.justin@example.test` | KES 300,000 demo deposit, shares, repaid loan, rejected loan application |

Lenny Justin's savings balance is funded by one synthetic KES 300,000 deposit. The sample loan is KES 50,000, approved and disbursed, then recorded as repaid at the configured flat rate for 12 months (KES 56,000 total at the default 12% rate). A separate KES 1,000,000 request is rejected without disbursement. The demo adds 19 sample shares at KES 1,000 each. Dividends are not calculated or paid by this project, so no dividend record is fabricated.

## Staff

| Role | Email | What to explore |
|---|---|---|
| Cashier / teller | `demo.cashier@example.test` | Member lookup, savings posting, transaction monitoring |
| Credit officer | `demo.credit-officer@example.test` | Member profiles, loan intake, portfolio review, guarantees |
| Accountant | `demo.accountant@example.test` | Read-only financial records, reconciliation data, reports |
| Board / credit committee | `demo.board@example.test` | Aggregate portfolio summary without member-level records |
| Internal auditor | `demo.auditor@example.test` | Read-only operational records and reports |
| IT support | `demo.it-support@example.test` | Staff directory and application health |

## Start the demo locally

From the project root, set `SACCO_DEMO_MODE=true` in `backend/.env` and `VITE_SACCO_DEMO_MODE=true` in `frontend/.env`. Configure a disposable `DATABASE_URL` and `JWT_SECRET`, install dependencies, then run:

```powershell
npm run db:push --prefix backend
npm run db:super-admin --prefix backend
npm start --prefix backend
```

With demo mode enabled, the backend seeds or repairs these demo accounts and sample records at startup. To seed without starting the API, run `npm run db:seed:demo --prefix backend` after the schema is available. The checked-in Render demo configuration enables demo mode.

All seeded ledger descriptions identify the entries as demo-only. M-Pesa is not used to create the sample records, and the demo must not be used for real deposits, withdrawals, loan disbursements, or member data.
