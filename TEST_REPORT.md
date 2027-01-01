# Acceptance report · 1 January 2027

**Local acceptance passed. Protected cloud preview verified with read-only requests.** Public release and GitHub-connected delivery are separate steps.

## Executed checks

A new directory was populated from a Git archive. A clean `npm ci` was followed by `npm run local -- --test` with CHROMIUM_PATH set to an available headless Chromium 158 executable. The tests used Node 24, PostgreSQL 17.12 on a fresh isolated cluster, a production Next.js 16.5.3 build and one Playwright worker. No test used production records.

| Stage | Result |
|---|---|
| Dependency installation from lockfile | Passed |
| TypeScript and production build | Passed |
| Migrate, seed and repeated setup | Passed. A second setup skipped existing fixtures |
| Vitest | 9 passed, 0 failed |
| Playwright | 5 passed, 0 failed |
| npm audit | Zero known findings in the production and full audit snapshots |
| Protected preview | Ready. Home, registration, sign-in, a product and catalogue each returned HTTP 200 |
| Cloud access control | GET manage, analytics and export each returned HTTP 401 without an application session |
| Cloud database | 50 products, 130 variants, 36 customers, 180 orders, 152 reviews. No mismatches in orders, payment amounts or stock totals |

### Vitest

1. Discount and tax rounding, threshold shipping and express freight.
2. Fixture count, guest cart and wishlist merge, wishlist removal.
3. Denied admin writes, forged event, invalid coupon, injected price, invalid quantity and unverified review.
4. Declined payment, unchanged inventory, concurrent idempotent retry, ownership checks, approved cancellation, refund and duplicate refund denial.
5. Two independent buyers contending for one unit, stale operator edit, fulfilment transitions, review moderation, return, stock restoration and product archive.
6. Reconciliation with the payment ledger, inventory event balances, monthly rollup, empty date filter and CSV output.
7. Profile update, address isolation and deletion, operator support inbox.
8. Category and brand changes, coupon updates and deactivation, stale signed quote rejection, line deletion and audit records.
9. Trusted preview hostname selection and denied privileged operation without the server switch.

### Chromium and accessibility

1. Homepage carousel, keyboard search, combined filters, sorting and reset.
2. Tablet and mobile widths, keyboard dismissal of the menu, layout overflow and automated accessibility checks.
3. Variant selection, guest cart and wishlist, registration with bag transfer, reload, saved address, shipping, invalid and valid coupons, declined and successful payment, PDF signature, cancellation request, order history, logout and login.
4. Signed-out and customer authorization, cross-origin rejection, price tampering, invoice ownership, restricted recruiter exports, date filters and dashboard.
5. Private operator creation and editing of products, stock change and archiving.

Axe scanned selected states of the homepage, shop, detail, registration, checkout and dashboard with WCAG 2.0 and 2.1 A/AA tags. No violations were reported by these automated checks. Responsive checks included 360, 390, 768 and 1440 pixel widths. The 400 response logged during checkout is the intentionally invalid coupon test.

## Debugging history

The first browser run passed two workflows. Three ambiguous selectors were corrected and screenshot capture was delayed until the page heading appeared. A subsequent run passed four workflows and encountered the sign-up limit when creating staff. The fixture now provisions staff through the internal auth API and signs them in normally. Rate limits remain enabled. All five workflows passed after the changes and again on a clean build. The first Vercel build was canceled before publication because of the automatic production target. Its successor completed as a protected preview.

## Outstanding checks

Cloud verification covered reads, catalogue content and access denial. Cloud registration, paid simulations, persisted sessions and write operations were not exercised. Local PDF tests checked the response signature. Manual PDF rendering for every language is unverified. The PDF uses a basic Latin font and replaces unsupported characters with spaces. No Windows, WebKit, Firefox, physical-device, manual screen reader, load, restore, penetration or payment-provider testing was performed. GitHub Actions has not been run remotely. Only synthetic data should be used.
