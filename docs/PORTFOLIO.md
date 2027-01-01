# Ridgefolk | Portfolio copy

## LinkedIn

I built Ridgefolk, a full-stack outdoor gear store, to explore how checkout decisions affect retail analytics. The most interesting test was selling the last unit of a product to two customers at once. PostgreSQL row locks allowed one purchase and stopped the other. Retrying the successful payment returned the existing order.

I also built a read-only reporting dashboard and reconciled it against synthetic payment and inventory records. The initial dataset has 50 products, 130 variants and 180 orders. The project uses Next.js, TypeScript, PostgreSQL, Drizzle, Better Auth, Vitest and Playwright. All payments are simulated.

## Portfolio

Ridgefolk connects a mobile storefront with catalogue administration, stock movements, order fulfilment and sales reporting. Customers can save equipment, apply a discount, retry a declined payment and download an invoice. A private operator manages variants and handles returns. The reporting account can explore paid revenue, repeat purchases and stock alerts without customer-level access.

## Résumé bullets

- Built a Next.js and PostgreSQL commerce application with 50 seeded products, 130 variants, 36 synthetic customers and 180 historical orders.
- Implemented transaction-safe checkout with server-calculated prices, duplicate-attempt handling and row-level inventory locking. Verified that only one of two concurrent last-unit purchases succeeded.
- Developed date-filtered sales reports and CSV exports. Reconciled 180 cloud orders and 130 inventory balances with zero discrepancies in the synthetic baseline.
- Deployed a protected Vercel preview backed by a dedicated Neon PostgreSQL database. Tested checkout, access restrictions, refunds and mobile layouts with Vitest, Playwright and axe.

## Three-minute interview demonstration

1. Show the product shelf, search for a tent and filter by budget. Save it to the wishlist, then add a variant to the bag.
2. Register with fictional details, try TRAIL10 and decline the first payment. Retry with success and download the demonstration invoice.
3. In a separate private local browser profile, open the operator account, approve a cancellation and show the restored stock.
4. Use the reporting role to export the affected month. Explain why gross merchandise by category differs from total paid revenue.
