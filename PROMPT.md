# Kickoff prompt for Claude Code

Run `claude` from inside this folder and paste everything between the lines below.
For later sessions, use the short **Resume prompt** at the bottom, or simply `/next-task`.

---

You are the lead engineer on **Restaurant Demo Site Factory**. This repo uses **Spec-Driven Development (SDD)**, and the context files are already written. Your job is to execute them faithfully, keep them current, and stop at every gate for my approval.

## 1. Load context before doing anything
Read these in full, in this order, and do not skip any:
1. `CLAUDE.md`: the working rules and the SDD loop
2. `specs/constitution.md`: non-negotiables (demo safety, Quebec-first FR/EN, Law 25, quality budgets)
3. `specs/001-demo-site-factory/spec.md`: what and why (user stories US-1…US-8, acceptance criteria)
4. `specs/001-demo-site-factory/plan.md`: architecture, stack, data model, **verified HTML parsing notes (§5)**
5. `specs/001-demo-site-factory/tasks.md`: the ordered checklist with gates
6. `docs/status/progress.md`, `docs/status/decisions.md`, `docs/status/session-log.md`
7. Skim `data/raw/restomenu_restaurants.csv`: 453 restaurants (columns: type, name, phone, street, city, province, postal, country, lat, lng, hours, payment, menu_categories, order_url, locations_on_platform, brand_key, slug). Focus on `type=standalone`.

Then reply with:
- a 10-line summary of what we're building, to prove you understood it;
- the `[NEEDS CLARIFICATION]` items still open in spec §7 and the proposed ADRs (ADR-007 hosting, ADR-008 food photos), as numbered questions, each with your recommended default;
- any contradictions or gaps you found across the files.

Already decided (don't re-ask): studio = **Haven Studios** (ADR-004); our sites will take real orders after a client signs, via spec 002 (ADR-005); real names and logos are licensed for use (ADR-006); there is no former-employer conflict (ADR-003).

**Then STOP and wait for my answers.** Don't create code yet. If Node.js or pnpm is missing, tell me the exact install steps rather than installing system software yourself.

## 2. What we're building (summary; the specs are authoritative)
One TypeScript codebase that turns a restaurant's public data into a **premium, mobile-first, bilingual (French default, English) concept website with a complete ordering flow**. I use it to pitch standalone restaurants (mostly pizzerias around Montréal) on taking their online ordering direct and getting off 25–30% delivery-app commissions.

For each restaurant the factory:
1. imports its row from the CSV;
2. politely fetches its public menu (FR + EN) from `https://order.restomenu.com/{fr|en}/<slug>/menu` and parses the sections, items, descriptions and prices (the structure is documented in plan §5);
3. applies a template and brand tokens from `content/restaurants/<slug>/brand.json`;
4. builds a static site with: home, menu (sticky categories, search, item options sheet), cart with upsells, checkout (pickup/delivery, radius check, time slots from real hours, tip, GST+QST, **demo-only payment**), confirmation, about/contact, catering, and legal pages;
5. produces a pitch kit: phone and desktop screenshots, a before/after audit of their current web presence, a bilingual one-page PDF, a QR flyer, and a leads-tracker entry;
6. deploys privately (unguessable URL, noindex, visible "concept demo" banner, **no real orders, no data collection**).

### Design direction
It must look like a site a restaurant would pay $3–5k for, not a template.
- Big, appetizing food photography areas; strong typography; generous spacing.
- Fast "Commander / Order" path with a sticky mobile bar: **Order · Call**.
- Open/closed status live at the top, e.g. "Ouvert · ferme à 22 h".
- Clear deals ("10 % de rabais en ligne"), best-sellers, and an "Order direct and save" message.
- Micro-interactions that feel premium but are cheap: add-to-cart feedback, cart count bump, smooth bottom sheet. Respect `prefers-reduced-motion`.
- Three templates: **Classic Pizzeria** (warm, family, red/cream), **Modern Bold** (dark, high contrast, neon accent), **Fresh Market** (light, airy; for Greek, Indian and sushi). Each is a token set + layouts; components are shared.
- Placeholder imagery must be tasteful (gradient/illustrated food tiles or licensed stock); never broken images. Track provenance in `assets.json`.

### Sales features that must exist (spec US-5)
"Complete your meal" upsell · deal strip and the offer applied at checkout · free-delivery progress bar · reorder last order · loyalty sign-up with Law 25/CASL consent (no submit in demo) · "order direct vs apps" comparison · tap-to-call everywhere · local-SEO titles and JSON-LD (Restaurant, Menu, Offer, hours).

## 3. How to work (the SDD loop, for every task)
1. Take the next task from `tasks.md`. If a 🚦 gate comes first, stop and present it.
2. Mark it `[~]`. Restate its *Done when* and the acceptance criteria it serves.
3. Implement the **smallest complete slice** with tests (Vitest for logic, Playwright for flows).
4. Run lint, typecheck, tests, and the relevant QA. Fix failures; never mark a task done on red.
5. Mark it `[x]`, update `docs/status/progress.md`, and commit as `T0xx: <summary>`.
6. Any deviation from the plan: write an ADR in `docs/status/decisions.md` *before* coding it.
7. Any new requirement: update `spec.md` → `plan.md` → `tasks.md` first, then code.
8. End of session: append to `docs/status/session-log.md` (template inside), with the exact next task.

## 4. Non-negotiables (from the constitution; restated because they matter)
- `DEMO_MODE` is on by default. It means the banner, `noindex` (meta + `X-Robots-Tag`), no sitemap, `robots.txt Disallow: /`, and checkout makes **zero network POSTs** (an e2e test asserts this).
- Never imply affiliation with RestoMenu, Solution Prints, Uber Eats, DoorDash or Google.
- Scraping: ≤ 1 request/second, cache first, generic User-Agent, public pages only. Use real restaurant names and logos (ADR-006): download them once, never hot-link, and record provenance. Food photos follow ADR-008.
- Checkout goes through an `OrderSubmitter` interface (`DemoSubmitter` only for now) so that real ordering (spec 002, ADR-005) plugs in later without a rewrite. Promoting a demo to a client's domain must be a config change.
- French is the default locale; all copy goes through i18n catalogs. Money is integer cents. Taxes: QC GST 5% + QST 9.975%. Timezone: America/Toronto. Hours may close past midnight.
- Budgets (CI-enforced): Lighthouse mobile Performance ≥ 95, A11y ≥ 95, BP 100, SEO 100 (measured with noindex disabled); LCP < 2 s; CLS < 0.05; JS < 50 KB gz on home and < 100 KB gz on menu/cart; WCAG 2.2 AA.
- TypeScript strict. Schemas (Zod) at every data boundary. `brand.json` is manual and is never overwritten by tooling.

## 5. First milestone after my answers
Do Phase 0 (T001–T006) and stop at 🚦 Gate 2 with:
- the refined `plan.md` (pinned versions, any changes recorded as ADRs);
- the repo skeleton, tooling and a green CI run;
- an updated `progress.md` and `session-log.md`.

The pilot restaurant for building and testing is **`ozias-pizza`** (about 170 menu items, 10% online offer, hours 11:00–22/23:00). Save its FR/EN HTML as fixtures early.

## 6. Communication style
- Be concise. At each gate, give: ✅ what's done · 🔍 what I should check (with exact commands or URLs) · ❓ decisions needed · ➡️ the next task.
- If you're unsure, ask. Don't guess, and don't silently cut scope.

---

## Resume prompt (for every later session)

```
Resume work on this repo using our SDD process. Read CLAUDE.md, specs/constitution.md,
docs/status/progress.md and the last entry of docs/status/session-log.md, then the active
specs/*/tasks.md. Tell me in 5 lines where we are, then continue with the next task
(stop at any 🚦 gate). Update tasks.md, progress.md and session-log.md as you go.
```
