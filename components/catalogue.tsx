"use client";
import { useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Star,
  Heart,
  Plus,
  SlidersHorizontal,
  Truck,
  Undo2,
  ShoppingBag,
} from "lucide-react";
import { Button, Empty, Form, api, useShop, src, type Product } from "./ui";
import { money } from "@/lib/pricing";
const slides = [
  {
    image: "ridge",
    tag: "The trail collection",
    title: ["Take the", "long way."],
    copy: "Outdoor gear for the trail, the campsite and every mile in between.",
    action: "Shop all gear",
    url: "/shop",
  },
  {
    image: "camp",
    tag: "The camp collection",
    title: ["Stay out", "a little longer."],
    copy: "Lightweight shelters for quiet nights and slow mornings.",
    action: "Shop tents",
    url: "/shop?category=Tents",
  },
  {
    image: "walk",
    tag: "The footwear collection",
    title: ["Follow your", "own trail."],
    copy: "From loose gravel to forest paths, find your next pair.",
    action: "Shop footwear",
    url: "/shop?category=Footwear",
  },
];
function Hero() {
  const [n, set] = useState(0);
  const s = slides[n];
  return (
    <section className="hero" aria-label="Featured collections">
      <img
        src={"/" + s.image + ".webp"}
        alt=""
        fetchPriority="high"
        className="cover"
      />
      <div className="wrap">
        <div className="story" aria-live="polite">
          <div className="eyebrow">{s.tag}</div>
          <h1>
            {s.title[0]}
            <br />
            {s.title[1]}
          </h1>
          <p>{s.copy}</p>
          <Button asChild tone="primary">
            <a href={s.url}>
              {s.action}
              <ArrowRight size={20} />
            </a>
          </Button>
        </div>
        <div className="controls between">
          <div className="row">
            <b>0{n + 1}</b>
            <div className="track">
              <i style={{ width: ((n + 1) / 3) * 100 + "%" }} />
            </div>
            03
          </div>
          <div className="row">
            <button
              aria-label="Previous collection"
              onClick={() => set((n + 2) % 3)}
            >
              <ArrowLeft size={20} />
            </button>
            <button
              aria-label="Next collection"
              onClick={() => set((n + 1) % 3)}
            >
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
function rating(p: Product) {
  return p.reviews.reduce((s, r) => s + r.rating, 0) / (p.reviews.length || 1);
}
function Rating({ p }: { p: Product }) {
  return (
    <span className="rating">
      <Star size={14} fill="currentColor" />
      {p.reviews.length ? rating(p).toFixed(1) : "New"}{" "}
      <span>({p.reviews.length})</span>
    </span>
  );
}
function Save({ p }: { p: Product }) {
  const { save, bag } = useShop();
  const liked = bag.wish.includes(p.id);
  return (
    <button
      className="like"
      aria-label={"Save " + p.name}
      aria-pressed={liked}
      onClick={() => save(p.id)}
    >
      <Heart size={19} fill={liked ? "currentColor" : "none"} />
    </button>
  );
}
function Cards({ list }: { list: Product[] }) {
  return (
    <div className="shelf">
      {list.map((p) => {
        const label = !p.variants.some((v) => v.stock)
          ? "Sold out"
          : p.id === 1
            ? "Staff pick"
            : p.id === 3 || p.id === 13
              ? "New"
              : null;
        return (
          <article className="card" key={p.id}>
            <a href={"/product/" + p.id}>
              <div className="photo">
                {label && (
                  <span className={"flag " + (label === "New" ? "new" : "")}>
                    {label}
                  </span>
                )}
                <img
                  loading="lazy"
                  src={src(p.images[0])}
                  alt={p.name}
                  width={362}
                  height={362}
                />
              </div>
              <div className="between meta">
                <span>{p.brand}</span>
                <Rating p={p} />
              </div>
              <h3>{p.name}</h3>
              <b>{money(p.variants[0].price)}</b>
            </a>
            <Save p={p} />
          </article>
        );
      })}
    </div>
  );
}
export function Home() {
  const { items } = useShop();
  const featured = items.filter((p) => p.featured);
  return (
    <>
      <Hero />
      <section className="wrap section">
        <div className="between heading">
          <h2>Trail favourites</h2>
          <a className="row textlink" href="/shop">
            View all gear <ArrowRight size={18} />
          </a>
        </div>
        <Cards list={(featured.length ? featured : items).slice(0, 4)} />
      </section>
      <div className="wrap collections">
        {slides.slice(1).map((s) => (
          <a key={s.image} href={s.url}>
            <img
              loading="lazy"
              src={"/" + s.image + ".webp"}
              alt=""
              className="cover"
            />
            <span>
              {s.action}
              <ArrowUpRight />
            </span>
          </a>
        ))}
      </div>
      <section className="wrap section">
        <div className="between heading">
          <h2>Trending gear</h2>
          <a className="row textlink" href="/shop">
            Shop all <ArrowRight size={18} />
          </a>
        </div>
        <Cards
          list={items
            .filter((p) => !featured.slice(0, 4).includes(p))
            .sort((a, b) => b.trending - a.trending)
            .slice(0, 4)}
        />
      </section>
    </>
  );
}
export function Listing({ wishlist }: { wishlist: boolean }) {
  const { items, search, bag } = useShop();
  const [q, setQ] = useState(search.q ?? ""),
    [cat, setCat] = useState(search.category ?? ""),
    [brand, setBrand] = useState(""),
    [max, setMax] = useState(""),
    [available, setStock] = useState(false),
    [sort, setSort] = useState("Featured");
  const [show, toggle] = useState(false);
  const list = wishlist
    ? items.filter((p) => bag.wish.includes(p.id))
    : items.filter(
        (p) =>
          (!cat || cat === p.category) &&
          (!brand || brand === p.brand) &&
          p.variants.some(
            (v) =>
              (!max || v.price <= 100 * Number(max)) &&
              (!available || v.stock > 0),
          ) &&
          [p.name, p.brand, p.category]
            .join(" ")
            .toLowerCase()
            .includes(q.trim().toLowerCase()),
      );
  if (!wishlist)
    list.sort((a, b) =>
      sort === "Top rated"
        ? rating(b) - rating(a)
        : sort === "Price low to high"
          ? a.variants[0].price - b.variants[0].price
          : sort === "Price high to low"
            ? b.variants[0].price - a.variants[0].price
            : +b.featured - +a.featured,
    );
  const choices = (k: "category" | "brand") =>
    [...new Set(items.map((p) => p[k]))].map((s) => (
      <option key={s}>{s}</option>
    ));
  return (
    <section className="wrap section">
      <h1>{wishlist ? "Your wishlist" : cat || "All gear"}</h1>
      {!wishlist && (
        <>
          <button
            className="mobile row textlink"
            onClick={() => toggle(!show)}
            aria-expanded={show}
          >
            <SlidersHorizontal size={18} /> Filters & sort
          </button>
          <div className={"filters " + (show ? "open" : "")}>
            <label>
              Search
              <input
                placeholder="Search gear"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            <label>
              Category
              <select value={cat} onChange={(e) => setCat(e.target.value)}>
                <option value="">All categories</option>
                {choices("category")}
              </select>
            </label>
            <label>
              Brand
              <select value={brand} onChange={(e) => setBrand(e.target.value)}>
                <option value="">All brands</option>
                {choices("brand")}
              </select>
            </label>
            <label>
              Max price (₹)
              <input
                type="number"
                min="0"
                placeholder="Any price"
                value={max}
                onChange={(e) => setMax(e.target.value)}
              />
            </label>
            <label>
              Sort by
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {[
                  "Featured",
                  "Price low to high",
                  "Price high to low",
                  "Top rated",
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="row">
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => setStock(e.target.checked)}
              />{" "}
              In stock
            </label>
            <a className="textlink" href="/shop">
              Reset
            </a>
          </div>
        </>
      )}
      <p className="my-6" aria-live="polite">
        {list.length} {list.length === 1 ? "item" : "items"}
      </p>
      {list.length ? (
        <Cards list={list} />
      ) : (
        <Empty
          title={
            wishlist
              ? "Save your favourites with the heart icon."
              : "No gear matches these filters."
          }
        />
      )}
    </section>
  );
}
export function Detail({ product: p }: { product: Product }) {
  const { user, items, change, bag, notice } = useShop();
  const [v, set] = useState(p.variants.find((v) => v.stock) || p.variants[0]),
    [image, choose] = useState(p.images[0]),
    [done, sent] = useState(false);
  const n = bag.cart.find((i) => i.id === v.id)?.qty ?? 0;
  return (
    <section className="wrap section">
      <div className="crumbs">
        <a href="/shop">All gear</a> /{" "}
        <a href={"/shop?category=" + encodeURIComponent(p.category)}>
          {p.category}
        </a>{" "}
        / {p.name}
      </div>
      <div className="split detail">
        <div>
          <div className="photo">
            <img width="362" height="362" src={src(image)} alt={p.name} />
          </div>
          {p.images.length > 1 && (
            <div className="row mt-4">
              {p.images.map((i) => (
                <button key={i} onClick={() => choose(i)}>
                  <img width="72" alt={"View image " + i} src={src(i)} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="stack">
          <div className="between">
            <b>{p.brand}</b>
            <a href="#reviews">
              <Rating p={p} />
            </a>
          </div>
          <h1>{p.name}</h1>
          <h3>{money(v.price)}</h3>
          <p>{p.description}</p>
          <b>Choose an option</b>
          <div className="row flex-wrap">
            {p.variants.map((x) => (
              <button
                key={x.id}
                aria-pressed={x.id === v.id}
                className="option"
                onClick={() => set(x)}
              >
                {x.label}
              </button>
            ))}
          </div>
          <span>{v.stock ? v.stock + " in stock" : "Sold out"}</span>
          <div className="row buy">
            <Button
              className="flex-1"
              disabled={!v.stock || n >= Math.min(10, v.stock)}
              onClick={() => change(v.id, n + 1, true)}
            >
              <ShoppingBag size={19} />{" "}
              {n && n >= Math.min(10, v.stock)
                ? "Bag limit reached"
                : "Add to bag"}
            </Button>
            <Save p={p} />
          </div>
          <p className="row">
            <Truck /> Free standard delivery from ₹2,999
          </p>
          <a className="row" href="/returns">
            <Undo2 /> View return policy
          </a>
        </div>
      </div>
      <div className="split section" id="reviews">
        <div className="stack">
          <h2>Trail reviews</h2>
          {p.reviews.length ? (
            p.reviews.map((r, i) => (
              <div key={i} className="paper">
                <b>
                  {r.name} · {r.rating}/5
                </b>
                <p>{r.body}</p>
              </div>
            ))
          ) : (
            <p>No reviews yet.</p>
          )}
        </div>
        {user && !done ? (
          <Form
            className="paper"
            action={async (d) => {
              await api("review", { ...d, id: p.id, rating: +d.rating });
              sent(true);
              notice("Review submitted for moderation");
            }}
          >
            <h3>Review your purchase</h3>
            <p>For delivered orders only.</p>
            <label>
              Rating
              <select name="rating">
                {[5, 4, 3, 2, 1].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Your review
              <textarea required name="body" minLength={5} maxLength={500} />
            </label>
            <Button>Submit review</Button>
          </Form>
        ) : done ? (
          <p>Thank you. Your review is awaiting moderation.</p>
        ) : (
          <a href="/signin" className="textlink">
            Sign in to review a purchase
          </a>
        )}
      </div>
      <h2 className="heading">Related gear</h2>
      <Cards
        list={items
          .filter((i) => i.id !== p.id)
          .sort(
            (a, b) =>
              +(b.category === p.category) - +(a.category === p.category),
          )
          .slice(0, 4)}
      />
    </section>
  );
}
