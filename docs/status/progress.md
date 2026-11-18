# Progress Board

> Updated by the agent at the end of every task and session. The owner reads this first.

**Active spec:** 001-demo-site-factory
**Current phase:** 0 — Setup & context
**Next gate:** 🚦 Gate 2 (spec + plan approval)
**Last updated:** 2026-11-18 (owner answers recorded: ADR-003 to ADR-008; no code yet)

## Snapshot
| Phase | Status | Tasks done | Notes |
|---|---|---|---|
| 0 Setup & context | not started | 0/6 | |
| 1 Data pipeline | not started | 0/6 | |
| 2 Site core | not started | 0/10 | |
| 3 Sales & SEO | not started | 0/8 | |
| 4 Templates | not started | 0/5 | |
| 5 Pitch kit | not started | 0/5 | |
| 6 Batch & deploy | not started | 0/3 | |
| 7 Pilot | not started | 0/2 | |

## In progress
_none_

## Resolved 2026-11-18
- ✅ Studio name: Haven Studios (ADR-004)
- ✅ Production path: real ordering on the client's domain after signing (ADR-005 → spec 002)
- ✅ Real names and logos licensed (ADR-006)
- ✅ Former-employer conflict cleared, with legal review (ADR-003)

## Blocked / waiting on owner
**Hard blockers (Phase 0 cannot start):**
1. ✅ Node.js v26.13.1 (LTS) + npm 11.20.0 + pnpm 12.21.0 are installed. Node 26 has no corepack; pnpm was installed with npm.
2. ✅ Repo `https://github.com/samuelidehen/restaurantsStudio` is **private** (anonymous HTTP 404, verified 2026-11-18).
3. ✅ GitHub CLI 2.105.0 installed; logged in as `samuelidehen` (keyring, HTTPS); `git ls-remote` on the private repo works (verified 2026-11-18).

**No hard blockers remain. Phase 0 can start.**

**Needed before Gate 2:**
3. ✅ Hosting: Cloudflare Pages (ADR-007). Owner to create a free Cloudflare account (needed by T061). Optional: a Haven Studios domain for `demos.<domain>`.
4. Food/section photos licence: ADR-008 (default: stock/AI)
5. Haven Studios contact details (email, phone, website, logo file) for the banner and pitch kit

**Can use defaults if no answer:**
6. Pilot restaurants: `ozias-pizza` + 4 standalone pizzerias in Montréal/Laval/South Shore
7. Delivery: $3.99 fee, free over $35, 10 km radius

**Optional tools:** GitHub CLI (`gh`), so that Claude Code can create the repo and read CI results.

## Quality metrics (latest `pnpm qa`)
| Demo | Perf | A11y | BP | SEO | LCP | JS (menu) | e2e |
|---|---|---|---|---|---|---|---|
| _none yet_ | | | | | | | |

## Demos & leads
| Built | Deployed | Pitched | Won | Lost |
|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 |
