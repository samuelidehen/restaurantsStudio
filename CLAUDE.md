# CLAUDE.md — Restaurant Demo Site Factory

## What this project is
A factory that turns public restaurant data (name, address, hours, menu) into fast, bilingual (FR default, EN) **concept websites with a full ordering flow**. They are used to pitch standalone restaurants, mostly pizzerias in Greater Montréal, on owning their direct online ordering. The demos are private and noindexed, and **never take real orders**.

## Read these first, every session (in order)
1. `specs/constitution.md`: the non-negotiable rules (demo safety, Quebec-first, quality budgets).
2. `docs/status/progress.md`: where we are and what's blocked.
3. The tail of `docs/status/session-log.md`: what happened last time and what's next.
4. The active spec folder named in `progress.md` (now `specs/002-production-ordering/`; 001 is complete).
5. `docs/status/decisions.md` when touching architecture.

## Spec-Driven Development workflow (mandatory)
- **Spec → Plan → Tasks → Implement → Verify → Record.** Do not write code for anything that isn't a task in `tasks.md`.
- Before starting a task: mark it `[~]` in `tasks.md`.
- After finishing it: verify its *Done when*, mark it `[x]`, update `docs/status/progress.md`, and commit as `T0xx: <summary>`.
- **🚦 Gates:** when you reach one, stop. Summarize what was built and what the owner should check, list the open questions, and wait for approval.
- New requirement or scope change? Update `spec.md` first, then `plan.md`, then `tasks.md`, then code. Record the reason as an ADR.
- Ambiguity → add `[NEEDS CLARIFICATION: …]` and ask; don't guess.
- A tech decision that changes the plan → add an ADR in `docs/status/decisions.md`.
- End of every session: append an entry to `docs/status/session-log.md` (template inside) and refresh `progress.md`.
- Keep this file current: if a command, path or convention changes, update it here.

## Commands
Working now:
```
pnpm install           # also installs the pre-commit hook (lint-staged)
pnpm lint              # eslint (strict type-checked)
pnpm typecheck         # tsc --noEmit, strict
pnpm test              # vitest (unit)
pnpm test:modes        # builds demo + production, checks banner/noindex/canonical/JSON-LD differ (US-6 AC4)
pnpm format            # prettier --write
pnpm demo:build <slug…> # build demo(s) → dist/<slug>-<token>/ (+ dist/_headers, robots.txt in demo mode)
                       #   env: DEMO_ORIGIN=https://… for absolute og:image (ADR-025); SITE_MODE=production needs SITE_URL
pnpm demo:batch [--city X] [--cuisine pizza] [--type standalone] [--limit N] [--jobs 3] [--build-only] [slug…]
                       # fetch (cache first) → parse → parallel builds in .cache/build-workers/ → table
                       #   (also .cache/batch-report.md)
pnpm pitch <slug…>     # pitch-kit/<slug>/ from the built demo: screens/ (iPhone + desktop; home, menu, cart),
                       # audit.json (current site vs demo; --no-audit, --no-lighthouse), one-pager.pdf
                       # (bilingual before/after; draft until content/studio.json has email and website),
                       # table-tent.pdf (QR to the demo menu; FR face + upside-down EN face)
pnpm lead <slug> <status> ["note"] [--contact "…"]  # data/leads.csv (not-contacted|demo-built|pitched|follow-up|won|lost)
pnpm status            # progress snapshot + leads pipeline, flags pitches quiet for 7+ days
pnpm demos:deploy      # build every demo with a deploy.json + gallery, check demo safety, upload to Cloudflare
                       #   Pages (haven-demos); also runs in CI on green pushes to main (docs/deploy.md)
pnpm demos:access      # Cloudflare Access login on /gallery* (incl. preview hosts) for ACCESS_EMAILS
pnpm demo:gallery      # dist/gallery/: every built demo with a phone thumbnail (private, ADR-014); e2e expects it
pnpm dev <slug>        # Astro dev server for one restaurant
pnpm fixtures:scrub    # redact keys/tokens from tests/fixtures/menus/*.html before committing
pnpm data:import       # CSV → content/restaurants/*/restaurant.json + data/import-report.md
                       #   (--province QC|all|QC,ON, --include-chains; ADR-011/018; never touches brand.json)
pnpm data:fetch <slug…> # FR+EN menu HTML → .cache/html/ (robots.txt, 1 req/s, retries, cache first)
                       #   --batch [--city X] [--limit N], --force to refetch
pnpm data:parse <slug…> # cache → content/restaurants/<slug>/{menu.json, review.md}; --all for every cached slug
                       #   also enriches restaurant.json: offers, cuisine, hours, deliveryArea (T015)
pnpm data:logos <slug…> # JSON-LD logo → assets/logo.png + assets/assets.json provenance (once, never hot-linked)
pnpm photos:generate   # AI food-photo library → content/photos/*.webp + library.json (ADR-029; Higgsfield CLI,
                       #   owner's account; keeps existing photos; --only id,id to remake; --jobs 2)
pnpm data:fsa          # CSV → site/src/data/fsa-centroids.json (postal-code zone check, ADR-023)
pnpm e2e               # playwright (serves dist/ with _headers applied)
pnpm lhci              # Lighthouse CI budgets (constitution §5); E2E_SLUG picks the demo, LHCI_RUNS the runs
pnpm qa [slug…]        # per demo: demo-safety + axe + order smoke e2e, Lighthouse budgets → .cache/qa-report.md
                       #   (default: every demo with a deploy.json; --runs N, --no-lighthouse)
pnpm test:templates    # builds the pilot in every template; axe + contrast + no overflow; screenshots → .cache/templates/
```

## Environment
- Node v26.13.1 (no corepack), npm 11.20.0, pnpm 12.21.0, all in `/usr/local/bin`
- pnpm enforces a minimum release age: pin versions at least a day old instead of adding `minimumReleaseAgeExclude`. Build scripts are allow-listed in `pnpm-workspace.yaml` (`allowBuilds`).
- `~/.npm` has root-owned files, so plain `npm` commands fail with EACCES; use `npm --cache <scratch dir>` for `npm view`, or ask the owner to run `sudo chown -R 501:20 ~/.npm`.
- Git remote: `https://github.com/samuelidehen/restaurantsStudio` (must be **private**; check before any push). GitHub CLI `gh` 2.105.0 is signed in as `samuelidehen`; use it for repo and CI tasks.
- Hosting: Cloudflare Pages (ADR-007); private gallery at `/gallery/` (ADR-014)

## Key paths
- Food photos: `content/photos/` (shared library, ADR-029); dishes and prompts in `site/src/lib/dishes.ts`, matching in `site/src/lib/photos.ts`
- Restaurant list: `data/raw/restomenu_restaurants.csv`; pitch tracker: `data/leads.csv`
- Per-restaurant data: `content/restaurants/<slug>/` (`brand.json` and `menu-overrides.json` are **manual: never overwrite them**)
- Schemas: `packages/schema` (single source of truth for types)
- Site: `site/` (Astro). Templates in `site/src/templates/`, islands in `site/src/islands/`

## Hard rules (summary of the constitution)
- `SITE_MODE` defaults to `demo` (ADR-012): banner + noindex + no real submit. Never weaken this without an owner-approved ADR.
- FR is the default locale; every UI string goes through i18n catalogs; no hard-coded copy.
- Money is in integer cents; QC taxes are GST 5% + QST 9.975%; timezone is America/Toronto.
- Scraping: ≤ 1 req/s, cache first, generic UA, public pages only.
- Real names and logos are allowed (owner-licensed, ADR-006). Download logos once and never hot-link them. Marketplace food photos follow ADR-008. Record every image's provenance in `assets/assets.json`.
- Studio = **Haven Studios** (ADR-004). Checkout goes through `OrderSubmitter`; only `DemoSubmitter` exists in spec 001. Real ordering is spec 002 (ADR-005).
- TypeScript strict; tests with every feature; performance budgets are enforced in CI.

## Project slash commands
- `/status`: summarize progress, blockers and the next task.
- `/next-task`: pick up the next unchecked task and run the full SDD loop for it.
- `/new-spec <name>`: start a new feature spec folder (e.g. `002-production-ordering`).
- `/demo <slug>`: build one restaurant demo end to end and report QA results.
