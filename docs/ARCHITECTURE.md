# System and relational design

## System boundaries

```mermaid
flowchart TD
    A["Shopper or operator"] --> B["Next.js pages and React UI"]
    B --> G["Guest browser storage"]
    B --> C["Same-origin route handlers"]
    C --> D["Better Auth and staff checks"]
    D --> E["Catalogue and orders"]
    D --> F["Read-only reporting"]
    E --> H["Signed in-process payment simulation"]
    E --> I["Drizzle SQL and pg pool"]
    F --> I
    H --> I
    I --> J[("PostgreSQL 17")]
    K["Operator migration and seed commands"] --> J
```

The App Router renders catalogue and session data on request. Protected actions resolve the current session on the server. The browser submits variant IDs and quantities. It never submits a trusted unit price. For the 50-item collection, the browser can filter and sort the whole published catalogue. For a larger catalogue, move pagination and text search into indexed queries, paginate staff lists and move product images to a vetted object store.

## Entity relationship diagram

The diagrams share entity names. The crow's foot marks the many side, a ring means optional, and a double bar means exactly one. The authoritative column types, foreign keys and checks are in the two SQL migrations.

```mermaid
erDiagram
  USER ||--o{ ACCOUNT : credentials
  USER ||--o{ SESSION : opens
  USER ||--o| STAFF : privileges
  USER ||--o{ ADDRESSES : saves
  USER ||--o{ SUPPORT : submits
  USER ||--o{ AUDIT : performs
  USER ||--o{ CART : holds
  USER ||--o{ WISHLIST : saves
  USER ||--o{ REVIEWS : writes
  CATEGORIES ||--o{ PRODUCTS : classifies
  BRANDS ||--o{ PRODUCTS : makes
  PRODUCTS ||--o{ PHOTOS : displays
  PRODUCTS ||--o{ VARIANTS : offers
  PRODUCTS ||--o{ REVIEWS : receives
  PRODUCTS ||--o{ WISHLIST : shortlisted
  VARIANTS ||--o{ CART : selected
  USER {
    text id PK
    text email UK
    text name
  }
  STAFF {
    text user_id PK,FK
    text role
  }
  PRODUCTS {
    int id PK
    int category_id FK
    int brand_id FK
    boolean archived
  }
  VARIANTS {
    int id PK
    int product_id FK
    int price
    int stock
    boolean active
  }
  CART {
    text user_id PK,FK
    int variant_id PK,FK
    int qty
  }
  WISHLIST {
    text user_id PK,FK
    int product_id PK,FK
  }
  PHOTOS {
    int product_id PK,FK
    int position PK
    int asset
  }
  REVIEWS {
    int id PK
    int product_id FK
    text user_id FK
    int rating
    boolean visible
  }
```

```mermaid
erDiagram
  USER ||--o{ PAYMENTS : attempts
  USER ||--o{ ORDERS : places
  PAYMENTS ||--o| ORDERS : settles
  COUPONS o|--o{ ORDERS : discounts
  ORDERS ||--|{ LINES : contains
  ORDERS ||--|{ EVENTS : tracks
  ORDERS ||--o| REQUESTS : receives
  VARIANTS ||--o{ LINES : sold
  VARIANTS ||--o{ STOCK_EVENTS : changes
  ORDERS o|--o{ STOCK_EVENTS : triggers
  PAYMENTS {
    uuid id PK
    text user_id FK
    uuid attempt
    bigint amount
    text state
  }
  ORDERS {
    uuid id PK
    text user_id FK
    uuid payment_id FK,UK
    text coupon FK
    jsonb address
    text status
    bigint total
  }
  LINES {
    uuid order_id PK,FK
    int variant_id PK,FK
    text category
    int qty
    int price
  }
  STOCK_EVENTS {
    int id PK
    int variant_id FK
    uuid order_id FK
    int delta
  }
  REQUESTS {
    uuid order_id PK,FK
    text kind
    text decision
  }
```

A user has one current basket and wishlist, represented by their item rows. No header is needed until multiple lists per user are supported. A customer has no staff row. Product availability depends on product publication, the active option and positive stock. Removing a catalogue item archives it. An order captures the delivery address, method, charges, category and item descriptions at sale time. The coupon code on an order is its redemption record. Events retain a timeline, including the outcome of a prior cancellation if a return later replaces that request. Stock is materialized on each variant and reconciled with signed movements. A nullable order link supports opening balances and manual counts. Verification, rateLimit, throttle, fixtures and ridge_migrations store operational state separately.

## Order lifecycle

```mermaid
flowchart TD
  A["Locked cart and prices"] --> B{"Simulation"}
  B -->|Decline| C["Save failed payment and keep bag"]
  B -->|Approve| D["Confirmed"]
  D --> E["Packed"]
  E --> F["Shipped"]
  F --> G["Delivered"]
  D --> H["Cancel request"]
  E --> H
  G --> I["Return request"]
  H --> J{"Staff decision"}
  I --> J
  J -->|Approve| K["Refund and restock once"]
  J -->|Decline| L["Keep prior fulfilment state"]
```

Checkout locks the buyer, replays a previously settled attempt if present, locks cart and variant rows in ascending ID order, then validates stock and the coupon. A server-signed quote covers the buyer, lines, prices, quantity, shipping, coupon and calculated costs. The simulator signs and verifies an internal event. The successful transaction writes one payment, order, sale lines, movements and event before clearing the cart. Any statement failure rolls back all of these. A declined attempt writes only a payment. The attempt key is unique per buyer. The service allows a maximum of ten units per variant.

Order requests serialize on the order row. A pending request blocks fulfilment changes. A refund updates the original payment state. This is a demonstration without partial returns, deferred gateway callbacks or a double-entry accounting ledger.
