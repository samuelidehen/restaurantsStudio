# Implementation Plan 001 — Restaurant Demo Site Factory

- **Status:** Approved at 🚦 Gate 2 (2026-11-18). Stack changes: ADR-017.
- **Spec:** `./spec.md` · **Tasks:** `./tasks.md` · **Decisions:** `../../docs/status/decisions.md`

## 1. Architecture overview

```
data/raw/restomenu_restaurants.csv ──► [import] ──► content/restaurants/<slug>/restaurant.json
                                              │
order.restomenu.com/{fr,en}/<slug>/menu ──► [fetch] ──► .cache/html/<slug>.<lang>.html
                                              │
                                          [parse] ──► content/restaurants/<slug>/menu.json
                                              │
             content/restaurants/<slug>/brand.json (manual overrides, never overwritten)
                                              │
                                          [validate: Zod] ──► fail loudly per slug/field
                                              │
                                          [build: Astro, one static site per slug]
                                              │
                          dist/<slug>-<token>/   +   dist/gallery/ (private, ADR-014)
                                              │
                [screenshots + audit + flyer]  ──► pitch-kit/<slug>/
                                              │
                                          [deploy] ──► static host (noindex)
```

The approach is one codebase and a data-driven build. A restaurant is a folder of JSON files, never a fork of the code.

## 2. Tech stack
| Concern | Choice | Why |
|---|---|---|
| Site framework | **Astro 7**, static output | Zero JS by default (hits the JS budgets), first-class i18n routing, content collections |
| Interactive islands | **Preact** + `@preact/signals` | Cart, item sheet and checkout at about 4 KB runtime |
| Styling | **Tailwind CSS 4** through `@tailwindcss/vite` + CSS custom-property design tokens | Per-restaurant theming via tokens |
| Validation | **Zod** | One schema shared by the importer, parser and build |
| Scraping | Node's built-in `fetch` + **cheerio**, plus a small in-repo rate limiter (one request at a time, ≥ 1 s apart) | Same language as the site; HTML is server-rendered (no headless browser needed). `undici` and `p-limit` dropped (ADR-017) |
| i18n | `src/pages/[lang]/…` with `getStaticPaths` (`fr`, `en`); the demo root redirects to `/fr/`; JSON catalogs `src/i18n/{fr,en}.json` + `t()` (a unit test keeps keys and placeholders in sync) | Constitution §4. Simpler than Astro's i18n router with a per-demo `base` |
| Maps | Static map image (OpenStreetMap tiles via a lightweight static render) or Leaflet loaded lazily on interaction | Keeps LCP low |
| Testing | **Vitest** (unit), **Playwright** (e2e, screenshots), **@lhci/cli** (Lighthouse budgets), **@axe-core/playwright** (a11y) | Constitution §5 |
| Pitch PDF | Playwright `page.pdf()` from an HTML template | No extra dependency |
| QR codes | `qrcode` npm | Flyer generation |
| Package manager | **pnpm** | Fast, strict |
| Hosting | **Cloudflare Pages** (ADR-007): private GitHub repo; `wrangler pages deploy dist` from GitHub Actions; `_headers` → `X-Robots-Tag: noindex, nofollow`; Cloudflare Zero Trust Access protects `/gallery*` (ADR-014); `*.pages.dev` until `demos.<domain>` is set | Free, fast, real headers, private |
| Production readiness | `OrderSubmitter` interface (`DemoSubmitter` now, real adapter in spec 002) | ADR-005, FR-PROD-1 |
| CLI | `tsx` scripts behind `pnpm` commands | Simple and typed |
| Lint/format | ESLint 10 (flat config) + `typescript-eslint` + Prettier; `lint-staged` + `simple-git-hooks` pre-commit | Constitution §6 |

### 2.1 Pinned versions (2026-11-18)
Exact versions are pinned in `package.json` and locked in `pnpm-lock.yaml`. Upgrades are deliberate, one tool per commit.

| Tool | Version | Note |
|---|---|---|
| Node | 26 (`.nvmrc`), 26.13.1 locally | `engines.node >= 26` |
| pnpm | 12.21.0 | `packageManager` field |
| TypeScript | **6.0.3** | Not 7.x: `typescript-eslint` 8.73 supports TypeScript < 6.1 only (ADR-017) |
| ESLint / `@eslint/js` / `typescript-eslint` | 10.15.0 / 10.0.1 / 8.73.0 | |
| Prettier / `eslint-config-prettier` | 3.10.1 / 10.1.8 | |
| Vitest | 5.1.0 | 5.1.1 was under a day old and failed pnpm's minimum-release-age policy |
| Playwright (`@playwright/test`) | 1.65.1 | Chromium only in CI |
| `@axe-core/playwright` | 4.14.0 | |
| `@lhci/cli` | 0.16.1 | |
| `tsx` | 4.23.15 | |
| `lint-staged` / `simple-git-hooks` | 17.6.1 / 2.14.0 | |
| Zod | 4.6.7 | Phase 1 |
| cheerio | 1.2.0 | Phase 1 |
| Astro / `@astrojs/preact` | 7.4.12 / 6.1.6 | 7.4.13 failed the minimum-release-age policy |
| Preact / `@preact/signals` | 11.2.0 / 2.11.4 | Phase 2 |
| Tailwind / `@tailwindcss/vite` | 4.3.5 / 4.3.5 | Phase 2 |
| `qrcode` | 1.5.4 | Phase 5 |
| `wrangler` | 4.164.0 | Phase 6 |

Each package is added in the task that first needs it, at the version above. If a newer version exists by then, record the bump in the task's commit message.

## 3. Repository layout
```
.
├── CLAUDE.md                     # agent memory + SDD rules
├── PROMPT.md                     # kickoff prompt (kept for reference)
├── specs/
│   ├── constitution.md
│   └── 001-demo-site-factory/{spec,plan,tasks}.md
├── docs/status/
│   ├── progress.md               # live status board
│   ├── decisions.md              # ADR log
│   └── session-log.md            # one entry per working session
├── data/
│   ├── raw/restomenu_restaurants.csv
│   └── leads.csv                 # pitch tracker
├── content/restaurants/<slug>/
│   ├── restaurant.json           # generated by import
│   ├── menu.json                 # generated by parse
│   ├── brand.json                # MANUAL overrides (template, colours, logo, hero, copy)
│   ├── deploy.json               # generated once: { token } for the demo URL (ADR-013)
│   ├── menu-overrides.json       # MANUAL menu corrections, applied by data:parse (ADR-022)
│   └── assets/                   # logo, hero, food photos (+ assets.json provenance)
├── packages/
│   ├── schema/                   # Zod schemas + inferred types (single source of truth)
│   ├── ingest/                   # import-csv, fetch-menu, parse-menu, audit-site
│   └── pitch/                    # screenshots, audit report, flyer
├── site/                         # Astro app (templates, islands, i18n)
│   ├── src/templates/{classic,modern,fresh}/
│   ├── src/islands/{Cart,ItemSheet,Checkout,OpenStatus,DeliveryCheck}.tsx
│   ├── src/lib/{money,hours,tax,geo,cart}.ts
│   └── src/i18n/{fr,en}.json
├── tests/{unit,e2e,fixtures}/
├── .cache/                       # gitignored raw HTML
└── dist/                         # gitignored build output
```

## 4. Data model (Zod, in `packages/schema`)
Implemented in T010 as `@rdsf/schema`. The code is authoritative; this is a summary. Every object is strict (unknown keys fail), text is `Localized` (`{fr, en}`, both non-empty), and asset paths must be local (ADR-006).
```ts
Restaurant {
  slug: string;   // exactly as in the source URL; a few use capitals/underscores (`Pizza-St-Michel`)
  name: string; phone: string;   // normalised to `(819) 825-0825`
  address: { street; city; province; postal; country };
  geo: { lat: number; lng: number };
  hours: { day: 'Mon'|…|'Sun'; opens: 'HH:MM'; closes: 'HH:MM' }[];
    // closes may pass midnight; a day may repeat (split shifts); a missing day = closed.
    // The source writes late closes as `Thu 11:00-24:00; Fri 00:00-01:00`; import merges them
    // into `Thu 11:00-01:00`. Suspicious values (opens 03:00, 00:00-00:00, > 20 h) go to the import report.
  payment: string[]; offers: Offer[]; cuisine: string[];
  features: { freeDelivery: boolean; cash: boolean; paypal: boolean };  // parsed from the CSV's "✓ …" flags; freeDelivery is unreliable (ADR-020)
  enrichedAt?: string;                         // set by T015; see field ownership, ADR-019
  deliveryArea?: { kind:'circle'; radiusKm } | { kind:'polygon'; points:{lat;lng}[] }  // JSON-LD serviceArea (ADR-021)
  sourceUrl: string; type: 'standalone'|'multi-location'; importedAt: string;
}
Menu {
  slug; fetchedAt; currency: 'CAD'|'USD';
  sections: { id; name: {fr; en}; description?: {fr; en}; imageRef?; items: Item[] }[]
}
Item {
  id; name: {fr; en}; description?: {fr; en};
  priceCents: number | null; priceIsFrom: boolean;
  options: OptionGroup[];                      // sizes, toppings…
  tags: ('popular'|'spicy'|'vegetarian'|'new')[];
  flags: ('missing-price'|'assumed-options'|'needs-review')[];
}
OptionGroup { id; name:{fr;en}; min; max; source:'scraped'|'assumed'|'manual';
              choices: { id; name:{fr;en}; priceDeltaCents }[] }
Offer { id; title:{fr;en}; description?:{fr;en}; percentOff?: number; validThrough?: string }  // JSON-LD makesOffer; % read from the text
Brand { template:'classic'|'modern'|'fresh' = 'classic'; colors?:{primary?;accent?;bg?;text?};
        fonts?:{heading;body}; logo?; hero?; tagline?:{fr;en};
        deliveryFeeCents?; freeDeliveryOverCents?; deliveryRadiusKm?;
        bestSellers?: itemId[]; upsellSections?: sectionId[]; showAppComparison = true;
        currentSite?: url }                    // brand.json: all optional, `{}` is valid
        // unset delivery fields fall back to DELIVERY_DEFAULTS (ADR-010): 399 / 3500 / 10 (free-delivery flag ignored, ADR-020)
Deploy { token: string }                       // deploy.json, generated once (ADR-013)
MenuOverrides { items?: { [itemId]: { name?; description?; priceCents?; options?; hidden? } };
                sections?: { [sectionId]: { hidden?; options? } } }   // manual (ADR-022)
Lead { slug; status: 'not-contacted'|'demo-built'|'pitched'|'follow-up'|'won'|'lost'; contact?; lastTouch?: YYYY-MM-DD; notes? }

// Invariants enforced by the schema: priceCents null ⇒ 'missing-price' flag; any assumed option
// group ⇒ 'assumed-options' flag; item ids unique per menu; option group min ≤ max and min ≤ choices.
// validate() / parseOrThrow() report errors as "<slug>/<file> is invalid: - <field.path>: <message>".
```

## 5. Parsing notes (verified 2026-11-18 on `/en/ozias-pizza/menu`)
- Each page has a `<script type="application/ld+json">` containing a schema.org `Restaurant`: name, telephone, address, geo, `openingHoursSpecification`, `makesOffer` (deals), `servesCuisine`, `priceRange`, `image`.
- Sections are anchors with `id="<section-slug>"`, and the container has `data-src` (section image) and `h3` (name) + `p` (description).
- Items are `.menu-item[data-section][data-item]` > `dl` > first `dt` = name, `dd` = description, last `dt` = price text (`$15.49`). The price is often the starting price; options are loaded in a modal and **are not in the static HTML**.
- `<meta name="keywords">` lists the section names, which is useful as a cross-check.
- Pair FR and EN by `data-item`.
- `sitemap.xml` → per-restaurant sitemaps (one per slug). This is how the CSV was built.
- Fixtures (T011, verified 2026-11-18): `tests/fixtures/menus/{ozias-pizza,nouveau-delhi,yama-sushi}.{fr,en}.html`; 170 / 124 / 133 items; FR and EN `data-item` sets are identical. See its README.
- Item elements carry extra classes: `<div class="col-md-4 menu-item border-bottom border-right" data-section data-item>`. Select with `.menu-item[data-item]`, not by the exact class string.
- JSON-LD `makesOffer` is a **single object** when present (not an array) and is absent when there is no deal: `{ name, description, validFrom, validThrough, … }`. The 10% value lives only in the text ("10% de réduction…"), so `percentOff` is parsed from the name (T015).
- JSON-LD `image` points to `cdn.restomenu.com/web/img/place/<id>/<hash>.png`, probably the logo; T016 confirms it before use.
- Prices are always `$NN.NN`, even on the FR page. `$0.00` means "price depends on options" (e.g. drinks): stored as `priceCents: null` + `missing-price`.
- Descriptions are often empty (`<dd>` with no text). JSON-LD `servesCuisine` is always `"mixed"`, so cuisine is inferred from section names (T015).
- Section id = the anchor id (`pizza-1`), identical in FR and EN; sections pair by `data-section`, items by `data-item`.
- Assumed pizza options (T014): single-pizza sections (name matches "pizza" but not combo / 2-for-1 / trio / family / special / sushi) get S/M/L/XL (+$0/+3/+6/+9) and up to 5 extra toppings; the listed price is the small size (`priceIsFrom: true`).
- Pages embed a Google Maps key, session token, CSRF token and analytics ID. Fixtures are scrubbed (`pnpm fixtures:scrub`); the `.cache/` copies are gitignored.

## 6. Key logic modules (pure and unit-tested)
- `money.ts`: cents ↔ locale strings; FR `15,49 $`, EN `$15.49`.
- `tax.ts`: QC GST 5% + QST 9.975% on the subtotal after discount; table by province/state.
- `hours.ts`: open/closed status, next opening, past-midnight closing, America/Toronto timezone, holiday override hook.
- `geo.ts`: haversine distance and point-in-polygon → in delivery zone (circle or polygon, ADR-021)? Address geocoding in the demo uses a small mocked lookup (postal-code centroid) so no API key is needed. The lookup is FSA centroids from our own listings (`pnpm data:fsa`); unknown FSAs are confirmed by phone, not refused (ADR-023).
- `cart.ts`: add/remove/qty, option pricing, discount (offer %), delivery fee/threshold, tip, totals. Persisted per slug. Totals rules: the discount is a % of the food subtotal; the delivery fee is waived once the food subtotal *before* the discount reaches the threshold (what the diner sees); taxes apply to discounted food + delivery fee; the tip is a % of discounted food (or a fixed amount) and is not taxed. Storage holds menu lines and pickup/delivery only (ADR-016).
- `upsell.ts`: choose 3 suggestions from configured sections that are not already in the cart.

## 7. Templates & UX
- Mobile-first. Sticky bottom bar (Order · Call). Sticky category chips on the menu, with scroll-spy.
- Item sheet: a bottom sheet on mobile and a dialog on desktop; focus-trapped; Esc closes it.
- Home order: Hero (name, open status, Order CTA) → Deal strip → Best-sellers carousel → Why order direct → Menu teaser → Hours + map + delivery area → Reviews CTA → Footer (NAP, hours, socials, language toggle).
- Each template is a set of layouts + token defaults; components are shared.
- Images: AVIF/WebP via `astro:assets`, explicit dimensions, lazy below the fold, hero `fetchpriority=high`.
- Food photos (ADR-029): a shared AI library in `content/photos/` (`pnpm photos:generate`). `dishes.ts` lists each dish's match words, alt text and prompt. `photos.ts` matches item and section names to dishes: a strong word in the name wins, then a dish the section holds ("Steak" under "Sous-marins" → steak sub), then the section, then weak hints. Unmatched items get no photo. `site-photos.ts` resolves photos at build time. Placements: full-bleed hero behind an ink gradient, best-seller cards, menu-teaser tiles, section banners, 112 px item thumbnails with the add button on top, and the item sheet (720 px WebP via `getImage`). Each place says "Photos à titre indicatif". Only the hero loads eagerly. The rest are deferred until after load (Photo.astro `defer`, ADR-029) so they never compete with LCP.

## 8. Demo safety implementation
- `SITE_MODE=demo` is the default and is read at build time (ADR-012); a missing or unknown value means `demo`. It causes:
  - the banner component (cannot be dismissed, and is less than 40px tall);
  - `<meta name="robots" content="noindex,nofollow">` and a `_headers` rule `X-Robots-Tag: noindex, nofollow`;
  - no sitemap and `robots.txt: Disallow: /`;
  - checkout calls `DemoSubmitter.submit()` (the `OrderSubmitter` seam) → confirmation page. There is no network request containing form data, and an e2e test asserts zero outbound POSTs;
  - customer fields are never written to storage (ADR-016).
- Tokens: `dist/<slug>-<8-char base32 token>`; the token is stored in the generated `content/restaurants/<slug>/deploy.json`, never in `brand.json`, so the URL stays stable (ADR-013).

## 9. CLI commands (pnpm)
`import`, `fetch` and `deploy` are pnpm built-ins, hence the `data:` / `demos:` prefixes (ADR-018).
| Command | Does |
|---|---|
| `pnpm data:import [--province <QC\|all>] [--include-chains]` | CSV → `restaurant.json` (default: Québec standalone, ADR-011) |
| `pnpm data:fetch <slug…> \| --batch <filter>` | Download FR+EN menu HTML into the cache |
| `pnpm data:parse <slug…>` | Cache → `menu.json` (+ review report) |
| `pnpm demo <slug>` | Import (if needed) + fetch + parse + build one demo, then print its URL |
| `pnpm demo:batch --city Montréal --type standalone --cuisine pizza --limit 25` | Same, for a batch |
| `pnpm dev <slug>` | Dev server for one restaurant |
| `pnpm pitch <slug>` | Screenshots + audit + before/after PDF + QR flyer |
| `pnpm qa <slug>` | Lighthouse CI + axe + e2e against the built demo |
| `pnpm demos:deploy` | Upload `dist/` to the host |
| `pnpm status` | Print the progress board + lead counts |

## 10. Phases (each ends at a gate; see tasks.md)
0. **Setup and context**: repo, tooling, CI, context files. Gate 2 (after T006, ADR-015) = plan approved.
1. **Data pipeline**: schema, import, fetch, parse, with fixture tests.
2. **Site core**: one template, all pages, cart/checkout, FR/EN, demo safety.
3. **Sales features & SEO**: upsell, deals, threshold, loyalty, JSON-LD, OG images.
4. **Templates & branding**: 3 templates, colour derivation, gallery.
5. **Pitch kit**: screenshots, audit, PDF, flyer, leads tracker.
6. **Batch & deploy**: batch build, private deploy, QA gates in CI.
7. **Pilot**: 10 real restaurants built, reviewed and pitched; learnings recorded (ADR-009).

## 11. Risks
| Risk | Mitigation |
|---|---|
| Source HTML changes | Fixture tests and a parser that fails loudly; re-run against the cache |
| Missing options/sizes | `assumed` option groups, clearly flagged in a review report |
| Image rights | Names and logos are owner-licensed (ADR-006); food photos per ADR-008; `assets.json` provenance |
| Demo mistaken for the official site | Banner, noindex, private URLs, no real orders until production (ADR-005) |
| Scope creep into real ordering | Spec 001 only builds the `OrderSubmitter` seam; real payments and orders go in spec 002 |

## 12. CI pipeline (T006)
GitHub Actions, `.github/workflows/ci.yml`, on every push and pull request:
`pnpm install --frozen-lockfile` → `lint` → `typecheck` → `test` (Vitest) → `demo:build ozias-pizza` → `e2e` (Playwright, Chromium) → `lhci` (Lighthouse budgets from constitution §5).
The local server (`scripts/serve-dist.ts`) applies `dist/_headers` and gzips text like Cloudflare Pages does, so Lighthouse times realistic transfers. Since T020, CI builds the real pilot demo (`pnpm demo:build ozias-pizza`, from the committed `content/`) and runs e2e and Lighthouse against `dist/ozias-pizza-<token>/`. (Before T020 it used a static "empty demo" fixture.)

