# HTTP interface

Base path `/api`. JSON responses are private and uncached. POST requires `Content-Type: application/json` and an Origin exactly matching the configured site. Use the session cookie returned by Better Auth. No bearer token is exposed to the UI. IDs for products and variants are positive integers. Orders, attempts and addresses use UUIDs. Monetary values use integer paise.

| Method and suffix | Access | Input or response |
|---|---|---|
| GET products | Public | Published products, active variants, photos, recent unit counts and approved reviews |
| POST auth/sign-up/email | Public | name, email and password of 10–100 characters |
| POST auth/sign-in/email | Public | email and password |
| POST auth/sign-out | Session | Empty JSON object |
| GET basket | Session | Cart lines and wished product IDs |
| POST cart | Shopper | id of variant and absolute qty from 0 to 10. Zero removes a line |
| POST wish | Shopper | id of product and boolean saved |
| POST merge | Shopper | cart array of id and qty, wish array of product IDs. Merge once after login |
| POST profile | Shopper | name |
| GET addresses | Session | Own saved addresses |
| POST address | Shopper | recipient, street, city, state, pin as six-digit string |
| POST remove-address | Shopper | id of own address |
| POST quote | Shopper | shipping and coupon. Returns calculated costs and signed quote |
| POST checkout | Shopper | Same choices, signed quote, attempt UUID, outcome, address. Response contains state and order id on success |
| GET orders | Session | Own orders with item summaries, events and request status |
| GET invoice?id=UUID | Owner | Downloadable demonstration PDF |
| POST request | Shopper | id of own order and reason. Server derives cancel or return from order state |
| POST review | Shopper | Product id, rating 1–5, body. Requires delivered order, queues moderation |
| POST contact | Shopper | message of 5–500 characters. Persists in local operator inbox |
| GET analytics or export | Analyst or private operator | Optional start and end in YYYY-MM-DD. Report JSON or aggregate CSV |
| GET manage | Private operator | Catalogue including archived options, groups, orders, coupons, reviews, customer summary and inbox |
| POST admin-group | Private operator | type of brands or categories, name, optional id to rename |
| POST admin-product | Private operator | Product and option payload below. Omit id to create |
| POST admin-review | Private operator | Review id and boolean visible |
| POST admin-coupon | Private operator | code, percent from 1 to 75, minimum in paise and active |
| POST admin-order | Private operator | Order id and action of packed, shipped, delivered, approved or declined |

## Purchase example

With a signed-in shopper and a nonempty bag, request a quote with the same delivery and coupon choices as checkout. Reuse the attempt UUID only when retrying that same operation. To try again after a recorded decline, generate a new UUID. The browser uses `crypto.randomUUID()`.

```js
const post = async (path, data) => {
  const response = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
};
const choices = { shipping: "standard", coupon: "TRAIL10" };
const { quote } = await post("quote", choices);
const attempt = crypto.randomUUID();
const result = await post("checkout", {
  ...choices, quote, attempt, outcome: "paid",
  address: { recipient: "Demo Walker", street: "14 Sample Lane", city: "Panaji", state: "Goa", pin: "403001" }
});
```

Other choices include `express` and `declined`. An empty coupon string is valid. Declines return HTTP 200 with state declined because the simulation itself completed. The simulator accepts no card, transfer or wallet details.

## Catalogue example

```json
{
  "name": "Field Pack",
  "description": "Weekend pack with a roll top.",
  "category_id": 1,
  "brand_id": 1,
  "featured": false,
  "archived": false,
  "images": [5],
  "variants": [
    { "label": "24 L", "price": 249900, "stock": 12, "active": true }
  ]
}
```

Existing variants require id and previous stock. Send all existing variants, marking discontinued ones inactive. Image IDs 1–48 identify local product assets. Up to four photos may be selected. Error responses have an error string. Expect 400 for input problems, 401 for missing authentication, 403 for disallowed access or origin, 404 for missing resources, 409 for conflicting state, 413 or 415 for request format, 429 for throttling and 500 for unexpected failures.
