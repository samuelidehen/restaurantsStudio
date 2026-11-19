# Session Log

Append one entry per working session (newest at the bottom). Keep each entry under about 15 lines.

```
## YYYY-MM-DD HH:MM — <short title>
- Tasks: T0xx [x], T0yy [~]
- Changed: key files/areas
- Verified: tests/commands run and results
- Decisions: ADR-NNN (if any)
- Blockers / questions for owner:
- Next: the very next task to pick up
```

---

## 2026-11-18 — Project bootstrapped (planning session)
- Tasks: none (pre-Phase 0)
- Changed: created constitution, spec 001, plan, tasks, status files, CLAUDE.md, PROMPT.md, `.claude/commands/*`
- Verified: menu HTML structure checked on `/en/ozias-pizza/menu` (see plan §5)
- Decisions: ADR-001, ADR-002, ADR-003 (pending)
- Blockers / questions for owner: spec §7 open questions; ADR-003
- Next: T001

## 2026-11-18 — Owner answers recorded
- Tasks: T003 [~]
- Changed: decisions.md (ADR-003 accepted; ADR-004/005/006 accepted; ADR-007/008 proposed), constitution §2.1/§2.4/§2.6, spec §7 + FR-PROD-1, plan (hosting, OrderSubmitter), tasks (T003b, T027, T061, T071), CLAUDE.md, PROMPT.md, progress.md
- Verified: local tools: git present; node, pnpm, npm, brew and gh are missing
- Decisions: ADR-003 to ADR-008
- Blockers / questions for owner: install Node + pnpm; hosting (ADR-007); food photos (ADR-008); Haven Studios contact details
- Next: owner installs Node, then runs the kickoff prompt in PROMPT.md → T001

## 2026-11-18 — Hosting decided
- Decisions: ADR-007 accepted (Cloudflare Pages + Zero Trust Access gallery; GitHub Pages dropped)
- Changed: decisions.md, spec §7, plan stack table, tasks T061, progress.md
- Next: unchanged (install Node → kickoff prompt → T001)

## 2026-11-18 — Tooling ready, repo created
- Verified: node v26.13.1, npm 11.20.0, pnpm 12.21.0; GitHub repo samuelidehen/restaurantsStudio exists, is empty, and is **public** (anonymous HTTP 200)
- Changed: progress.md, tasks T001 (remote + privacy check), CLAUDE.md (Environment section)
- Blockers: owner to make the repo private before the first push
- Next: make the repo private → `claude` → kickoff prompt → T001
- Update: repo confirmed private (HTTP 404). Git has no GitHub credentials yet → install `gh`, then run `gh auth login`.
- Update: gh 2.105.0 (arm64) installed; logged in as samuelidehen; repo PRIVATE + empty; git access OK. All hard blockers cleared.
- Next: `claude` in this folder → paste the PROMPT.md kickoff → answer the remaining questions → T001

## 2026-11-18 — Phase 0 complete (T001–T006)
- Tasks: T001 [x], T002 [x], T003 [x], T004 [x], T005 [x], T006 [x]
- Changed: git repo + pnpm workspace; CSV → `data/raw/`; `data/leads.csv`; ADR-008 accepted, ADR-009 to ADR-016 accepted, ADR-017 proposed; constitution §2 renumbered + `SITE_MODE`; spec §7 closed (2 items deferred to owner); plan §2.1 pinned versions + §12 CI; tasks (Gate 2 after T006, T003b → T016, pilot = 10); tooling (TS 6.0.3 strict, ESLint 10, Prettier, Vitest 5.1.0, Playwright 1.65.1, axe, LHCI 0.16.1, pre-commit hook); `.github/workflows/ci.yml` (actions pinned by SHA)
- Verified: lint, typecheck, unit 2/2, e2e 4/4 (banner, meta + header noindex, robots Disallow, zero POSTs, axe clean), Lighthouse budgets all pass locally and in CI run 44368881676
- Decisions: ADR-008 to ADR-017
- Blockers / questions for owner: approve Gate 2 (spec, plan, ADR-017); deferred: studio domain + contact details; optional `sudo chown -R 501:20 ~/.npm`
- Next: after Gate 2 approval → T010 (`packages/schema`)

## 2026-11-18 — Gate 2 approved; T010 schema
- Tasks: Gate 2 ✅ (ADR-017 accepted), T010 [x]
- Changed: `packages/schema` (`@rdsf/schema`: common, restaurant, menu, brand, lead, deploy, validate); zod 4.6.7; `allowImportingTsExtensions`; ESLint allows `!` in `*.test.ts` only; plan §4 synced with the code
- Verified: lint, typecheck, unit 20/20 (incl. slug/file/field error message)
- Decisions: none new (plan §4 refined, no stack change)
- Next: T011 (save FR+EN fixtures: ozias-pizza + one Indian + one sushi, QC)

## 2026-11-18 — T011 fixtures
- Tasks: T011 [x]
- Changed: `tests/fixtures/menus/` (ozias-pizza, nouveau-delhi, yama-sushi × FR/EN + README); `scripts/lib/scrub.ts`, `scripts/scrub-fixtures.ts` (`pnpm fixtures:scrub`); `tests/unit/scrub.test.ts`; plan §5 parsing notes
- Verified: robots.txt allows all; 6 pages HTTP 200, 2 s apart; 170/124/133 items, FR/EN ids identical; unit 23/23, lint, typecheck
- Decisions: none (Indian = nouveau-delhi, sushi = yama-sushi, as delegated by the owner)
- Next: T012 (`pnpm import`)

## 2026-11-18 — Phase 1 data pipeline (T012–T016) → Gate 3
- Tasks: T012 [x], T013 [x], T014 [x], T015 [x], T016 [~] (waiting on owner)
- Changed: `packages/ingest` (csv, hours-text, csv-row, import, rate-limit, robots, fetch-menu, price, assumed-options, parse-menu, review, enrich, json + CLIs `data:import|fetch|parse`); schema (relaxed slug, `enrichedAt`, `deliveryArea`, `Offer.validThrough`); 308 `restaurant.json`; 95 parsed menus; `data/import-report.md`; `docs/pilot-proposal.md`
- Verified: unit 83/83, lint, typecheck; import 308/0 invalid, idempotent (308 unchanged twice, also after enrichment); 242 pages fetched at 1 req/s, 0 failures; ozias 170 prices cross-checked against the raw HTML
- Decisions: ADR-018 (`data:` command names), ADR-019 (field ownership), ADR-020 (ignore the Free Delivery flag, owner to confirm), ADR-021 (published delivery area)
- Findings: 25 of 118 candidate listings have no menu ("not accepting online orders"); merged 24:00/00:00 late-close splits; `servesCuisine` is always "mixed"
- Blockers / questions for owner: Gate 3, i.e. confirm the pilot list, ADR-020, and menu overrides
- Next: after Gate 3, finish T016 (logos for the confirmed pilots) → T020

## 2026-11-18: T020–T022
- T020: Astro scaffold, FR/EN routing, `demo:build` with stable tokens; CI, e2e and Lighthouse now run on the real ozias-pizza build. First CI run failed Lighthouse (favicon 404 → BP 0.96; SEO 0.71 from the placeholder page) — fixed in T022.
- T021: money/tax/hours/geo with tests (DST, past-midnight, polygons).
- T022: layout (header, language switch, sticky Order/Call bar, footer with address/hours/payment, live open status in Montréal time, demo banner). Logo at 1x/2x/3x densities. Local Lighthouse 100/100/100/100; 11 e2e and 130 unit tests pass.

## 2026-11-18: T023–T029 (Phase 2 complete) → 🚦 Gate 4
- T023 home, T024 menu (chips, scroll-spy, search), T025 item sheet (native modal dialog), T026 cart + totals engine, T027 checkout (`OrderSubmitter`/`DemoSubmitter`, `OrderPayload` schema, FSA zone check, time slots), T028 about/catering/privacy/terms, T029 end-to-end flows.
- Decisions: ADR-023 (postal-code zone check, prep times 20/45 min, PII-free confirmation via sessionStorage). Totals rules recorded in plan §6. `serve-dist.ts` now gzips like Cloudflare.
- Found by T029: an unknown FSA far away (H3A) was accepted for delivery; fixed with a postal-district estimate (ADR-023 updated).
- Checks: 186 unit, 76 e2e (axe on 18 pages, no non-GET or third-party requests, no customer data in storage), Lighthouse 99–100 on home/menu/cart/checkout/about/privacy. JS gz: home 2 KB, menu 34 KB, checkout 53 KB.
- Owner to review before launch: privacy/terms wording is a template (Law 25 essentials), not legal advice; prep times; the assumed pizza sizes/toppings (+3/+6/+9 $, extras 1,50–2,00 $).
- Next: Gate 4. After approval, Phase 3 (T030 upsell…).

## 2026-11-18: T030–T037 (Phase 3 complete)
- T030 upsell row in the cart; T031 the best active offer applied at checkout and recorded on `OrderPayload.offer`, with the discount shown on the confirmation; T032 free-delivery progress bar; T033 "Order again" (menu lines only, repriced against the current menu); T034 club sign-up with Law 25 / CASL express consent (never submits, stores nothing); T035 "order direct" comparison table (`brand.json showAppComparison`), with an e2e guard that no page names an app or the menu platform; T036 JSON-LD, local-SEO titles, `pnpm test:modes` (demo vs. production builds, in CI); T037 1200×630 OG images per language.
- Decisions: ADR-025. Production builds require `SITE_URL`. Absolute `og:image` URLs in demos need `DEMO_ORIGIN`, which is added to T061.
- Checks: 208 unit tests, 83 e2e tests, test:modes 11/11, Lighthouse budgets green.
- Next: Phase 4 (T040 token system).

## 2026-11-18: T040–T044 (Phase 4 complete) → 🚦 Gate 5
- T040: colour tokens with an AA contrast guard. T041: Modern Bold (dark), which split out the link, field, ink, on-accent and line tokens. It also fixed the palette `<style>` losing the cascade to `global.css` (T040's colours had never applied), and `test:templates` now asserts the computed colours. T042: Fresh Market. T043: primary and accent from the logo when `brand.json` sets no colours. T044: private gallery with phone thumbnails and the 10 pilot deploy tokens.
- Also fixed: "ferme à 0 h" → "ferme à minuit" (spotted in the gallery thumbnails).
- Checks: 223 unit, 84 e2e; `test:templates` gives 12/12 axe-clean (4 restaurants × 3 templates); Lighthouse green; all 10 pilots build.
- Gate 5 material: `.cache/templates/index.html` (first screens side by side) and `dist/gallery/` (all 10 pilots).
- Open questions: the default template per cuisine; whether logo colours or template colours win when `brand.json` sets none.

## 2026-11-19: Gate 5 approved; Cloudflare set up
- Gate 5 (ADR-027): template chosen from the cuisine (name first, then tags); logo colours kept but refined in OKLCH, with brand-tinted neutrals. Both sous-marins pilots now use Modern Bold.
- Cloudflare: token verified (Pages + Access); `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` added to GitHub secrets without printing them; the `haven-demos` Pages project exists (direct upload); Zero Trust enabled by the owner. The gallery email is kept in `.env` (`ACCESS_EMAILS`), not in the repo.
- Checks: 232 unit, 84 e2e, `test:templates` 12/12 axe-clean with computed colours matching, `test:modes` green; all 10 pilots and the gallery rebuilt.
- Next: Phase 5 (T050 pitch screenshots).

## 2026-11-19: T050–T054 (Phase 5 complete)
- T050 `pnpm pitch`: iPhone and desktop screenshots of home, menu and a filled cart. T051 audit (ADR-028): finds the restaurant's own site (brand.json, or a domain guess confirmed by its phone number), checks HTTPS, French, ordering, schema and viewport, and runs Lighthouse mobile on it and on the demo. T052 bilingual before/after one-pager PDF. T053 QR table tent (FR face, upside-down EN face). T054 `pnpm lead` / `pnpm status` on `data/leads.csv`; the 10 pilots are recorded as demo-built.
- Pilot audit: 6 of 10 sites found. Their mobile performance is 32–61/100, against 100 for the demos; 4 of them send orders to a third-party app. Casa la Pizza, Le Surfin, Vincent and Paragon: no site found.
- Studio contact details live in `content/studio.json`. Until email, phone and website are filled in, the one-pager prints "[à compléter]" with a BROUILLON/DRAFT watermark.
- Checks: 253 unit tests; every pilot's PDFs fit their pages (checked by `pnpm pitch`).
- Next: Phase 6 (T060 batch builds, T061 Cloudflare deploy, T062 QA) → Gate 6.

## 2026-11-19: T060–T062 (Phase 6 complete) → 🚦 Gate 6
- T060 `pnpm demo:batch`: filters (city, cuisine, type, limit), fetch/parse, parallel builds in worker copies under `.cache/build-workers/` with their own Vite/Astro caches, and a summary table. Fixed along the way: Astro builds sharing one project deleted each other's images; Tailwind's automatic file scan made the CSS depend on the build directory (now `source('../')`).
- T061: `pnpm demos:deploy` builds every demo that has a `deploy.json` from committed content only (`--build-only`: no fetching at deploy time), runs the demo-safety gate (noindex header and meta, robots.txt, no sitemap, absolute og:image, gallery present), then uploads with wrangler 4.163.0. A CI `deploy` job runs it on green pushes to `main`. `pnpm demos:access` puts `/gallery*` behind Cloudflare Access, including on preview hosts, for `ACCESS_EMAILS`. Guide: `docs/deploy.md`.
- T062 `pnpm qa`: per demo, demo-safety + axe + a generic order smoke test, plus Lighthouse budgets; scorecard in `.cache/qa-report.md`.
- Live: 10 pilots at `https://haven-demos.pages.dev/<slug>-<token>/` with `X-Robots-Tag: noindex, nofollow`; `/gallery/` redirects to the Access login. QA: 40/40 e2e and 100/100/100/100 Lighthouse on every pilot. CI (ci + deploy) green.
- Owner, open: add the One-time PIN login method in Zero Trust (one click); Haven Studios contact details for the PDFs.
- Next: Gate 6 review, then Phase 7 (T070 pilot review, T071 retrospective + spec 002).

## 2026-11-19: T045–T046 food photos (owner request at Gate 6, ADR-029)
- The owner asked for "pictures of pizzas, lots of them", AI-generated, in every placement.
- T045: `pnpm photos:generate` made 116 photos with Higgsfield GPT Image (medium quality, 62 credits; 296 left): 55 dishes from the pilot menus, each in two settings (dark wood or light marble), plus 6 wide heroes. Provenance is in `content/photos/library.json`. Six parallel jobs got refused, so the generator now runs two at a time with retries.
- T046: `photos.ts` matches 1,728 of 1,746 pilot items. The 18 left over are sauces and extras, and get no photo rather than a wrong one. Placements: full-bleed hero, best-seller cards, menu-teaser tiles, section banners, item thumbnails with the add button on top, and the item sheet. A "Photos à titre indicatif" note goes with them.
- Performance: the photos first pushed LCP over 2 s, and the constitution keeps that budget. Fixes: a quality-40 hero; build-time crops; non-hero photos deferred until after load, each photo's srcset written once per page; a transparent placeholder so pending photos never show a broken icon; and a short menu lead paragraph, so the menu's LCP is text rather than a deferred thumbnail.
- QA: all 10 pilots score 99–100 Performance and 100 A11y/BP/SEO, with 40/40 e2e. Full e2e passes 86/86, as do the templates and build modes. Pitch kits regenerated, with screenshots that wait for the photos.
- Next: Gate 6 review with photos, then Phase 7.

## 2026-11-19: Gate 6 approved; T070; T071 (retrospective, spec 002 draft)
- Gate 6 approved (ADR-030): the owner liked the photos, added the One-time PIN login, and set the studio email and website (LinkedIn). The phone field was removed from the studio contact. Pitch PDFs are no longer drafts.
- T070 (`docs/pilot-review.md`): all-caps menu names now get sentence case at parse time (ADR-031); duplicates hidden for Dominic and Casa La Pizza; a typo fixed for Centre Pizza. Items with no price and the assumed pizza sizes stay as they are, flagged for the pitch. QA: 40/40 e2e and 100 in every Lighthouse category on all 10. Pitch kits regenerated.
- Gotcha: `pnpm qa` reuses existing builds, so run `pnpm demo:build` after a data change first.
- T071: retrospective in `decisions.md`. No pitch outcomes yet: all 10 leads are `demo-built`. The spec 002 interview answers are recorded (ADR-032), and `specs/002-production-ordering/spec.md` is drafted with 11 `[NEEDS CLARIFICATION]` points.
- Next: the owner approves or edits the spec 002 draft → plan.md → tasks.md. T071 closes when the spec is approved; pitch outcomes are recorded with `pnpm lead` as they happen.

## 2026-11-19: Spec 001 complete; spec 002 approved, plan drafted
- The owner approved spec 002 and asked for the agent's suggestions on the open points (ADR-033). Among them: re-alert at 5 minutes and tell the operator at 10; a flat delivery fee; own drivers supported; data kept 6 years, with customer contact details erased after 90 days; a weekly emailed report; 99.9% uptime.
- T071 closed. Spec 001 is complete (all phases done).
- `specs/002-production-ordering/plan.md` drafted: one `haven-orders` Worker with D1; Stripe Connect Standard with hosted Checkout; DoorDash Drive behind a courier adapter (Uber Direct as fallback); Twilio SMS; Resend email; a paired tablet kitchen screen; `/ops` behind Access; a Pages project per live restaurant; 8 phases with gates.
- Next: owner approval of the plan → tasks.md.
