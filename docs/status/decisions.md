# Architecture & Product Decision Log (ADRs)

Format: one entry per decision, newest at the bottom. Never edit an accepted ADR. Supersede it with a new one.

```
## ADR-NNN: <title>
- Date: YYYY-MM-DD · Status: proposed | accepted | superseded by ADR-XXX
- Context: why a decision is needed
- Decision: what we chose
- Alternatives: what we rejected and why
- Consequences: what this commits us to
```

---

## ADR-001: Use Spec-Driven Development with in-repo context files
- Date: 2026-11-18 · Status: accepted
- Context: Work spans many Claude Code sessions; context must survive between them and progress must be monitorable.
- Decision: The constitution, spec, plan and tasks live in `specs/`; status, decisions and the session log live in `docs/status/`; `CLAUDE.md` tells the agent how to use them. Gates require owner approval.
- Alternatives: Ad-hoc prompting (loses context); an external tracker (the agent can't read it).
- Consequences: Every task updates the docs; slightly slower, much more predictable.

## ADR-002: Source restaurant list from the public RestoMenu sitemap
- Date: 2026-11-18 · Status: accepted
- Context: Need a list of restaurants to build demos for.
- Decision: `sitemap.xml` → 468 slugs → per-page schema.org JSON-LD → `restomenu_restaurants.csv` (453 live; 338 standalone by name heuristic).
- Consequences: "standalone" is approximate and needs manual review; the list is a point-in-time snapshot (2026-11-18).

## ADR-003: Former-employer obligations check — cleared
- Date: 2026-11-18 · Status: accepted
- Context: The owner previously worked for the company that operates the source platform; these restaurants are its clients.
- Decision: The owner contacted their former employer, who gave the go-ahead. The owner's lawyer confirmed there is no conflict. Outreach is permitted.
- Consequences: Phase 7 (pitching) is unblocked. The project still uses only public data plus assets the owner is licensed to use.

## ADR-004: Studio identity is "Haven Studios"
- Date: 2026-11-18 · Status: accepted
- Decision: The demo banner, pitch kit, footer credit and PDFs use **Haven Studios**. The banner reads "Concept demo prepared for {Restaurant} by Haven Studios" in EN, and "Démo conceptuelle préparée pour {Restaurant} par Haven Studios" in FR.
- Consequences: `STUDIO_NAME=Haven Studios` is a build-time constant. The studio contact details (email/phone/site) are still needed for the pitch kit (see progress.md blockers).

## ADR-005: Production sites will take real orders on the client's own domain
- Date: 2026-11-18 · Status: accepted
- Context: Should signed clients keep their existing marketplace ordering, or use our own?
- Decision: Our sites will handle real ordering. When a client signs, their demo is promoted to their live domain with `PRODUCTION_MODE=true`, which removes the banner and noindex and enables real checkout.
- Consequences:
  - Spec 001 still never takes real orders (DEMO_MODE).
  - Spec 001 must keep cart and order types, checkout steps and data boundaries **payment-provider-ready**, so that 002 plugs in without a rewrite.
  - Spec `002-production-ordering` will cover: payments (likely Stripe, one connected account per restaurant), order transmission to the kitchen (email/SMS/tablet/printer), order storage, refunds, Law 25 data handling, uptime and support, and domain/DNS cut-over.
  - The demo URL→domain migration must be a config change, not a rebuild of the code.

## ADR-006: Real restaurant names and logos may be used in demos
- Date: 2026-11-18 · Status: accepted (owner attests licence and legal standing)
- Decision: Demos use each restaurant's real name and logo. Logos may be downloaded once into `content/restaurants/<slug>/assets/` (never hot-linked), with their provenance recorded in `assets.json` (`source`, `licence: "owner-licensed"`, `fetchedAt`).
- Scope note: this covers **names and logos**. Menu and section food photos from the marketplace CDN are a separate question: see ADR-008.
- Consequences: Constitution §2.4 amended. The demo banner, noindex and private URLs still apply (constitution §2.1) until a site goes to production.

## ADR-007: Demo hosting — Cloudflare Pages
- Date: 2026-11-18 · Status: accepted (owner chose Cloudflare Pages)
- Context: The owner suggested GitHub Pages. The demos must stay private-ish, noindexed and non-guessable (constitution §2.1).
- GitHub Pages limits:
  1. It cannot set HTTP headers, so there is no `X-Robots-Tag`; only the meta tag works.
  2. It has no password protection.
  3. On a free account the source repo must be **public**, which exposes every demo's "unguessable" path and all restaurant data. Publishing from a private repo needs GitHub Pro or Team, and the site itself is still public.
  4. There is one site per repo with a 1 GB size limit and a soft bandwidth limit (fine for demos).
- Recommendation: **Cloudflare Pages** (free).
  - Deploys from a *private* GitHub repo, so the code and data stay private.
  - The `_headers` file gives a real `X-Robots-Tag: noindex`.
  - **Cloudflare Access** (free up to 50 users) can put the gallery behind an email login.
  - Branch previews, and a custom subdomain like `demos.havenstudios.com`.
  - Later it can also host the production sites.
- Fallback if the owner keeps GitHub Pages: a private repo with GitHub Pro, meta-noindex only, `robots.txt` on the Pages root, and the gallery index omitted (send links individually).
- Decision: **Cloudflare Pages**:
  - deploys from a **private** GitHub repo through the Cloudflare Pages Git integration, or `wrangler pages deploy` from CI;
  - a `_headers` file sets `X-Robots-Tag: noindex, nofollow` on every path;
  - the gallery (`/_index`) is protected by **Cloudflare Zero Trust Access** (email one-time PIN, free tier);
  - each demo lives at `/<slug>-<token>/`;
  - custom domain `demos.<haven studios domain>` once the domain is confirmed; until then the `*.pages.dev` address.
- Consequences:
  - The owner needs a free Cloudflare account. The domain's DNS ideally moves to Cloudflare, which is only needed for the custom subdomain.
  - CI needs the `CLOUDFLARE_API_TOKEN` (Pages: Edit) and `CLOUDFLARE_ACCOUNT_ID` secrets, documented in `.env.example`.
  - The GitHub Pages fallback is dropped.
  - Production client sites can later use separate Cloudflare Pages projects on their own domains (spec 002).

## ADR-008: Marketplace food/section photos — stock/AI until the licence is confirmed
- Date: 2026-11-18 · Status: accepted (owner approved the default, 2026-11-18)
- Context: The menu pages include section and item photos hosted on the marketplace CDN. ADR-006 covers names and logos only.
- Options:
  - (a) The owner confirms these photos are also covered by their licence, so they are downloaded with provenance.
  - (b) Use licensed stock or AI-generated food images, marked in `assets.json`.
  - (c) Use photos supplied by the restaurant.
- Decision: **(b)**, licensed stock or AI-generated food images marked in `assets.json`, and **(c)** whenever a restaurant supplies photos. Marketplace CDN photos are **not** downloaded or hot-linked.
- Consequences: Option (a) needs a new ADR in which the owner confirms in writing that their licence covers marketplace photos.

## ADR-009: Pilot batch is 10 restaurants
- Date: 2026-11-18 · Status: accepted (owner)
- Context: Spec §7 proposed 5 pilot restaurants.
- Decision: The pilot is **10** restaurants: `ozias-pizza` plus the 9 Québec standalone pizzerias in Montréal, Laval or the South Shore with the most menu items. The agent proposes the list after T012 (import) and T013 (fetch); the owner confirms it. The T011 parser fixtures add one Indian and one sushi restaurant from Québec, chosen by the agent.
- Consequences: Gate 6, T070 and the plan's Phase 7 say 10 instead of 5. Twice the pitch-kit and QA runtime for the pilot.

## ADR-010: Delivery defaults
- Date: 2026-11-18 · Status: accepted (owner approved the default)
- Decision: `deliveryFeeCents = 399`, `freeDeliveryOverCents = 3500`, `deliveryRadiusKm = 10`. If the source data advertises "✓ Free Delivery", the default fee is **0** so the demo doesn't contradict what the restaurant already offers. `brand.json` can override all three.
- Consequences: The import parses the `✓ …` flags out of `menu_categories` into structured fields.

## ADR-011: Import Québec standalone restaurants by default
- Date: 2026-11-18 · Status: accepted (owner approved the default)
- Context: Of the 338 standalone rows, 30 are in the US (MA, NH, RI) and 4 in Ontario. US sites would need USD, US sales tax and English as the default language, which spec 001 doesn't cover.
- Decision: `pnpm import` defaults to `type=standalone` **and** `province=QC` (308 rows). The `--province <code|all>` and `--include-chains` flags widen the scope. Schemas keep `currency: 'CAD'|'USD'` and a tax table by region so other regions can be added later.
- Consequences: The T012 *Done when* target becomes 308 restaurants (338 with `--province all`).

## ADR-012: A single `SITE_MODE` switch replaces `DEMO_MODE` and `PRODUCTION_MODE`
- Date: 2026-11-18 · Status: accepted (owner approved the default)
- Context: Two booleans allow contradictory states (both true, or both false).
- Decision: There is one build-time variable, `SITE_MODE=demo|production`, and it defaults to `demo`. Any missing or unknown value builds as `demo`. "Demo mode" in the docs means `SITE_MODE=demo`.
- Consequences: Constitution §2.6, spec US-6 AC4 and CLAUDE.md are reworded to match. Production mode stays unreachable in spec 001 apart from its test.

## ADR-013: Demo URL tokens live in a generated `deploy.json`
- Date: 2026-11-18 · Status: accepted (owner approved the default)
- Context: Plan §8 stored the URL token in `brand.json`, but `brand.json` is manual and tooling must never write it.
- Decision: Tooling creates `content/restaurants/<slug>/deploy.json` with `{ "token": "<8-char base32>" }` the first time a demo is built, and never changes an existing token. Rotating a token is a manual delete followed by a rebuild.
- Consequences: Demo URLs stay stable, and `brand.json` stays purely manual.

## ADR-014: The private gallery lives at `/gallery/`
- Date: 2026-11-18 · Status: accepted (owner approved the default)
- Context: Astro ignores page files that start with `_`, so `/_index` would need special handling.
- Decision: The gallery is built to `dist/gallery/` and protected by Cloudflare Zero Trust Access on `/gallery*`.
- Consequences: T044 and T061 refer to `/gallery/`.

## ADR-015: Gate 2 follows T006; logo download follows T013
- Date: 2026-11-18 · Status: accepted (owner approved the default)
- Context: PROMPT.md asks for Phase 0 (T001–T006, including a green CI run) before Gate 2, but `tasks.md` placed the gate before T005. T003b needs the pilot list and the polite fetcher, which only exist after T012 and T013.
- Decision: Gate 2 now sits after T006. T003b moves to Phase 1 as T016, after T015.
- Consequences: The owner reviews the plan with working tooling and CI.

## ADR-016: Checkout never persists customer data
- Date: 2026-11-18 · Status: accepted (owner approved the default)
- Context: The cart (NFR-5) and "reorder last order" (US-5 AC4) use local storage, while constitution §2.1 forbids storing PII.
- Decision: Local storage holds only cart lines and the last order's line items (item ids, options, quantities). Customer name, phone, email, address and notes stay in memory and are discarded after the demo confirmation. An e2e test checks that local storage has no customer fields after checkout.
- Consequences: Covered by T029.

## ADR-017: Stack refinements at Gate 2
- Date: 2026-11-18 · Status: accepted (owner approved at Gate 2, 2026-11-18)
- Context: T004 pinned versions and re-checked the proposed stack.
- Decision:
  - **TypeScript 6.0.3, not 7.x.** TypeScript 7 is out, but `typescript-eslint` 8.73 supports only TypeScript < 6.1. Revisit when it supports 7.
  - **No `undici` or `p-limit`.** Node 26 ships `fetch`, and `p-limit` limits concurrency, not request rate. A tiny in-repo limiter (one request at a time, ≥ 1 s apart) enforces constitution §2.5 directly and is unit-tested.
  - **Tailwind 4 through `@tailwindcss/vite`**, the supported Astro integration for Tailwind 4.
  - **`@axe-core/playwright`** runs axe inside the existing Playwright e2e tests.
  - Packages are installed in the task that first needs them, at the versions pinned in plan §2.1.
  - Until T020, CI runs e2e and Lighthouse against a static "empty demo" fixture (plan §12).
- Alternatives: TypeScript 7 without type-aware lint rules (weaker linting); keeping `p-limit` (doesn't enforce a rate).
- Consequences: Fewer dependencies. A TypeScript 7 upgrade will be its own task later.

## ADR-018: Data commands use a `data:` prefix
- Date: 2026-11-18 · Status: accepted (agent; no product impact)
- Context: `pnpm import`, `pnpm fetch` and `pnpm deploy` are pnpm built-ins, so a package script with those names never runs.
- Decision: The commands are `pnpm data:import`, `pnpm data:fetch`, `pnpm data:parse` and `pnpm demos:deploy`. Other names stay as in plan §9.
- Consequences: Plan §9, tasks and CLAUDE.md use the new names.

## ADR-019: Field ownership in `restaurant.json`
- Date: 2026-11-18 · Status: accepted (agent)
- Context: `data:import` (CSV, T012) and JSON-LD enrichment (T015) both write `restaurant.json`. Re-running the import must be idempotent (US-1 AC3) and must not erase enrichment.
- Decision: The import owns the CSV fields. Enrichment owns `offers`, `cuisine` and `deliveryArea`, plus `hours` once it sets `enrichedAt`. On re-import, enrichment-owned fields are kept. A file whose content is unchanged is not rewritten, so `importedAt` and git stay quiet.
- Consequences: The schema gains `enrichedAt?` and `deliveryArea?` (T015).

## ADR-020: Ignore the CSV "✓ Free Delivery" flag for delivery fees
- Date: 2026-11-18 · Status: accepted (owner confirmed at Gate 3, 2026-11-18); supersedes the free-delivery clause of ADR-010
- Context: All 453 rows carry "✓ Free Delivery", and the phrase appears nowhere in the menu pages' visible text. It's a listing label, not a per-restaurant fact. Under ADR-010 every demo would show a $0 fee, and the free-delivery progress bar (US-5 AC3) would never appear.
- Decision: `features.freeDelivery` is still parsed and stored, but the delivery fee default is $3.99 for everyone (free over $35, ADR-010). A restaurant that really delivers free gets `"deliveryFeeCents": 0` in `brand.json`.
- Consequences: The pitch review should confirm each pilot's real delivery fee.

## ADR-021: Use each restaurant's published delivery area
- Date: 2026-11-18 · Status: accepted (agent)
- Context: The JSON-LD `serviceArea` holds the real delivery zone: a circle (`"10 km"`, sometimes `"3 km km"`) or a polygon of lat/lng points. US-3 AC5 assumed a flat 10 km radius.
- Decision: Enrichment (T015) stores `deliveryArea` as `{kind: 'circle', radiusKm}` or `{kind: 'polygon', points}`. The delivery check uses it. Without it, or when `brand.json` sets `deliveryRadiusKm`, a radius around `geo` is used (default 10 km).
- Consequences: `geo.ts` needs point-in-polygon (T021); spec US-3 AC5 is updated. The demo's out-of-zone message matches what the restaurant really serves.

## ADR-022: Gate 3 outcomes: pilot list confirmed, menu overrides added
- Date: 2026-11-18 · Status: accepted (owner, Gate 3)
- Decision:
  - **Pilot (ADR-009)** as proposed in `docs/pilot-proposal.md`: `ozias-pizza`, `mirano-pizza`, `centre-pizza`, `ibo-pizza`, `dominic-sous-marins`, `casa-la-pizza`, `restaurant-le-surfin`, `vincent-sous-marins-pat`, `champlain-pizza`, `restaurant-paragon-saint-leonard`.
  - **Menu overrides:** an optional, hand-written `content/restaurants/<slug>/menu-overrides.json` is applied by `data:parse` after parsing. It can change an item's name, description, price or options, hide items or sections, and replace the assumed options for a whole section. Tooling never writes it, like `brand.json`. Spec US-2 AC5, task T017.
  - **The 25 listings with no menu** are deferred. They're not part of spec 001 and are tracked in `docs/pilot-proposal.md`.
- Consequences: Corrections survive re-parsing; the assumed pizza sizes can be replaced per restaurant once the real ones are known.

## ADR-023: Checkout in demo mode: postal-code zone check, default prep times, PII-free confirmation
- Date: 2026-11-18 · Status: accepted (agent; within plan §6 and ADR-016)
- Context: Checkout (T027) needs an address-in-zone check, pickup/delivery times and a confirmation page. Constitution §2.1 forbids network requests carrying form data and stored PII; the plan calls for "a small mocked lookup (postal-code centroid)" instead of a geocoding API.
- Decision:
  - **Zone check by FSA.** `pnpm data:fsa` derives forward-sortation-area centroids (mean lat/lng of the listings in each FSA) from `data/raw/restomenu_restaurants.csv` into `site/src/data/fsa-centroids.json` (169 FSAs). The checkout embeds only those near the restaurant and tests the centroid against the delivery zone (ADR-021). An FSA we have no data for is estimated from its postal district (the mean of the known FSAs sharing its first two characters, e.g. `H3`): it is refused only when that estimate is farther than the zone's reach plus 10 km; otherwise it is *unknown* and allowed with "we'll confirm by phone". (Found by T029: H3A, downtown Montréal, isn't in our data and was being accepted for a 10 km zone 30 km away.) Out of zone blocks delivery and offers pickup. Coarse by design; spec 002 replaces it with real geocoding.
  - **Times.** Slots every 15 min from the opening hours in Montréal time; prep time defaults to 20 min (pickup) and 45 min (delivery); ASAP only while the kitchen can still make the order before closing; when closed, the next two days with hours are offered.
  - **Submit.** `DemoSubmitter` validates the `OrderPayload` (packages/schema) and returns a `D-####` number after a short delay. No request is made.
  - **Confirmation.** Checkout writes a confirmation record with no customer fields (number, time, lines, totals, payment) to `sessionStorage`, empties the cart and navigates to `/<lang>/confirmation/`. Name, phone, email and address only ever live in memory (ADR-016).
- Consequences: Prep times become `brand.json` settings if a pilot needs different ones. The e2e suite asserts no non-GET request during checkout (T027, again in T029).

## ADR-024: Gate 4 outcomes: demo approved with the suggested defaults
- Date: 2026-11-18 · Status: accepted (owner, Gate 4)
- Decision: The ozias-pizza demo is approved. The defaults stay for now and the owner will update them if needed: assumed pizza sizes (+3/+6/+9 $) and extras (1,50–2,00 $) until real prices go into `menu-overrides.json`; prep times of 20 min (pickup) and 45 min (delivery); the privacy and terms templates, which need review before any site takes real orders (spec 002).
- Consequences: Phase 3 starts (T030).

## ADR-025: SEO and link-preview details (T036–T037)
- Date: 2026-11-18 · Status: accepted
- Decision:
  - `SITE_MODE=production` requires `SITE_URL=https://…`; without it, the build fails. Demos ignore `SITE_URL`, so a demo can never emit canonical URLs, hreflang links or absolute JSON-LD URLs. `pnpm test:modes` checks this in CI.
  - JSON-LD: `Restaurant`, plus the full `Menu` on the menu page only, so the home page stays small. Items listed at $0.00 get no price.
  - OG images are 1200×630 PNGs, built per language by `sharp` at build time. They use generic font stacks because librsvg can't load the woff2 fonts. Demo images carry "Website concept by Haven Studios", so a shared link can't pass for the restaurant's official site.
  - Crawlers need an absolute `og:image` URL. In production that's `SITE_URL`; for demos it's `DEMO_ORIGIN` (https only), which is set once the Cloudflare host exists (T061). Until then the URL is root-relative, so the image appears on the site but not in link previews.
- Consequences: T061 must set `DEMO_ORIGIN` in the deploy build.

## ADR-026: Demos use the free `pages.dev` address
- Date: 2026-11-18 · Status: accepted (owner chose the free option)
- Decision: Demos are served from `https://haven-demos.pages.dev/<slug>-<token>/`, with no custom domain and no domain purchase. Cloudflare Zero Trust Access (free plan) protects `haven-demos.pages.dev/gallery*`. `DEMO_ORIGIN=https://haven-demos.pages.dev`.
- Consequences: Costs nothing. Link previews and pitch materials show the `pages.dev` address. A custom domain can be added later by attaching it to the same Pages project and changing `DEMO_ORIGIN`, with no code change. Client production sites still go on the clients' own domains (ADR-005).

## ADR-027: Template per cuisine; logo colours, refined (Gate 5)
- Date: 2026-11-19 · Status: accepted (owner: "go with your suggestions… a more natural aesthetic, not a generic look; don't set the colours by hand")
- Decision:
  - Default template when `brand.json` sets none (`site/src/lib/template.ts`): Classic for pizzerias and anything unlisted; Modern Bold for subs and burgers; Fresh Market for Greek, Lebanese, Indian, sushi, Thai and Vietnamese. The main cuisine comes from the name when it says so ("Sous-Marins", "Burger", "Sushi", "Souvlaki"), else the first cuisine tag. Nearly every casse-croûte lists pizza first, so the name is the better signal. `brand.template` is no longer defaulted by the schema.
  - Logo colours win over template colours, refined in OKLCH (`brandColors` in `tokens.ts`). The hue is kept; lightness and chroma are clamped to a calm range (no neon, no mud). Background, surface, text, muted and banner neutrals carry a trace of the brand hue, so each site feels like the restaurant's own rather than a stock template. The template still sets layout, radii, type and light/dark. Colours set in `brand.json` are used as given. The AA guard runs last.
  - No colours are set by hand for the pilots.
- Consequences: All 10 pilots get distinct, cohesive palettes with no manual work. Pilot templates: the two sous-marins shops use Modern Bold; the rest use Classic. Le Surfin stays Classic because its name and tags lead with pizza. A logo with no colour (Dominic Sous-Marins) uses the template defaults. `test:templates` now checks the computed theme against the refined palette.

## ADR-028: How the web-presence audit finds and scores sites (T051)
- Date: 2026-11-19 · Status: accepted (agent; within the spec, no owner decision needed)
- Decision:
  - **Finding the site:** `brand.json currentSite` wins. Otherwise the audit tries domains built from the name (`oziaspizza.com`, `ozias-pizza.ca`, …) and accepts one only when it resolves, its robots.txt allows the home page, and the page shows the restaurant's phone number. There is no search-engine scraping, which would break search engines' terms. Guesses are marked `source: "guessed"`.
  - **Politeness:** home page and robots.txt only, one request per second, the project's generic user agent. Lighthouse loads the page once, as a visitor would.
  - **Scoring:** Lighthouse mobile defaults. The demo's run skips `is-crawlable`, because demos are noindexed on purpose (ADR-012) and the client's production site will not be. The demo is scored from the local build until it is deployed; pass `DEMO_ORIGIN` for the public address in the report.
  - **Ordering** is reported as direct, third-party or none. The platform's name is never shown on the one-pager (constitution: no implied affiliation).
- Consequences: Pilot audits found 6 of 10 sites. Restaurants with no site found get "no website found", which is itself a pitch point. A wrong or missing guess is fixed by setting `currentSite` in `brand.json`.

## ADR-029: A shared AI food-photo library fills the demos (owner request, 2026-11-19)
- Date: 2026-11-19 · Status: accepted (owner: "we need pictures of pizzas, lots of them… AI-generated… all of the above, I want the sites filled with pictures")
- Context: ADR-008 allows stock or AI food images, but the site had no photos beyond logos. The owner reviewed the live demos at Gate 6 and asked for many photos.
- Decision:
  - About 100 AI-generated food photos, made on the owner's Higgsfield account, live in `content/photos/` with a `library.json` that records each photo's dish, alt text (FR/EN) and provenance (model, prompt, date, `kind: "ai"`). Every demo shares them.
  - Photos appear everywhere: the home hero, menu section banners, menu item thumbnails, best-seller cards and the item sheet.
  - A dish is matched to a photo by keywords in the item or section name (`site/src/lib/photos.ts`). The setting (dark wood or light marble) is picked from a hash of the slug, so neighbouring demos differ; a dish shown twice on a page alternates between its two photos. Items with no match get none, so a photo never shows the wrong dish.
  - Photos are illustrative: the menu says so ("Photos à titre indicatif" / "Photos for illustration"). A restaurant's own photos replace them later (ADR-008 c).
  - The performance budgets still apply (LCP < 2 s on simulated 4G). The hero is the only eager photo: AVIF/WebP at quality 40 under its gradient. Every other photo is deferred: its sources are set about 600 ms after `load`, at the next idle moment, then load lazily. Each distinct photo's srcset is written once per page, keeping the menu HTML near its old size. Banners are cropped to their shape at build time, and the first section's banner is hidden on phones. Measured: menu LCP is back to its pre-photo baseline, home went from 1.9 s to 1.5 s. Without JS, deferred photos don't show; the ordering flow needs JS anyway.
- Consequences: About 60 Higgsfield credits (116 photos: 55 dishes × 2 settings + 6 heroes, GPT Image at medium quality). The repo grows by a few MB of source images. `brand.json` can name a hero photo or switch photos off (`photos: false`).

## ADR-030: Gate 6 approved; studio contact without a phone number
- Date: 2026-11-19 · Status: accepted (owner)
- Context: The owner reviewed the live demos with photos ("the pictures look really good"), added the One-time PIN login to Zero Trust, and supplied the studio contact details, asking to drop the phone number for now.
- Decision:
  - `content/studio.json`: email `samueliden57@gmail.com`, website the owner's LinkedIn profile. The `phone` field is removed from the `Studio` schema and the one-pager's contact line; a pitch document is complete with name, email and website.
  - Gate 6 is approved; Phase 7 starts.
- Consequences: The pitch PDFs lose their BROUILLON/DRAFT watermark. A phone number can come back later as an optional field.

## ADR-031: Menu names typed in capitals are set in sentence case (T070)
- Date: 2026-11-19 · Status: accepted (agent; a data-quality fix within US-2)
- Context: The pilot review found menus typed with caps lock: Centre Pizza has about 50 names like "PIZZA AU POULET", and Ozias, Le Surfin and Vincent have shouted section titles. Next to the other items they read as shouting and look unfinished. Fixing them one by one in `menu-overrides.json` doesn't scale to 300 restaurants.
- Decision: `data:parse` passes every section and item name and description through `tidyCase`. A text with no lowercase letters becomes sentence case. Numbers, sizes ("16\"", "2LT") and a short list of food acronyms (BBQ, BLT, XL…) stay as they are. Any text that already has a lowercase letter is left exactly as written. `menu-overrides.json` still wins for proper names that lose their capitals.
- Consequences: Re-parsed pilots changed only in letter case. Item ids, prices and options are unchanged, and so is photo matching, which ignores case. Other restaurants pick up the fix the next time they are parsed.

## Retrospective: spec 001 demo-site factory (T071, 2026-11-19)
- **Delivered:** 54 commits over two days. A data pipeline (308 Québec restaurants imported; menus fetched politely and parsed FR+EN), one Astro codebase with three templates, a full demo ordering flow, SEO, a pitch kit, batch builds, QA and a private Cloudflare deploy. All 10 pilots are live and noindexed, with 40/40 e2e and Lighthouse 99–100 in every category. No real order and no customer data can leave a demo.
- **What worked:**
  - Spec-driven tasks with gates. The owner made a handful of clear decisions (ADR-009, 022, 024, 027, 029, 030), and the agent ran the rest without stopping.
  - Treating a restaurant as data. Every pilot fix in T070 was either a parser rule (ADR-031) or a hand-written `menu-overrides.json`, never a code fork.
  - Budgets enforced in CI. The photo request (ADR-029) would have quietly broken LCP. The gate caught it, and deferred loading kept both the photos and the 2 s budget.
- **What was harder than planned:**
  - The menu source mixes formats: shouted names, $0 drinks, duplicates, and pizza sizes hidden behind a modal. Assumed sizes (S–XL) are still on 24–59 items per pilot. Confirming them is the first job for every signed client.
  - Image generation needed retries and low concurrency (2 jobs).
  - `pnpm qa` reuses existing builds, so it can test stale pages after a data change. T070 hit this. Rebuild with `pnpm demo:build` first; spec 002's tooling should rebuild when the content is newer than the build.
- **Not done in spec 001:** no pilot has been pitched yet, so `data/leads.csv` has no outcomes (all 10 are `demo-built`). Record them with `pnpm lead <slug> pitched|won|lost "note"` as the pitches happen. The first pitches should inform spec 002's priorities.
- **Carried into spec 002:** real payments, kitchen order delivery, order storage, refunds, Law 25 data handling, the domain cut-over (ADR-005), real menu options (sizes and drink prices from the restaurant), the restaurant's own photos (ADR-008 c), and real geocoding for delivery zones (ADR-023).

## ADR-032: Spec 002 interview answers (owner, 2026-11-19)
- Date: 2026-11-19 · Status: accepted (owner answers); spec draft awaiting approval
- Decision: For `specs/002-production-ordering/spec.md`:
  - **Payments:** card online and pay on pickup or delivery; each restaurant chooses.
  - **Kitchen:** email and SMS alerts plus a tablet kitchen screen; no printers.
  - **Menu:** Haven Studios edits it for the restaurant; no owner dashboard.
  - **First launch:** one restaurant live.
  - **Pricing:** a setup fee plus a monthly fee, billed outside the site; no per-order fee.
  - **Delivery:** third-party couriers.
  - **Marketing:** opt-in consent only, with an export.
  - **Domain:** the restaurant's existing domain.
- Consequences: Courier delivery replaces spec 001's restaurant-driver model (own zone and fee) as the live delivery mode. Open points are marked `[NEEDS CLARIFICATION]` in the spec.

## ADR-033: Spec 002 approved; open points resolved
- Date: 2026-11-19 · Status: accepted (owner: "Spec approved, go with your suggestions for the open points")
- Decision:
  - **Unaccepted orders:** the restaurant is alerted again at 5 minutes; the operator is told at 10 minutes.
  - **First-launch target:** 100 online orders in the first 60 days, with none lost.
  - **Delivery fee:** a flat fee set by the restaurant. The restaurant absorbs any difference from the courier's price, and its report shows courier costs.
  - **Own drivers:** supported as an alternative to couriers (zone and fee, as in the demo).
  - **Retention:** orders are kept 6 years. Customer contact details are erased after 90 days, unless the customer opted in to marketing.
  - **Menu changes:** same day if asked before 15:00. Sold-out items and pausing are instant, from the kitchen screen.
  - **Owner reporting:** a weekly emailed report with a spreadsheet; no owner login.
  - **Availability:** 99.9% monthly during opening hours, monitored automatically; support replies within 1 hour during opening hours.
  - **Law 25:** the restaurant is the responsible party and Haven Studios its processor, under a written agreement. A lawyer reviews it before launch.
  - **Fees:** one plan, billed outside the site.
- Consequences: Spec 002 has no open markers. T071 is complete and spec 002 becomes the active spec; `plan.md` is next and needs the owner's approval.
