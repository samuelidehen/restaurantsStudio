# Project Constitution — Restaurant Demo Site Factory

These principles are non-negotiable. Every spec, plan, task and line of code must comply.
If a task conflicts with this document, stop and raise it in `docs/status/decisions.md` before proceeding.
Amendments require an ADR entry and explicit owner approval.

## 1. Spec-Driven Development is the process
1. No code without a spec. Work flows **spec → plan → tasks → implementation → verification**.
2. `spec.md` says *what* and *why* (no tech). `plan.md` says *how*. `tasks.md` is the executable checklist.
3. Each phase ends at a **gate**: the agent stops, summarizes, and waits for owner approval before the next phase.
4. Ambiguity is marked `[NEEDS CLARIFICATION: …]` in the spec — never silently guessed.
5. The context files are the source of truth. If the code and the docs disagree, fix the docs or the code in the same change.

## 2. Demo safety (legal & reputational)
1. Demo sites are **concepts**, not live businesses. Every demo:
   - shows a visible banner: "Concept demo prepared for {Restaurant} by Haven Studios" / "Démo conceptuelle préparée pour {Restaurant} par Haven Studios" (ADR-004);
   - sends `noindex, nofollow` (meta + `X-Robots-Tag` header) and is excluded from sitemaps;
   - is served from an unguessable URL (`/<slug>-<random token>`), never the restaurant's own domain;
   - **cannot take real orders or real payments** — checkout ends in a "demo confirmation" screen; no PII is stored or sent (ADR-016).
2. Never imply affiliation with RestoMenu, Solution Prints, Uber Eats, DoorDash or Google.
3. Restaurant facts (name, address, phone, hours, menu, prices) come from public sources and are shown back to *that* restaurant only.
4. Images (amended by ADR-006): the restaurant's **real name and logo** are used (owner-licensed). Logos are downloaded once into the repo, never hot-linked, and their provenance is recorded in `assets.json`. Marketplace food and section photos follow ADR-008; until it is decided, food imagery comes from licensed stock, AI generation (marked in `assets.json`), or photos the restaurant provides.
5. Scraping is polite: honour robots.txt, ≤1 request/second, identify with a generic User-Agent, cache everything, never scrape logged-in areas.
6. These demo rules end only when a signed client's site is promoted to production (`SITE_MODE=production`, ADR-005, ADR-012). Production then follows spec 002.

## 3. Built to sell more food
Every page decision is judged by: *does it make ordering direct faster, easier, or bigger?*
1. The primary "Order now / Commander" CTA is visible without scrolling on a 375px phone.
2. Tap-to-call is always one tap away.
3. Menu → item → cart → checkout in ≤ 3 taps for a standard pizza.
4. Upsell, combos, and "order direct & save" messaging are first-class features, not afterthoughts.

## 4. Quebec-first
1. **French is the default language**; English is a full, equal translation (Charter of the French Language / Bill 96).
2. Consent for marketing (email/SMS) follows **Law 25** (Quebec) and CASL: explicit opt-in, unchecked by default, purpose stated.
3. Prices in CAD, formatted per locale (`15,49 $` FR / `$15.49` EN). Taxes: GST 5% + QST 9.975% shown at checkout for QC; other provinces/states configurable.

## 5. Quality bars (enforced in CI)
| Metric | Budget |
|---|---|
| Lighthouse mobile — Performance | ≥ 95 |
| Lighthouse — Accessibility / Best Practices / SEO | ≥ 95 / 100 / 100 (SEO measured with noindex disabled) |
| LCP (4G, mid phone) | < 2.0 s |
| CLS | < 0.05 |
| JS shipped on home page | < 50 KB gz |
| JS shipped on menu/cart | < 100 KB gz |
| Accessibility | WCAG 2.2 AA, keyboard-complete, 4.5:1 contrast |

## 6. Engineering rules
1. One codebase, many sites: a restaurant is **data** (`content/restaurants/<slug>/`), never a code fork.
2. All external data is validated with schemas at the boundary; invalid data fails the build loudly, naming the slug and field.
3. TypeScript strict; no `any` without a comment explaining why.
4. Every feature task ships with tests (unit for logic, Playwright for flows) and updates the relevant context files.
5. Small, reviewable commits referencing task IDs: `T012: add cart drawer`.
6. Secrets never committed. `.env.example` documents every variable.
