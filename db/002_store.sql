create table staff (
 user_id text primary key references "user", role text not null check(role in ('admin','recruiter'))
);
create table addresses (
 id uuid primary key default gen_random_uuid(), user_id text not null references "user",
 recipient text not null, street text not null, city text not null, state text not null,
 pin text not null check(pin ~ '^[1-9][0-9]{5}$'), unique(user_id,recipient,street,city,state,pin)
);
create table categories(id serial primary key,name text not null unique);
create table brands(id serial primary key,name text not null unique);
create table products(
 id serial primary key,name text not null unique,description text not null,
 category_id int not null references categories,brand_id int not null references brands,
 archived boolean not null default false,featured boolean not null default false
);
create index catalogue on products(category_id,brand_id) where not archived;
create table photos(
 product_id int references products,position smallint check(position between 1 and 4),
 asset int not null check(asset between 1 and 48),primary key(product_id,position)
);
create table variants(
 id serial primary key,product_id int not null references products,label text not null,
 price int not null check(price between 100 and 10000000),stock int not null check(stock between 0 and 1000000),
 active boolean not null default true,unique(product_id,label)
);
create table cart (
 user_id text references "user",variant_id int references variants,qty int not null check(qty between 1 and 10),primary key(user_id,variant_id)
);
create table wishlist(user_id text references "user",product_id int references products,primary key(user_id,product_id));
create table coupons (
 code text primary key check(code ~ '^[A-Z0-9]{3,16}$'),percent int not null check(percent between 1 and 75),
 minimum int not null check(minimum>=0),active boolean not null default true
);
create table payments(
 id uuid primary key default gen_random_uuid(), user_id text not null references "user", attempt uuid not null,
 amount bigint not null check(amount>=0),state text not null check(state in ('paid','declined','refunded')),
 created timestamptz not null default now(),unique(user_id,attempt)
);
create table orders (
 id uuid primary key default gen_random_uuid(),user_id text not null references "user",
 payment_id uuid not null unique references payments,created timestamptz not null default now(),
 address jsonb not null,shipping text not null check(shipping in ('standard','express')),
 status text not null check(status in ('confirmed','packed','shipped','delivered','cancelled','returned')),
 coupon text references coupons,subtotal bigint not null check(subtotal>=0),discount bigint not null check(discount between 0 and subtotal),
 freight int not null check(freight>=0),tax bigint not null check(tax>=0),
 total bigint generated always as (subtotal-discount+freight+tax) stored
);
create index orders_buyer on orders(user_id,created desc);
create index sales_period on orders(created,status);
create table lines(
 order_id uuid references orders,variant_id int references variants, title text not null,category text not null,
 qty int not null check(qty between 1 and 10),price int not null check(price>0),
 primary key(order_id,variant_id)
);
create index variant_sales on lines(variant_id);
create table events(
 id serial primary key,order_id uuid not null references orders,created timestamptz not null default now(),description text not null
);
create index order_timeline on events(order_id,created);
create table requests(
 order_id uuid primary key references orders,kind text not null check(kind in ('cancel','return')),reason text not null,
 decision text not null default 'pending' check(decision in ('pending','approved','declined')),created timestamptz not null default now()
);
create table stock_events(
 id serial primary key,variant_id int not null references variants,delta int not null,
 reason text not null,order_id uuid references orders,created timestamptz not null default now(),unique(order_id,variant_id,reason)
);
create index stock_history on stock_events(variant_id,created);
create table reviews(
 id serial primary key,product_id int not null references products,user_id text not null references "user",
 rating smallint not null check(rating between 1 and 5),body text not null,visible boolean not null default false,
 created timestamptz not null default now(),unique(product_id,user_id)
);
create table audit(
 id bigserial primary key,actor text not null references "user",action text not null,target text not null,created timestamptz not null default now()
);
create table throttle(bucket text primary key,hits int not null,expires timestamptz not null);
create index throttle_expiry on throttle(expires);
create table support(id serial primary key,sender text not null references "user",message text not null,created timestamptz default now());
create table fixtures(name text primary key);

