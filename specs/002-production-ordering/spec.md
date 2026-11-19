# Feature Spec 002 — Production Ordering

- **Status:** Draft, awaiting owner approval
- **Owner:** Samuel Haven (Haven Studios)
- **Last updated:** 2026-11-19
- **Related:** `../constitution.md`, `../001-demo-site-factory/spec.md`, ADR-005, ADR-032

> This document describes WHAT we are building and WHY. It deliberately avoids technology choices (those will live in `plan.md`).

## 1. Problem
Spec 001 builds a convincing demo for each restaurant, but a demo can't take a real order. When a restaurant says yes, the pitch promises *"this is your new site, and the orders come straight to you"*. Today nothing behind the checkout can keep that promise: no payment, no order reaches the kitchen, no record of who ordered what, and no way to put the site on the restaurant's own domain.

## 2. Goal
Turn a signed restaurant's demo into its **live ordering site**, on its own domain. Customers order and pay (online or at pickup or delivery), the kitchen is alerted and works through orders on a simple screen, and delivery goes out through a courier service. Haven Studios runs the service: it keeps the menu up to date for the restaurant and bills a setup fee plus a monthly fee.

### Success metrics
- **First launch:** one signed restaurant takes real orders on its own domain.
- Promoting a demo to production is a configuration change and a DNS change, with no code fork (ADR-005).
- Every order the customer completes reaches the kitchen. An order that isn't acknowledged within [NEEDS CLARIFICATION: minutes] raises an alert.
- The live site keeps the quality bars of the constitution (§5).
- [NEEDS CLARIFICATION: business targets after launch, e.g. weekly online orders or the share of orders moved from delivery apps.]

## 3. Users
- **Customer:** orders from the restaurant's site on a phone, in French or English, for pickup or delivery.
- **Restaurant staff:** receive orders during service, accept them, mark them ready, and can pause ordering when the kitchen is overwhelmed.
- **Restaurant owner:** gets paid, sees their orders, chooses which payment methods to offer, and asks Haven Studios for menu changes.
- **Haven Studios (operator):** onboards the restaurant, edits menus, prices and hours on its behalf, handles refunds and support, and monitors that orders flow.

## 4. User stories & acceptance criteria

### US-1 Go live on the restaurant's domain (P1)
*As the operator, I promote a signed restaurant's demo to its live site.*
- AC1: The demo banner, noindex and demo-only checkout are removed only for that restaurant. Every other demo stays a demo (constitution §2.6).
- AC2: The site is served on the restaurant's **existing domain**. Haven Studios guides the owner (or their web contact) through the DNS change. The old demo URL redirects or stops working.
- AC3: The site launches with the restaurant's confirmed menu: real sizes and options replace the assumed ones from spec 001, prices with no value get real ones, and illustrative photos are kept, replaced or removed as agreed.
- AC4: A launch checklist (menu, hours, payment methods, delivery set-up, kitchen alerts, a test order) must be complete before ordering opens.

### US-2 Pay (P1)
*As a customer, I pay the way the restaurant allows.*
- AC1: Each restaurant chooses its payment methods: **card online**, **pay on pickup or delivery**, or both.
- AC2: Online payments go to the restaurant's own account. Haven Studios never holds the restaurant's money.
- AC3: A customer whose payment fails keeps their cart and can try again or switch method.
- AC4: The operator can refund an order in full or in part. The customer is told.
- AC5: Taxes are GST 5% + QST 9.975% for Québec. Totals on the receipt match what was charged.

### US-3 Get the order to the kitchen (P1)
*As restaurant staff, I never miss an order.*
- AC1: Each new order is sent at once by **email and SMS** to the restaurant's chosen contacts.
- AC2: A **kitchen screen** works on any tablet or phone. It shows incoming orders with a sound alert, and staff can **Accept** (with a ready time) and mark **Ready**.
- AC3: Staff can pause online ordering, or mark an item sold out, from the kitchen screen.
- AC4: An order not accepted within [NEEDS CLARIFICATION: minutes] escalates: it alerts again, then the operator is told.
- AC5: The customer sees and receives the order status (received, accepted with a time, ready or on its way).

### US-4 Deliver (P1)
*As a customer, I get my food delivered by a courier.*
- AC1: Delivery orders are dispatched to a **third-party courier service** once the restaurant accepts them.
- AC2: The delivery fee, minimum order and delivery area shown to the customer come from the courier's real quote or the restaurant's settings. [NEEDS CLARIFICATION: does the customer pay the courier's real price, or a flat fee with the restaurant absorbing the difference?]
- AC3: The customer is told when the courier picks up the order and when it is on its way.
- AC4: If no courier is available, the customer is offered pickup before paying, never after.
- AC5: The courier service is never presented as the restaurant's partner in a way that implies an affiliation the restaurant hasn't agreed to (constitution §2.2 spirit).

### US-5 Keep orders and customer data safely (P1)
- AC1: Orders are kept so that the restaurant and the operator can look them up, refund them and reconcile payments. [NEEDS CLARIFICATION: how long are orders kept?]
- AC2: Customer data follows **Law 25** and CASL: only what is needed to fulfil the order is collected, there is a privacy policy naming who is responsible, and a customer can ask for their data to be removed.
- AC3: Checkout offers a marketing **opt-in, unchecked by default**, with its purpose stated. The consent (who, when, what wording) is stored, and the restaurant can export the opted-in list. There is no campaign tool in 002.

### US-6 Run the service (P2)
*As the operator, I keep each restaurant's site current and healthy.*
- AC1: Haven Studios edits the menu, prices, hours and holiday closures on the restaurant's behalf. A change is live within [NEEDS CLARIFICATION: target time, e.g. same day].
- AC2: The operator is alerted when ordering is broken for a restaurant: the site is down, payments are failing or orders aren't being delivered to the kitchen.
- AC3: The owner can see their orders and totals for a period. [NEEDS CLARIFICATION: as a simple emailed report, or a page they log in to?]
- AC4: Haven Studios bills each restaurant a **setup fee plus a monthly fee**, outside the site. The site takes no per-order fee for Haven Studios.

## 5. Non-functional requirements
- Everything from spec 001 still holds: French first, full English, accessibility and the performance budgets.
- Availability: ordering is up during each restaurant's opening hours. [NEEDS CLARIFICATION: target uptime and support hours.]
- Security: no card data is ever handled or stored by Haven Studios' code. Staff and operator screens need a login.
- One codebase: a live restaurant is still data plus configuration, not a fork.

## 6. Out of scope (for 002)
- Restaurant owners editing their own menu (Haven Studios does it).
- Loyalty accounts, promo codes and marketing campaigns (only the consent and the export).
- Receipt printers in the kitchen (email, SMS and the kitchen screen only).
- Restaurant-run delivery drivers and in-house delivery zones as the main delivery mode. [NEEDS CLARIFICATION: should restaurants with their own drivers be supported too?]
- Registering domains for restaurants without one.

## 7. Dependencies & open questions
- An account with a payment provider that pays each restaurant directly, and one with a courier service that covers Greater Montréal and the South Shore.
- An SMS sender for kitchen alerts.
- A first signed restaurant, from the pilot pitches (leads tracker).
- Legal: the terms of sale and the privacy policy for live sites, and who is the responsible party under Law 25 (the restaurant, with Haven Studios as its processor?). [NEEDS CLARIFICATION]
- [NEEDS CLARIFICATION: the setup and monthly fee amounts, only if they shape what the site shows (e.g. a plan with or without delivery).]
