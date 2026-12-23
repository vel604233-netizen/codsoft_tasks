# DineDesk

DineDesk is a single-restaurant ordering and service workspace with a Tamil Nadu menu and separate customer, admin, kitchen, and cashier entry points. The brand reference is retained at `public/brand/dinedesk-logo-reference.png`; the scalable logo variations are in `public/brand/`.

## Current features

- Responsive customer landing page with searchable, filterable menu, cart, vegetarian indicators, INR pricing, Tamil dish names, and a sign-in checkpoint before checkout.
- Device-saved cart with authenticated checkout and cash-payment confirmation.
- Customer registration and login with bcrypt password hashing, role-derived redirects, hashed server-side sessions, and HTTP-only cookies.
- Server-guarded Admin, Kitchen, and Cashier routes.
- Admin daily summary and database-backed order/sales overview.
- Kitchen order queues with guarded preparation and ready transitions.
- Cashier POS with server-side menu price lookup, INR paise calculations, delivery postcode checks, capacity validation, cash payment record, order snapshots, and audit record.
- Prisma/SQLite schema for users, menu, daily capacity, orders, payments, reservations, offers, notifications, and audit records.
- Local seed data for a Tamil Nadu menu, table labels, capacity, settings, and test accounts.

This is a local development cash-payment MVP, not a production-ready restaurant system. Online payments are intentionally excluded. Reservation workflows, admin CRUD for menu/offer/table records, notifications, password reset, and the full translated UI are not implemented yet. Do not enable real operations or expose demo accounts in production.

## Technology

- Next.js App Router, React, TypeScript
- Tailwind CSS v4/PostCSS and custom responsive design tokens
- Prisma ORM with SQLite for local development
- Zod validation, bcryptjs password hashing, Lucide React
- Cash-only payment and receipt workflows

## Project structure

```text
src/app/                 Customer and role portal routes
src/components/          Shared operations portal UI
src/lib/                 Authentication, database, pricing, and order actions
prisma/schema.prisma     Database models
prisma/seed.ts           Development menu, tables, capacities, and accounts
public/brand/            Uploaded reference and DineDesk SVG assets
tests/                   Focused pricing tests
```

## Prerequisites

- Node.js 20.9+ (Node 24 is also supported)
- npm

## Install and run

From this directory:

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`. To use another local demo password, set `SEED_DEMO_PASSWORD` before running the seed command. Seeded credentials are for local development only:

In GitHub Codespaces, `next.config.ts` allows the current port-3000 forwarded host derived from `CODESPACE_NAME` and permits the observed `localhost:3000` Server Actions origin only in development. No production application hostname is configured.

| Portal | Email |
| --- | --- |
| Admin | `admin@dinedesk.local` |
| Kitchen | `kitchen@dinedesk.local` |
| Cashier | `cashier@dinedesk.local` |
| Customer | `customer@dinedesk.local` |

Default seed password: `DineDesk-Demo-Only-2026`. Change it with `SEED_DEMO_PASSWORD` before seeding if the default is not appropriate for your local environment. Never use these accounts in production.

## Environment variables

`.env.example` contains placeholders:

- `DATABASE_URL` — SQLite database location.
- `PAYMENT_HOLD_MINUTES` — reserved for payment capacity-hold expiry.
- `SEED_DEMO_PASSWORD` — optional local-only seed password override.

No payment credentials are required or included. This application uses cash payment methods only.

## Database and seed

`npx prisma db push` creates/updates the local SQLite schema. `npm run db:seed` inserts or updates development roles, menu categories/dishes, today’s dish capacities, tables, and restaurant settings. The seed is repeatable.

Inspect local data with `npm run db:studio`.

## Quality checks

```bash
npm run typecheck
npm run lint
npx prisma validate
npm test
npm run build
```

## Brand and design

The uploaded logo reference is `public/brand/dinedesk-logo-reference.png`. It is kept as the original visual reference, not used as a page background. The logo lockups and icon in the same folder reproduce the D/cloche/leaf and green/gold identity as scalable SVGs. The UI uses customer food discovery, a fast cashier bill workflow, and high-contrast kitchen queues as its principal workflow patterns. Toast reference pages were requested, but their servers returned HTTP 403 to this environment; no Toast branding or page assets are used.

## Screenshots

Add current browser screenshots here after running the application locally.

## Known limitations / next steps

- Move confirmed in-house customer orders from temporary holds into confirmed capacity exactly once.
- Complete cash receipt and printable confirmation UX.
- Periodic scheduled cleanup for expired cash-order holds and cancelled-order hold release.
- Reservation creation/table conflict prevention, offers/coupons, and admin management forms.
- Kitchen capacity editing, cashier customer lookup/receipts, notifications, and English/Tamil preference persistence.
- Password reset/email integration, rate limiting, and production deployment hardening.
