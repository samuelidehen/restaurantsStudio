# Progress Board

> Updated by the agent at the end of every task and session. The owner reads this first.

**Active spec:** 001-demo-site-factory
**Current phase:** 0 — Setup & context (complete) → awaiting 🚦 Gate 2
**Next gate:** 🚦 **Gate 2 — waiting for owner approval** (spec + plan; ADR-017 proposed)
**Last updated:** 2026-11-18 (Phase 0 done; CI green: https://github.com/samuelidehen/restaurantsStudio/actions/runs/44368881676)

## Snapshot
| Phase | Status | Tasks done | Notes |
|---|---|---|---|
| 0 Setup & context | ✅ done | 6/6 | CI green; at Gate 2 |
| 1 Data pipeline | not started | 0/7 | incl. T016 pilot list + logos |
| 2 Site core | not started | 0/10 | |
| 3 Sales & SEO | not started | 0/8 | |
| 4 Templates | not started | 0/5 | |
| 5 Pitch kit | not started | 0/5 | |
| 6 Batch & deploy | not started | 0/3 | |
| 7 Pilot | not started | 0/2 | |

## In progress
_none: stopped at 🚦 Gate 2._

## Resolved 2026-11-18
- ✅ Studio name: Haven Studios (ADR-004)
- ✅ Production path: real ordering on the client's domain after signing (ADR-005 → spec 002)
- ✅ Real names and logos licensed (ADR-006)
- ✅ Former-employer conflict cleared, with legal review (ADR-003)
- ✅ Hosting: Cloudflare Pages, gallery at `/gallery/` behind Access (ADR-007, ADR-014)
- ✅ Food photos: stock/AI or restaurant-supplied (ADR-008)
- ✅ Pilot: **10 restaurants**, list proposed in T016 (ADR-009)
- ✅ Delivery defaults: $3.99, free over $35, 10 km; $0 fee if "Free Delivery" (ADR-010)
- ✅ Import scope: Québec standalone by default, 308 rows (ADR-011)
- ✅ `SITE_MODE=demo|production` (ADR-012); tokens in `deploy.json` (ADR-013); no persisted PII (ADR-016)

## Blocked / waiting on owner
No hard blockers.

**Deferred (owner: Samuel Haven):**
1. Haven Studios domain for `demos.<domain>` (only for the custom subdomain in T061; `*.pages.dev` until then).
2. Haven Studios contact details (email, phone, website, logo file), needed before pitch-kit output is used (Phase 5).
3. A free Cloudflare account, needed by T061.

**Housekeeping (owner, optional):** `~/.npm` contains root-owned files, so plain `npm` commands fail with EACCES. pnpm is unaffected. To fix it, run `sudo chown -R 501:20 ~/.npm`.

## Quality metrics (latest `pnpm qa`)
| Demo | Perf | A11y | BP | SEO | LCP | JS (menu) | e2e |
|---|---|---|---|---|---|---|---|
| empty-demo (CI fixture) | 100 | 100 | 100 | 100 | < 2 s | — | 4/4 |

## Demos & leads
| Built | Deployed | Pitched | Won | Lost |
|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 |
