# Implementation Plan 002 — Production Ordering

- **Status:** Draft, awaiting owner approval
- **Spec:** `./spec.md` (approved, ADR-033) · **Tasks:** `./tasks.md` (after this plan) · **Decisions:** `../../docs/status/decisions.md`

## 1. Architecture overview

```
customer phone ──► www.<restaurant domain>  (Cloudflare Pages project per live restaurant,
                   │                          same Astro build as the demo, SITE_MODE=production)
                   │  /api/*  same-origin Pages Function → service binding
                   ▼
              haven-orders  (one Cloudflare Worker for every live restaurant)
              ├─ D1: restaurants, menus, orders, events, consents, devices
              ├─ Stripe (Connect, the restaurant's own account) ── webhook ──┐
              ├─ courier adapter (DoorDash Drive first) ─────── webhook ──┤
              ├─ notify: email (Resend) + SMS (Twilio) ◄─────────────────┘
              ├─ cron (every minute): escalations, courier timeouts
              ├─ cron (daily/weekly): data erasure, owner reports, health checks
              ├─ /kitchen   kitchen screen (paired tablet or phone)
              └─ /ops       operator console (Cloudflare Access, like /gallery)
```

- **The site stays static** and keeps the spec 001 budgets. Production only adds a `LiveSubmitter` behind the existing `OrderSubmitter` seam (FR-PROD-1), a small availability fetch (sold out, paused) and a status page after checkout.
- **One backend for every restaurant.** A live restaurant is a row in D1 plus a `live.json` in its content folder. Nothing is forked (constitution §6.1).
- **Same origin.** The site calls `/api/*` on its own domain, and a Pages Function forwards it to the Worker through a service binding. There is no CORS, and the CSP stays `connect-src 'self'`.
- **Demos are untouched.** Demo builds never include `LiveSubmitter` or `/api`. `test:modes` and the deploy guard check this (§8).

## 2. Tech stack additions
| Concern | Choice | Why |
|---|---|---|
| API and jobs | **Cloudflare Workers** (TypeScript, `wrangler` 4, already pinned), Cron Triggers | Same platform as the demos; free tier covers one restaurant; no servers |
| Database | **Cloudflare D1** (SQLite), migrations in `workers/orders/migrations/` | Relational orders and refunds; point-in-time recovery (Time Travel, 30 days) |
| Payments | **Stripe Connect, Standard accounts, direct charges** with **Stripe Checkout** (hosted) | Money goes straight to the restaurant (spec US-2 AC2); no card data in our code (PCI SAQ A); Apple Pay and Google Pay included; no application fee (ADR-033) |
| Courier | `CourierAdapter` interface; **DoorDash Drive** first, **Uber Direct** as the fallback | Both quote and dispatch by API in Greater Montréal; the Phase 0 spike confirms coverage of the pilots' addresses before we commit |
| SMS | **Twilio** (a Canadian long-code number) | Kitchen alerts and escalations; delivery reports |
| Email | **Resend** (sending domain with SPF/DKIM) | Order alerts, customer receipts and status, weekly owner reports |
| Kitchen screen | Server-rendered pages plus a small Preact island, polling every 5 s, Wake Lock, Web Audio alert | Works on any tablet; no app store; SMS covers a dead screen |
| Operator console | Worker pages under `/ops`, protected by **Cloudflare Access** (reuses ADR-014's setup) | No auth code of our own for the operator |
| Worker tests | **Vitest** with `@cloudflare/vitest-pool-workers` (Miniflare, local D1), plus Stripe/Twilio/courier fakes | Same test runner as the rest |
| Monitoring | Cron health checks plus Workers Logs; alerts by SMS and email to the operator | 99.9% target (ADR-033) without a paid monitoring tool |

Versions are pinned when Phase 0 installs them, at least a day old (pnpm's release-age rule).

## 3. Repository layout (additions)
```
workers/orders/            Worker: src/{api,kitchen,ops,jobs,adapters}/, migrations/, wrangler.jsonc
packages/schema/src/live.ts       LiveConfig (live.json), order status, events
packages/pricing/                 pure pricing moved out of site/src/lib (cart totals, taxes, offers)
                                  so the site and the Worker compute the same totals
content/restaurants/<slug>/live.json   manual, like brand.json: domain, payment methods,
                                  delivery mode and fee, prep times, alert contacts are NOT here (D1)
scripts/live-*.ts                 pnpm live:publish / live:launch-check / live:pair
```

## 4. Data model
**`live.json`** (in git; holds no personal data): `domain`, `paymentMethods: ('online'|'in-person')[]`, `delivery: { mode: 'courier'|'own-drivers'|'none', feeCents, minimumCents, freeOverCents?, zone? }`, `prepMinutes`, `stripeAccount` (an account id, not a secret), `launchedAt?`.

**D1 tables:**
- `restaurants`: slug, domain, status (`onboarding|live|paused`), paused_until, and the alert contacts (staff emails and phones, kept out of git).
- `menus`: slug, version, json. This is the published menu snapshot the server prices from.
- `sold_out`: slug, item_id, until.
- `orders`: id (ULID), public token, slug, status, fulfilment, scheduled time, lines json, totals, payment method and status, the Stripe ids, courier id and status, customer name, phone, email and address (erased after 90 days), and created/accepted/ready/done times.
- `order_events`: an append-only log (created, paid, notified, sms_failed, accepted, escalated, courier_*, refunded…), for support and reconciliation.
- `consents`: who, when, the exact wording shown, and the language (Law 25 / CASL proof; kept until withdrawn).
- `devices`: paired kitchen screens (hashed token, slug, label, last seen).

**Order states:** `pending_payment → received → accepted → ready → (out_for_delivery →) completed`, with `cancelled` and `refunded` (full or partial) along the way. Pay-in-person orders start at `received`.

## 5. Key flows
1. **Checkout.** The browser posts the cart (item ids, choices, quantities, fulfilment, time, customer, consent) to `/api/orders`. The Worker:
   - re-prices everything from the published menu snapshot with `packages/pricing`; client prices are ignored;
   - checks hours, the slot, sold-out items and the pause;
   - checks delivery: a courier quote for the address, or the own-drivers zone.
   For online payment it creates a Stripe Checkout Session on the restaurant's account and returns its URL. For in-person payment the order is `received` at once.
2. **Payment confirmed.** Stripe's `checkout.session.completed` webhook (signature checked, idempotent by event id) moves the order to `received`. An expired session cancels it, and the cart is kept so the customer can retry (US-2 AC3).
3. **Alert.** On `received`, the Worker emails and texts the restaurant's contacts and the order appears on the kitchen screen with a sound. SMS and email failures are logged and retried.
4. **Escalation.** A minute cron re-alerts at 5 minutes and alerts the operator at 10 minutes (ADR-033).
5. **Accept and ready.** The kitchen screen sets a ready time; the customer gets an email and the status page updates (polling a public token, which reveals no personal data). For a courier order, acceptance books the courier for the ready time; courier webhooks update the status (US-4 AC3).
6. **No courier.** Delivery is quoted *before* payment. If the quote fails, checkout offers pickup (US-4 AC4). If a booked courier is cancelled later, the restaurant and the operator are alerted to arrange it.
7. **Refund.** From `/ops`: a full or partial refund through Stripe on the connected account, logged as an event, and the customer is emailed.
8. **Menu change.** The operator edits content as today (`menu-overrides.json`, hours), commits, and CI runs `live:publish`: the site is rebuilt and a new menu snapshot is written to D1, so the site and the server always price the same menu.

## 6. Law 25, CASL and data handling
- **Minimum data:** name and phone for every order; email only for receipts (optional); address only for delivery.
- **Erasure job:** daily, it erases the name, phone, email and address on orders older than 90 days, unless the customer opted in. Amounts and lines are kept 6 years (ADR-033).
- **Consent:** unchecked by default; the stored record holds the wording and language shown. Each restaurant can export its opted-in list as CSV from `/ops`.
- **Production legal pages:** a privacy policy naming the restaurant as the responsible party and Haven Studios as its processor, and terms of sale. These are templates in the i18n catalogs, with the lawyer's review as a launch-checklist item.
- **Requests:** an access or erasure request is handled by the operator from `/ops`, and each one is logged.
- **Secrets** (Stripe, Twilio, Resend, courier) are Worker secrets, never in git or the browser. Cards never touch our code (Stripe Checkout).

## 7. Kitchen screen and operator console
- **Pairing:** the operator generates a 6-digit code in `/ops`; the tablet opens `/kitchen`, enters it and receives a long-lived device cookie (stored hashed). Devices can be revoked.
- **Kitchen screen** (FR first, large touch targets):
  - new orders with a sound until they are opened;
  - Accept with a ready time (+10/+20/+30/+45 min);
  - Ready and Done;
  - Pause ordering for 30 or 60 minutes, or for the rest of the day;
  - sold-out toggles.
  It shows a warning when it loses its connection.
- **`/ops`:**
  - restaurants and the launch checklist;
  - orders with search, and refunds;
  - pause and resume;
  - device pairing;
  - the opted-in export;
  - access and erasure requests;
  - health status.

## 8. Safety: keeping demos demos
- **Build:** `SITE_MODE=production` is allowed only for a slug that has a `live.json` with a `domain`. A demo build that contains `LiveSubmitter`, `/api` calls or a Stripe reference fails the build.
- **Deploy:** the guard (`deploy-check`) gets the reverse checks. Production projects deploy to their own Pages project and never to `haven-demos`.
- **Tests:** `test:modes` gains a production build of a fixture restaurant against a local Worker, and the demo build still sends zero requests (constitution §2.1).
- **Payments:** live Stripe keys are used only in the production Worker environment; preview and CI use test mode.

## 9. Monitoring, reports and support
- **Health cron** (every 5 minutes during each restaurant's opening hours): it checks that the site responds, recent webhooks were received, there is no backlog of unsent SMS and no stuck orders, and that a kitchen screen has been seen in the last 15 minutes. It alerts the operator by SMS and email, at most once per issue per hour.
- **Weekly owner report** (Monday 08:00, America/Toronto):
  - orders, sales, taxes, refunds and courier costs, plus a CSV, in French by default;
  - the totals are reconciled against Stripe balance transactions.
- **Uptime:** the 99.9% target is measured from the health checks and recorded monthly in `docs/status/`.

## 10. Phases (each ends at a gate; see tasks.md)
| Phase | Content | Gate |
|---|---|---|
| 0 Setup & spikes | Accounts (Stripe platform, Twilio, Resend, courier sandbox); Worker + D1 skeleton; courier coverage spike for the pilot addresses; move pricing to `packages/pricing` | 🚦 providers confirmed |
| 1 Orders core | `live.json` schema; menu snapshot publish; `/api/orders` with server pricing, hours, sold out, pause; `LiveSubmitter`; status page | |
| 2 Payments | Stripe Connect onboarding link; Checkout Session; webhooks; retry and expiry; refunds | 🚦 test-mode order end to end |
| 3 Kitchen | Email and SMS alerts; kitchen screen; pairing; escalation cron | |
| 4 Delivery | Courier adapter (quote, book, track, cancel); own-drivers mode | 🚦 courier sandbox delivery end to end |
| 5 Data & legal | Erasure job; consent records and export; production legal pages | |
| 6 Operate | `/ops` console; health checks; weekly report; launch checklist (`live:launch-check`) | 🚦 dress rehearsal on a test domain |
| 7 Launch | First signed restaurant: confirmed menu, Stripe account, contacts, DNS cut-over, test orders, go-live; 60-day follow-up toward 100 orders | 🚦 go-live approval |

## 11. Risks
| Risk | Mitigation |
|---|---|
| A missed order is the worst failure | Three channels (screen, SMS, email), escalation at 5 and 10 min, a health check that the kitchen screen is alive, and a go-live rehearsal |
| Courier price above the flat fee hurts the restaurant | Courier cost shown per order in `/ops` and in the weekly report; the restaurant can change its fee or switch to its own drivers |
| A courier provider doesn't cover the South Shore pilots | Phase 0 spike on real addresses; adapter interface; own-drivers mode as a fallback |
| Apex domains can't point to Pages with a CNAME at some registrars | `www` is canonical; the apex redirects at the registrar, or the restaurant's DNS moves to a free Cloudflare zone with our help |
| Demo/production mix-up | §8 guards in build, deploy and tests; production is a separate Pages project and environment |
| Stripe Standard onboarding is too much for an owner | The operator sits with them using the account link at signing; it's a launch-checklist item |
| D1 is a single region | Fine at one restaurant's volume; Time Travel backups; review before 10 restaurants |
| Running costs | Free tiers for Workers, D1 and Pages; SMS about $0.01 each; Resend free tier; recorded per restaurant in the report |

## 12. CI additions
- New jobs: Worker unit tests (Miniflare), D1 migrations check, the `test:modes` production fixture, and the demo-safety reverse checks.
- **Deploys:** on main, the Worker deploys to `staging` automatically. `production` needs a manual approval (a GitHub environment). Live restaurant sites deploy with `live:publish`.
