# Analytics and reconciliation

The dashboard reads one repeatable-read, read-only PostgreSQL transaction per request. Dates include both endpoints in Asia/Kolkata. The range selects orders by creation time. Refunds remove a sale from the original period. Current inventory and total registered customers are independent of date filters. Months without any order are omitted. CSV uses integer paise, counts and labels. Divide paise by 100 for rupees in Power BI, Tableau or Excel.

| Metric | Definition | Neon seed baseline |
|---|---|---:|
| Paid revenue | Sum of order totals linked to payments still marked paid, including freight and demo tax | ₹7,10,196.40 |
| Orders | All order rows, including refunded orders | 180 |
| Paid orders | Orders still marked paid | 164 |
| Average paid order | Paid revenue divided by paid orders, rounded to one paisa | ₹4,330.47 |
| Customers | All registered users without a staff role | 36 |
| Repeat buyer rate | Buyers with at least two paid orders divided by buyers with at least one | 29 / 36 = 80.6% |
| Cancellations | Cancelled orders divided by all orders | 10 / 180 = 5.6% |
| Returns | Returned orders divided by all orders | 6 / 180 = 3.3% |
| Low stock | Active options on published products at five units or fewer | 11 |

The category chart uses historical line price times units on paid orders, before order-level discounts, shipping and tax. It will differ from paid revenue. Best sellers group paid units under the current product name. The storefront's trending section uses the last 90 days of paid units, excluding the featured shelf. Segments count customers with one, two to four, or at least five paid orders. Empty denominators show a dash. The charts in screenshots may contain extra integration-test accounts and purchases.

## Independent validation

Run the following read-only checks against a demo database. Each mismatch query should return zero rows. The first query uses payments independently of the order-based dashboard.

```sql
SELECT count(*) AS paid_orders, sum(amount) AS paid_paise, round(avg(amount)) AS avg_paise
FROM payments WHERE state='paid';

SELECT o.id
FROM orders o JOIN payments p ON p.id=o.payment_id
WHERE o.total<>p.amount OR p.user_id<>o.user_id OR
  o.subtotal IS DISTINCT FROM
    (SELECT sum(l.price::bigint*l.qty) FROM lines l WHERE l.order_id=o.id);

SELECT v.id FROM variants v LEFT JOIN stock_events e ON e.variant_id=v.id
GROUP BY v.id HAVING v.stock<>coalesce(sum(e.delta),0);
```

For a presentation, apply a single month, export the report and compare monthly revenue against the independent query with the same order-date filter. Place a paid demo order and check the revenue increase. Approve a cancellation in an isolated operator session and check that the order remains in total order count while revenue and stock return to the earlier values.
