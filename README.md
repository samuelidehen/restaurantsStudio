# Restaurant Demo Site Factory

Turns a restaurant's public data (name, address, hours, menu) into a fast, bilingual (French first, English) website with a complete ordering flow, plus a pitch kit to show the owner. I use it to pitch independent restaurants around Montréal on taking online orders directly instead of paying 25–30% to delivery apps.

The demos are private, noindexed and clearly labelled "concept demo". They never take real orders or collect data.

The whole project is built with [Claude Code](https://claude.com/claude-code) using spec-driven development. Every feature starts as a spec, then a plan and a task list, and the agent stops at review gates for my approval.

## What it makes

For each restaurant, one command:

1. imports its row from the restaurant CSV;
2. fetches its public menu in French and English (cache first, 1 request per second, `robots.txt` respected) and parses sections, items, options and prices;
3. applies one of three templates (Classic Pizzeria, Modern Bold, Fresh Market) with colours taken from the restaurant's logo;
4. builds a static site: home, menu with search, item options, cart with upsells, checkout (pickup or delivery, delivery-radius check, time slots from real hours, tip, GST + QST, demo payment), confirmation, about, catering and legal pages;
5. builds a pitch kit: phone and desktop screenshots, an audit of the restaurant's current site against the demo, a bilingual one-page PDF and a QR table tent.

## Quick start

You need Node.js 26 or newer and pnpm 12 or newer (see `.nvmrc`).

```bash
pnpm install
pnpm test
pnpm demo:build ozias-pizza
pnpm dev ozias-pizza
```

`pnpm dev` starts the Astro dev server for one restaurant. `pnpm demo:build` writes the static site to `dist/<slug>-<token>/`.

Deploying needs a Cloudflare account. Copy `.env.example` to `.env` and fill it in. [`docs/deploy.md`](docs/deploy.md) walks through it.

### Working with Claude Code

Run `claude` in this folder and paste the kickoff prompt from [`PROMPT.md`](PROMPT.md). For later sessions, use the resume prompt at the bottom of that file, or type `/next-task`.

## How the project is organised

| Path | What it is |
|---|---|
| `CLAUDE.md` | The agent's working rules: the spec loop, commands and paths |
| `PROMPT.md` | Kickoff and resume prompts for Claude Code |
| `specs/constitution.md` | Non-negotiables: demo safety, French first, Québec Law 25, quality budgets |
| `specs/001-demo-site-factory/` | Spec (what and why) → plan (how) → tasks (checklist with gates). Complete. |
| `specs/002-production-ordering/` | Real ordering for signed clients. Spec approved, plan in review. |
| `docs/status/progress.md` | Live status board. Read this first. |
| `docs/status/decisions.md` | Architecture decision records (ADRs) |
| `docs/status/session-log.md` | One entry per working session, ending with the next task |
| `.claude/commands/` | `/status`, `/next-task`, `/new-spec`, `/demo` |
| `packages/schema/` | Zod schemas for every data boundary |
| `packages/ingest/` | CSV import, menu fetch and parse, logos |
| `packages/pitch/` | Screenshots, audit, one-pager and flyer |
| `site/` | The Astro site, with Preact islands for cart and checkout |
| `scripts/` | Build, batch, deploy, QA and lead-tracking commands |
| `data/raw/restomenu_restaurants.csv` | 453 restaurants (338 tagged standalone, 308 of them in Québec) |
| `data/leads.csv` | Pitch tracker, one row per restaurant |

## Common commands

| Command | What it does |
|---|---|
| `pnpm demo:batch --city X --limit N` | Fetch, parse and build many demos in parallel |
| `pnpm pitch <slug>` | Build the pitch kit in `pitch-kit/<slug>/` |
| `pnpm qa` | End-to-end tests and Lighthouse budgets for every built demo |
| `pnpm demos:deploy` | Build, run the demo-safety checks, upload to Cloudflare Pages |
| `pnpm lead <slug> <status>` | Update the pitch tracker |
| `pnpm status` | Progress snapshot and pitch pipeline |

`CLAUDE.md` lists every command with its options.

## Quality checks

CI runs lint, a strict typecheck, unit tests (Vitest), end-to-end tests (Playwright, with axe for WCAG 2.2 AA) and Lighthouse on every pull request and every push to `main`. Every demo must score at least 95 on mobile Performance and Accessibility and 100 on Best Practices and SEO. A safety test fails the build if checkout sends any network request in demo mode.

## Status

Spec 001 is complete: 10 pilot demos are built and deployed. Spec 002 (real ordering for restaurants that sign) is in planning. See [`docs/status/progress.md`](docs/status/progress.md).

This project is not affiliated with RestoMenu, Uber Eats, DoorDash or Google.
