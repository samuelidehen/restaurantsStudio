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

## ADR-008: Marketplace food/section photos — pending owner
- Date: 2026-11-18 · Status: proposed
- Context: The menu pages include section and item photos hosted on the marketplace CDN. ADR-006 covers names and logos only.
- Options:
  - (a) The owner confirms these photos are also covered by their licence, so they are downloaded with provenance.
  - (b) Use licensed stock or AI-generated food images, marked in `assets.json`.
  - (c) Use photos supplied by the restaurant.
- Default until decided: (b), with (c) when available.
