# Progress Board

> Updated by the agent at the end of every task and session. The owner reads this first.

**Active spec:** 001-demo-site-factory
**Current phase:** 6 — Batch & deploy
**Next gate:** 🚦 Gate 6 reached: 10 pilots live privately, QA green; awaiting owner review.
**Last updated:** 2026-11-19 (Phase 6 done: at Gate 6)

## Snapshot
| Phase | Status | Tasks done | Notes |
|---|---|---|---|
| 0 Setup & context | ✅ done | 6/6 | Gate 2 approved |
| 1 Data pipeline | ✅ done | 8/8 | Gate 3 ✅ |
| 2 Site core | done ✅ | 10/10 | Gate 4 approved (ADR-024) |
| 3 Sales & SEO | ✅ done | 8/8 | T030–T037 (ADR-025) |
| 4 Templates | in progress | 6/7 | Gate 5 ✅ (ADR-027); T045–T046 food photos (ADR-029) |
| 5 Pitch kit | ✅ done | 5/5 | T050–T054 (ADR-028); PDFs are drafts until studio contact is set |
| 6 Batch & deploy | 🚦 Gate 6 | 3/3 | T060–T062; live on haven-demos.pages.dev |
| 7 Pilot | not started | 0/2 | |

## In progress
T046 photos on the site (ADR-029; library done in T045: 116 AI photos, 62 credits); Gate 6 resumes after T046

## Resolved 2026-11-18
- ✅ Templates: by cuisine; logo colours, refined to a natural palette (ADR-027, Gate 5)
- ✅ Cloudflare: account, API token (Pages + Access) in `.env` and GitHub secrets; `haven-demos` Pages project exists; Zero Trust enabled; gallery access for the owner's email (in `.env`, `ACCESS_EMAILS`)
- ✅ Studio name: Haven Studios (ADR-004)
- ✅ Production path: real ordering on the client's domain after signing (ADR-005 → spec 002)
- ✅ Real names and logos licensed (ADR-006)
- ✅ Former-employer conflict cleared, with legal review (ADR-003)
- ✅ Hosting: Cloudflare Pages, gallery at `/gallery/` behind Access (ADR-007, ADR-014)
- ✅ Food photos: stock/AI or restaurant-supplied (ADR-008)
- ✅ Pilot: **10 restaurants** confirmed at Gate 3 (ADR-009, ADR-022)
- ✅ Delivery fee: "Free Delivery" flag ignored, $3.99 default (ADR-020, owner-confirmed)
- ✅ Menu corrections via `menu-overrides.json` (ADR-022)
- ✅ Delivery defaults: $3.99, free over $35, 10 km; $0 fee if "Free Delivery" (ADR-010)
- ✅ Import scope: Québec standalone by default, 308 rows (ADR-011)
- ✅ `SITE_MODE=demo|production` (ADR-012); tokens in `deploy.json` (ADR-013); no persisted PII (ADR-016)

## Blocked / waiting on owner
No hard blockers.

**Deferred (owner: Samuel Haven):**
1. ✅ Demo address: free `haven-demos.pages.dev`, no custom domain (ADR-026). ✅ Pages project `haven-demos` created by direct upload (placeholder live; `X-Robots-Tag: noindex, nofollow` verified 2026-11-19). Still owner: Zero Trust Access on `haven-demos.pages.dev/gallery*`, and the `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` GitHub secrets, before T061.
2. Haven Studios contact details: email, phone, website → `content/studio.json`. Until then the pitch PDFs print "[à compléter]" and a BROUILLON/DRAFT watermark.
3. A free Cloudflare account, needed by T061.

**Owner, 1 click:** Zero Trust → Settings → Authentication → Login methods → Add new → **One-time PIN**, so the gallery login emails you a code (docs/deploy.md).

**Housekeeping (owner, optional):** `~/.npm` contains root-owned files, so plain `npm` commands fail with EACCES. pnpm is unaffected. To fix it, run `sudo chown -R 501:20 ~/.npm`.

## Quality metrics (latest `pnpm qa`, 2026-11-19)
Every demo: 40/40 e2e (demo safety on 18 pages, axe WCAG 2.2 AA, menu count, pickup order with no data sent) and all Lighthouse budgets. Lowest score per category across home, menu, cart, checkout, about and privacy:

| Demo | e2e | Perf | A11y | BP | SEO |
|---|---|---:|---:|---:|---:|
| all 10 pilots | ✅ 40 | 100 | 100 | 100 | 100 |

## Demos & leads
| Built | Deployed | Pitched | Won | Lost |
|---|---|---|---|---|
| 10 | 10 | 0 | 0 | 0 |
