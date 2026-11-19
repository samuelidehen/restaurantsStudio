# Tasks 001 — Restaurant Demo Site Factory

**Legend:** `[ ]` todo · `[~]` in progress · `[x]` done · `[!]` blocked (say why) · **[P]** can run in parallel with siblings
**Rules:** Work top to bottom. Mark a task `[~]` before starting it and `[x]` only when its *Done when* is verified.
Each completed task updates `docs/status/progress.md`. Stop at every 🚦 gate.

---

## Phase 0 — Setup & context
- [x] **T001** Initialize git, pnpm workspace, `.gitignore` (`.cache/`, `dist/`, `node_modules/`, `.env`), `.editorconfig`, `.nvmrc` (Node LTS).
  Remote: `origin = https://github.com/samuelidehen/restaurantsStudio.git`. **Before the first push, confirm the repo is private.** An anonymous `curl -s -o /dev/null -w '%{http_code}' https://github.com/samuelidehen/restaurantsStudio` must return 404; if it returns 200, stop and ask the owner.
  *Done when:* `pnpm install` succeeds; first commit made and pushed to the private repo.
- [x] **T002** Move `restomenu_restaurants.csv` → `data/raw/`; create `data/leads.csv` with headers.
  *Done when:* files exist at the new paths and the docs reference the new paths.
- [x] **T003** Resolve every `[NEEDS CLARIFICATION]` in spec.md with the owner; record the answers as ADRs.
  *Done 2026-11-18:* ADR-003 to ADR-016. Domain and studio contact details are deferred with owner Samuel Haven (spec §7).
  *Done when:* spec.md has no open markers, or each is explicitly deferred with an owner.
- [x] **T004** Refine plan.md (versions, any stack changes, with an ADR for each change).
- [x] **T005** Tooling: TypeScript strict, ESLint, Prettier, Vitest, Playwright, lint-staged + simple-git-hooks.
- [x] **T006** CI (GitHub Actions): install → lint → typecheck → unit → build fixture demo → e2e → Lighthouse CI budgets.
  *Done when:* CI is green on an empty demo.
- 🚦 **GATE 2:** owner approves the spec and plan, with tooling and CI green (ADR-015). ✅ Approved 2026-11-18.

## Phase 1 — Data pipeline
- [x] **T010** `packages/schema`: Zod schemas from plan §4, with inferred types exported.
- [x] **T011** [P] Save fixtures: `ozias-pizza` (pizza), one Indian and one sushi restaurant, FR + EN HTML → `tests/fixtures/`.
- [x] **T012** `pnpm data:import` (ADR-018): CSV → `content/restaurants/<slug>/restaurant.json`. Idempotent; never touches `brand.json`; prints a validation report.
  *Done when:* 308 Québec standalone restaurants are imported (ADR-011); the report lists any invalid rows; `✓` flags are split out of `menu_categories`.
  *Done 2026-11-18:* 308 imported, 0 invalid, 3 hour warnings (`data/import-report.md`); re-run = 308 unchanged.
- [x] **T013** `pnpm data:fetch`: polite fetcher (1 req/s, retries with backoff, cache, generic UA, robots check).
- [x] **T014** `pnpm data:parse`: cache → `menu.json`. Pair FR/EN by `data-item`; prices to cents; detect "from" prices; seed assumed pizza size/topping options; write `review.md` listing the flagged items.
  *Done when:* unit tests pass on all 3 fixtures; ozias-pizza has about 170 items with correct prices.
  *Done 2026-11-18:* 170/124/133 items on the fixtures; all 170 ozias prices cross-checked against the raw HTML.
- [x] **T015** Extract offers, cuisine and hours from the JSON-LD into `restaurant.json`.
  *Done 2026-11-18:* runs inside `pnpm data:parse`; also extracts the delivery area (ADR-021); idempotent with `data:import` (ADR-019).
- [x] **T016** Propose the 10 pilot restaurants (ADR-009). Once the owner confirms them, download each pilot's logo once through the polite fetcher into `content/restaurants/<slug>/assets/`, with an `assets.json` provenance entry (ADR-006). Check that the JSON-LD `image` field is really a logo before using it. (Formerly T003b, moved by ADR-015.)
  *Done 2026-11-18:* pilot confirmed (ADR-022); 10 logos via `pnpm data:logos`, all PNG, visually confirmed as logos; provenance in `assets/assets.json`. The CDN's robots.txt returns 403, which RFC 9309 treats as no restrictions.
- [x] **T017** `menu-overrides.json` (ADR-022): schema + applied by `data:parse`; `review.md` notes which overrides were applied.
  *Done when:* unit tests cover every override kind; an override survives a re-parse.
- 🚦 **GATE 3:** show the owner the parsed menus for 3 restaurants, the review report and the pilot list. ✅ Approved 2026-11-18 (ADR-022).

## Phase 2 — Site core (Classic template)
- [x] **T020** Astro app scaffold, i18n routing (`/fr` default, `/en`), build parameterized by `SLUG` env.
- [x] **T021** [P] `lib/money.ts`, `lib/tax.ts`, `lib/hours.ts`, `lib/geo.ts` with unit tests (incl. past-midnight hours, DST, FR/EN money).
- [x] **T022** Layout: header, language toggle, sticky mobile Order/Call bar, footer with name/address/phone (NAP), **demo banner**, noindex meta + `_headers`.
- [x] **T023** Home page sections (plan §7).
- [x] **T024** Menu page: category chips + scroll-spy, search, item cards.
- [x] **T025** `ItemSheet` island: options, quantity, notes, add to cart; accessible dialog.
- [x] **T026** `Cart` island + `lib/cart.ts`: persisted per slug; totals with discount, fee, threshold, tip, taxes.
- [x] **T027** Checkout: pickup/delivery, `DeliveryCheck` (radius), time slots from hours, tip, summary. Submit goes through the `OrderSubmitter` interface with the `DemoSubmitter` implementation, then shows the confirmation page. The validated `OrderPayload` schema lives in `packages/schema` (FR-PROD-1).
- [x] **T028** About/contact, catering, privacy (Law 25), terms pages.
- [x] **T029** e2e: order a large pizza with an extra topping for delivery in FR; same flow in EN; out-of-zone address; closed-hours behaviour; **assert no outbound POST**; assert no customer fields in local storage after checkout (ADR-016).
- 🚦 **GATE 4:** demo of `ozias-pizza` reviewed on a real phone by the owner.

## Phase 3 — Sales features & SEO
- [x] **T030** Upsell "Complete your meal" in the cart.
- [x] **T031** [P] Deal strip + offer applied at checkout (from `makesOffer`).
- [x] **T032** [P] Free-delivery progress bar.
- [x] **T033** [P] "Reorder last order" (local only).
- [x] **T034** [P] Loyalty/club signup UI with Law 25 / CASL consent (no submit in demo).
- [x] **T035** [P] "Order direct & save" comparison block (toggle in `brand.json`).
- [x] **T036** JSON-LD (Restaurant, Menu, Offer, hours) validated in tests; local-SEO titles/meta FR/EN; `SITE_MODE` switch (ADR-012) with a test that the banner and noindex are present when it is off.
- [x] **T037** OG image generation per restaurant.

## Phase 4 — Templates & branding
- [x] **T040** Token system: CSS variables from `brand.json`; contrast guard (auto-adjusts to AA).
- [x] **T041** [P] *Modern Bold* template.
- [x] **T042** [P] *Fresh Market* template.
- [x] **T043** Logo colour extraction → palette when no colours are set.
- [x] **T044** Private gallery page (`dist/gallery/`, ADR-014) listing demos with thumbnails + links.
- [x] **T045** Food-photo library (ADR-029): about 100 AI-generated photos in `content/photos/` with `library.json` (dish, FR/EN alt text, provenance).
  *Done when:* the library validates against its schema and covers the 40 most common dishes on the pilot menus, plus hero shots.
- [x] **T046** Photos on the site (ADR-029): dish matching by name, with a per-restaurant variant; hero, section banners, item thumbnails, best-seller cards, item sheet; "photos for illustration" note; `brand.json` `photos: false` / `hero`.
  *Done when:* unit tests cover the matching; e2e, axe and Lighthouse budgets stay green with photos on; the pilots are redeployed and the pitch kits regenerated.
- 🚦 **GATE 5:** owner picks a default template per cuisine. ✅ Approved 2026-11-19 (ADR-027).

## Phase 5 — Pitch kit
- [x] **T050** `pnpm pitch` screenshots (iPhone + desktop; home, menu, cart).
- [x] **T051** Web-presence audit: find their own site (from the brand.json `currentSite` field, entered manually or found via search), Lighthouse mobile, HTTPS, FR version, direct-order link, schema. Output `audit.json`.
- [x] **T052** Before/after one-pager HTML → PDF (bilingual).
- [x] **T053** [P] QR flyer / table tent PDF.
- [x] **T054** [P] Leads tracker updates via `pnpm lead <slug> <status> "<note>"`; `pnpm status` summary.

## Phase 6 — Batch & deploy
- [x] **T060** `pnpm demo:batch` with filters (city, cuisine, type, limit); parallel builds; summary table.
- [x] **T061** Cloudflare Pages deploy (ADR-007):
  - `pnpm demos:deploy` runs `wrangler pages deploy dist`, plus a GitHub Actions job on `main`;
  - `_headers` sets noindex on `/*`;
  - document the Zero Trust Access setup for `/gallery*` in `docs/deploy.md`;
  - add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` to `.env.example`.
  - set `DEMO_ORIGIN` to the demo host in the deploy build, so link previews get an absolute `og:image` (ADR-025).
  *Done when:* a pilot demo is live on `*.pages.dev`, `curl -I` shows `X-Robots-Tag`, and `/gallery/` asks for a login.
- [x] **T062** `pnpm qa` runs Lighthouse + axe + e2e per demo and fails on budget misses.
- 🚦 **GATE 6:** 10 pilot demos deployed privately, QA green (ADR-009). Reached 2026-11-19, awaiting owner.

## Phase 7 — Pilot & learn
- [ ] **T070** Build and review the 10 pilot restaurants (ADR-009); fix data issues in `brand.json`.
- [ ] **T071** Record pitch outcomes in leads; write a retrospective in `docs/status/decisions.md`; draft spec `002-production-ordering` (real payments, kitchen order delivery, promotion to the client's domain; see ADR-005). Use `/new-spec 002-production-ordering`.
