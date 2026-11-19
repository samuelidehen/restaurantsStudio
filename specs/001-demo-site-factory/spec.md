# Feature Spec 001 — Restaurant Demo Site Factory

- **Status:** Approved (Gate 2, 2026-11-18)
- **Owner:** Samuel Haven (Haven Studios)
- **Last updated:** 2026-11-18
- **Related:** `../constitution.md`, `./plan.md`, `./tasks.md`

> This document describes WHAT we are building and WHY. It deliberately avoids technology choices (those live in `plan.md`).

## 1. Problem
About 338 standalone restaurants, mostly pizzerias in Greater Montréal, list their menu on a shared ordering marketplace. Many have no website of their own, or a slow and dated one. They lose margin to delivery apps that charge 25–30% commission, rank poorly on "pizza near me" searches, and have no way to bring customers back.

## 2. Goal
Build a factory that turns one row of restaurant data (plus its public menu) into a polished, fast, bilingual **concept website with a complete ordering flow**. The owner can use it to pitch the restaurant: *"This is your new site. It's already built, with your menu."*

### Success metrics
- Build a reviewable demo for any listed restaurant in **< 10 minutes** of human time.
- Batch-generate 25 demos in one command with zero manual code edits.
- Every demo meets the quality bars in the constitution (§5).
- Pitch conversion is tracked in the leads tracker (target to be set after the first 20 pitches).

## 3. Users
| Persona | Need |
|---|---|
| **Owner / seller** (you) | Pick restaurants, generate demos, tweak branding, share a private link, track pitches. |
| **Restaurant owner** (prospect) | Open the link on their phone and instantly see their own menu, brand and prices looking great. |
| **Diner** (simulated) | Find the restaurant, browse the menu, customize, order pickup or delivery in under a minute. |

## 4. User stories & acceptance criteria

### US-1 Import the restaurant list (P1)
As the owner, I can import `restomenu_restaurants.csv`, which creates a validated record for each restaurant.
- AC1: Only rows with `type=standalone` in Québec are imported by default (ADR-011); flags include other provinces/states and multi-location brands.
- AC2: Invalid rows are reported with slug + field. They do not abort the import.
- AC3: Re-running the import is idempotent. Manual overrides are never overwritten.

### US-2 Fetch a restaurant's public menu (P1)
As the owner, I can fetch the public menu for one or many slugs into structured data: sections, section descriptions, items, item descriptions and prices.
- AC1: The source is `https://order.restomenu.com/{fr|en}/<slug>/menu`, fetched in **both FR and EN**. Item names and descriptions are paired by `data-item` id.
- AC2: Polite fetching (constitution §2.5). Raw HTML is cached so re-parsing needs no network.
- AC3: Prices are parsed to integer cents. Items with no price, or "from" prices, are flagged for review.
- AC4: Size and option modifiers are not fully public. They are modelled as an editable `options` structure and seeded with sensible pizza defaults (S/M/L/XL, extra toppings) marked `source: "assumed"`.
- AC5: The owner can correct the parsed menu (item name, description, price, options; hide items or sections; replace a section's assumed options) in a hand-edited overrides file that survives re-parsing (ADR-022).

### US-3 Generate a demo site (P1)
As the owner, I can run one command per slug (or a filtered batch) and get a static site.
- AC1: Pages:
  - Home: hero, order CTA, deals, best-sellers, why order direct, hours, map/delivery area, reviews call-out, footer
  - Menu: sticky category nav, search, item sheet with options
  - Cart
  - Checkout: pickup/delivery, address-in-zone check, time slot, tip, taxes, **demo** payment
  - Confirmation
  - About & contact
  - Catering / large orders
  - Legal pages: privacy (Law 25 wording), terms
- AC2: The demo banner, noindex and "no real orders" rules from the constitution §2.1 apply.
- AC3: FR is the default and EN can be toggled on every page. The URL structure is `/fr/...` and `/en/...`.
- AC4: Hours come from the data. The site shows an "Open now / Closes at 22:00 / Opens tomorrow 11:00" status in America/Toronto time.
- AC5: The delivery zone is the restaurant's published service area (a radius or a drawn polygon) when the source has one; otherwise a radius around its lat/lng (default 10 km). `brand.json` can override the radius. An address outside the zone shows a helpful message and offers pickup (ADR-021).
- AC6 (ADR-029): The pages are illustrated with food photos (hero, menu sections, items, best-sellers, item sheet) from a shared AI-generated library matched by dish name. They are labelled as illustrations, and a dish with no matching photo shows none.

### US-4 Brand it (P1)
As the owner, I can choose a template and brand tokens (primary colour, accent, font pair, logo, hero image) per restaurant in one config file.
- AC1: At least **3 templates**: *Classic Pizzeria* (warm, family), *Modern Bold* (dark, high contrast), *Fresh Market* (light, airy; good for Greek, Indian and sushi places).
- AC2: If no brand is given, colours are derived automatically (from the logo if present, otherwise template defaults). Text contrast always passes AA.
- AC3: A **side-by-side preview** page lists every generated demo with mobile screenshots.

### US-5 Sell more (P1)
As a diner on the demo, I see features that grow the average order and repeat business:
- AC1: "Complete your meal" upsell in the cart (drinks, sides, desserts), driven by the menu's sections.
- AC2: A combo/deal highlight, using the restaurant's real public offer when one exists (e.g. "10% off online orders").
- AC3: A free-delivery threshold progress bar ("Add $6.50 for free delivery").
- AC4: A "Reorder your last order" shortcut, stored locally in the demo.
- AC5: A loyalty/club sign-up with Law 25 consent wording. Nothing is submitted in demo mode.
- AC6: Copy comparing "Order direct, save vs. delivery apps" (configurable and toggleable).
- AC7: A sticky bottom bar on mobile with **Order** and **Call** buttons.

### US-6 Be found (P2)
- AC1: JSON-LD for `Restaurant`, `Menu`, `MenuSection`, `MenuItem`, `OpeningHoursSpecification` and `Offer`.
- AC2: Local-SEO page titles and meta in FR/EN, e.g. "Pizza livraison Otterburn Park | Ozias Pizza".
- AC3: Open Graph image auto-generated per restaurant.
- AC4: A "production mode" switch (`SITE_MODE`, default `demo`, ADR-012) removes the demo banner and noindex, and sets the canonical URL to the client's domain. **This switch exists only so a signed client's site can go live (ADR-005).** Real checkout arrives with spec 002.

### US-7 Pitch kit (P2)
As the owner, I can produce sales collateral for each restaurant:
- AC1: Mobile and desktop screenshots of the demo (home, menu, cart).
- AC2: An audit of the restaurant's *current* web presence: their own site URL if one is found, its Lighthouse mobile score, whether it has HTTPS, a French version, a direct ordering link and schema markup. Reported as a before/after one-pager (HTML → PDF).
- AC3: A printable QR-code flyer/table tent linking to the demo, to show how print drives direct orders.
- AC4: A leads tracker (CSV or JSON) with status per slug: `not-contacted → demo-built → pitched → follow-up → won/lost`, plus notes and date.

### US-8 Deploy privately (P2)
- AC1: One command deploys all built demos to static hosting under unguessable paths.
- AC2: The demo index page itself is password-protected or unlisted.

## 5. Non-functional requirements
- NFR-1 Performance, accessibility and SEO budgets: constitution §5.
- NFR-2 Works on the last 2 versions of iOS Safari, Chrome Android and desktop Chrome/Edge/Firefox/Safari.
- NFR-3 A full rebuild of 25 demos takes < 5 min on a laptop.
- NFR-4 No server needed to view a demo (static output).
- NFR-5 Cart state survives a page reload (local storage) and is per-restaurant.

## 6. Out of scope (for 001)
- Real payments, real order transmission to the kitchen, POS or printer integration.
- Delivery-driver dispatch.
- A CMS for restaurant owners. The future `002-production-ordering` spec covers this.
- Multi-location chains (they can be imported, but get no dedicated features).

## 7. Open questions
Resolved 2026-11-18:
- ✅ Studio name: **Haven Studios** (ADR-004).
- ✅ Production ordering: our sites take real orders; a signed client's demo is promoted to their live domain (ADR-005, spec 002). **Spec 001 requirement:** the cart, order model and checkout must be payment-provider-ready, so that a payment and order-transmission adapter can be added without a rewrite (FR-PROD-1).
- ✅ Real names and logos may be used; the owner holds the licence (ADR-006).
- ✅ Former-employer conflict: cleared (ADR-003).

- ✅ Demo hosting: **Cloudflare Pages** with Access protecting the gallery (ADR-007).
- ✅ Marketplace food/section photos: stock/AI images, or photos the restaurant supplies; no marketplace photos (ADR-008).
- ✅ Pilot batch: **10** restaurants, `ozias-pizza` + 9 Québec standalone pizzerias in Montréal / Laval / South Shore with the most menu items; the list is proposed after import + fetch (ADR-009).
- ✅ Delivery defaults: $3.99 fee, free over $35, 10 km radius; fee $0 when the source says "Free Delivery"; overridable in `brand.json` (ADR-010).

Deferred (owner: Samuel Haven):
- ✅ Demo address: the free `haven-demos.pages.dev` (no custom domain for demos; ADR-026).
- Haven Studios contact details (email, website, logo file; no phone for now, ADR-030) for the banner link and pitch kit. Placeholders until provided; required before Gate 6 / Phase 5 output is pitched.

### FR-PROD-1 Production readiness (added 2026-11-18, ADR-005)
- Checkout calls an `OrderSubmitter` interface. Spec 001 ships only `DemoSubmitter` (no network). Spec 002 adds the real implementation.
- The order payload type (items, options, totals, taxes, customer, fulfilment, consent flags) is defined in `packages/schema` and validated.
- The site domain, canonical URL and analytics are config values, so promoting a site to a live domain is a config change.

## 8. Review checklist (Gate 1)
- [x] Stories and acceptance criteria are testable
- [x] No tech choices leaked into this file
- [x] Open questions answered or deferred with an owner
- [x] Owner approved: Samuel Haven (2026-11-18, Gate 2)
