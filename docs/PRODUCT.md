# Ridgefolk · project brief

A non-commercial Indian hiking shop for a technical portfolio. Visitors can plan a trip, compare equipment and see a fictional purchase through to fulfilment. The store operator can explain stock movements and net sales from the same records. No real payment, delivery, real personal details or marketing integrations.

## Release stories and acceptance

| User | Goal | Observable result |
|---|---|---|
| Visitor | Find a pack under a budget and compare choices | Search, brand, category, availability, price and sort combine. Links open a variant selector with stock, photos, reviews and related gear. |
| Returning shopper | Keep a shortlist and basket | Guest items merge on sign-in. The server restores both on another device. |
| Shopper | Understand every charge and safely retry | Quoted INR breakdown matches the invoice. Declines preserve stock and bag. Two submissions never sell the last unit twice. |
| Customer | Manage a profile, address and purchases | Private order timeline, printable invoice, request and review workflows persist. |
| Operator | Maintain catalogue and resolve orders | Authenticated writes update inventory, history and audit records together. |
| Recruiter | Examine business outcomes without write privileges | Filter sales by period, inspect products and customer segments, export aggregates without addresses. |

## Nonfunctional scope

Aim for keyboard access and WCAG AA contrast, responsive layouts down to 360 px, compressed local assets, indexed reads and bounded writes. Require validated origin, per-user data isolation, server-side pricing, integer paise, transaction rollback, protected credentials and a repeatable test dataset. No public admin provisioning, no raw card details, no production fulfilment. Validate at release and disclose unverified areas.

## Sitemap and flows

Home → shop by activity or category → filter → product → bag / favourites → sign in → checkout → confirmation → order → invoice or service request.
Account → details / addresses / orders. Footer → FAQ / contact / returns / privacy.
Staff → insights / reports. Private operator → catalogue / inventory / taxonomy / orders and requests / customers / offers / reviews.

## Layout sketches

Desktop uses a centered utility strip, brand and navigation row with four utility actions, a panoramic field photograph with a left-aligned campaign and a four-column gear shelf. The shop uses filters above results. Detail pairs a large photo with the buy panel. Checkout pairs a form with a sticky summary. Mobile collapses navigation to a drawer, uses two cards per row and stacks detail and forms. Dialogs trap focus and support Escape.

The angular ridgeline mark, bold Manrope display, Inter body type, ink text on warm paper, forest surfaces and signal orange actions connect the store and back office. Use a 4 px spacing scale, pill badges, tactile controls, consistent optical sizing and clear focus rings. Respect reduced motion.

## Milestones

1. Feasibility, decisions, product flows and isolated repository.
2. PostgreSQL schema, idempotent fixture and access setup.
3. Authenticated read/write services, shopping, checkout and operations.
4. Storefront, account, reporting and database integration.
5. Independent transaction, browser, accessibility and production build checks.
6. Private preview when accounts permit, deployment runbook, screenshots and handoff.
