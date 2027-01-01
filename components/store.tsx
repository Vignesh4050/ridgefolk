"use client";
import { useEffect, useState, useRef } from "react";
import {
  Search,
  Menu,
  ShoppingBag,
  Heart,
  UserRound,
  Truck,
  ChevronDown,
  ArrowRight,
  Check,
  X,
} from "lucide-react";
import {
  Context,
  Modal,
  Logo,
  api,
  useShop,
  src,
  type Product,
  type Bag,
} from "./ui";
import type { Actor } from "@/lib/guard";
import { Home, Listing, Detail } from "./catalogue";
import { Cart, Checkout, Auth, Account, Orders, Information } from "./customer";
import Admin from "./admin";
const links = [1, 2, 4, 5, 8];
const guestKey = "ridgefolk-bag";
export const shopHref = (c: string) =>
  "/shop?category=" + encodeURIComponent(c);
function Header() {
  const { user, items, bag } = useShop();
  const [panel, set] = useState(""),
    [q, update] = useState("");
  const count = bag.cart.reduce((t, i) => t + i.qty, 0);
  const categories = Array.from(new Set(items.map((i) => i.category)));
  const close = () => set("");
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="announcement">
        <Truck size={16} /> Free shipping on orders of ₹2,999 and above{" "}
        <span className="promo">
          Use <b>TRAIL10</b> for 10% off
        </span>
      </div>
      <header className="wrap between">
        <button
          className="icon mobile"
          aria-label="Open navigation"
          onClick={() => set("Menu")}
        >
          <Menu />
        </button>
        <Logo />
        <nav aria-label="Main">
          <button onClick={() => set("Shop gear")}>
            Shop gear <ChevronDown size={15} />
          </button>
          {links
            .map((id) => items.find((p) => p.category_id === id)?.category)
            .filter((c): c is string => !!c)
            .map((c) => (
              <a key={c} href={shopHref(c)}>
                {c}
              </a>
            ))}
        </nav>
        <div className="utilities">
          <button
            className="icon"
            aria-label="Search"
            onClick={() => set("Search")}
          >
            <Search />
          </button>
          <a
            className="icon desktop"
            aria-label="Account"
            href={user ? "/account" : "/signin"}
          >
            <UserRound />
            {user && <i />}
          </a>
          <a className="icon desktop" aria-label="Wishlist" href="/wishlist">
            <Heart />
            {bag.wish.length > 0 && <i />}
          </a>
          <a
            className="icon"
            aria-label={"Shopping bag, " + count + " items"}
            href="/bag"
          >
            <ShoppingBag />
            <small>{count}</small>
          </a>
        </div>
      </header>
      {panel && (
        <Modal title={panel} close={close}>
          {panel === "Search" ? (
            <>
              <form className="inlineForm" action="/shop">
                <input
                  name="q"
                  autoFocus
                  aria-label="Search gear"
                  placeholder="Search tents, packs, boots…"
                  value={q}
                  onChange={(e) => update(e.target.value)}
                />
                <button className="btn dark">Search</button>
              </form>
              {q && (
                <div className="stack">
                  {items
                    .filter((p) =>
                      [p.name, p.category, p.brand]
                        .join(" ")
                        .toLowerCase()
                        .includes(q.toLowerCase()),
                    )
                    .slice(0, 5)
                    .map((p) => (
                      <a href={"/product/" + p.id} className="row" key={p.id}>
                        <img
                          width="44"
                          height="44"
                          src={src(p.images[0])}
                          alt=""
                        />
                        {p.name}
                      </a>
                    ))}
                </div>
              )}
            </>
          ) : (
            <div className="drawer">
              <a href="/shop">
                All gear <ArrowRight />
              </a>
              {categories.map((c) => (
                <a key={c} href={shopHref(c)}>
                  {c}
                </a>
              ))}
              <a href="/account">My account</a>
              <a href="/wishlist">Wishlist</a>
              {user && user.role !== "customer" && (
                <a href="/admin">Staff dashboard</a>
              )}
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="between">
          <Logo />
          <div className="row flex-wrap">
            <a href="/shop">Shop all</a>
            <a href="/contact">Contact</a>
            <a href="/faq">FAQ</a>
            <a href="/returns">Returns</a>
            <a href="/privacy">Privacy</a>
          </div>
        </div>
        <div className="between fine">
          <span>© Ridgefolk · Portfolio demonstration</span>
          <span>India / INR · Simulated payments only</span>
        </div>
      </div>
    </footer>
  );
}
export default function Store({
  page,
  id,
  search,
  user,
  items,
  initial,
  privateMode,
}: {
  page: string;
  id: string;
  search: Record<string, string>;
  user: Actor | null;
  items: Product[];
  initial: Bag;
  privateMode: boolean;
}) {
  const [bag, setBag] = useState(initial),
    [message, tell] = useState("");
  const lock = useRef(false);
  function apply(b: Bag) {
    setBag(b);
    if (!user) localStorage.setItem(guestKey, JSON.stringify(b));
  }
  useEffect(() => {
    if (user) return;
    try {
      const stored = JSON.parse(localStorage.getItem(guestKey) || "null");
      if (stored && Array.isArray(stored.cart) && Array.isArray(stored.wish))
        setBag(stored);
    } catch {}
  }, [user]);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => tell(""), 4200);
      return () => clearTimeout(t);
    }
  }, [message]);
  async function change(key: number, qty: number, added = false) {
    if (lock.current) return;
    lock.current = true;
    try {
      const v = items.flatMap((i) => i.variants).find((v) => v.id === key);
      if (qty < 0 || qty > 10 || qty > (v?.stock ?? 0))
        throw Error("Quantity exceeds available stock or the limit of 10.");
      const cart = bag.cart.filter((i) => i.id !== key);
      if (qty) cart.push({ id: key, qty });
      apply(
        user
          ? await api("cart", { id: key, qty })
          : { ...bag, cart: cart.sort((a, b) => a.id - b.id) },
      );
      if (added) tell("Added to your bag");
    } catch (e: any) {
      tell(e.message);
    } finally {
      lock.current = false;
    }
  }
  async function save(key: number) {
    if (lock.current) return;
    lock.current = true;
    try {
      const saved = !bag.wish.includes(key);
      apply(
        user
          ? await api("wish", { id: key, saved })
          : {
              ...bag,
              wish: saved
                ? [...bag.wish, key]
                : bag.wish.filter((i) => i !== key),
            },
      );
      tell(saved ? "Saved to wishlist" : "Removed from wishlist");
    } catch (e: any) {
      tell(e.message);
    } finally {
      lock.current = false;
    }
  }
  const route = () => {
    switch (page) {
      case "home":
        return <Home />;
      case "shop":
      case "wishlist":
        return <Listing wishlist={page === "wishlist"} />;
      case "product":
        return <Detail product={items.find((p) => p.id === Number(id))!} />;
      case "bag":
        return <Cart />;
      case "checkout":
        return <Checkout />;
      case "signin":
      case "register":
        return <Auth register={page === "register"} />;
      case "account":
        return <Account />;
      case "order":
      case "orders":
        return <Orders id={id} />;
      case "admin":
        return <Admin privateMode={privateMode} />;
      default:
        return <Information page={page} />;
    }
  };
  return (
    <Context.Provider
      value={{ bag, user, items, save, change, notice: tell, search }}
    >
      <Header />
      <main id="main">{route()}</main>
      <Footer />
      <div role="status" className={message ? "toast" : "sr-only"}>
        {message && (
          <>
            {message.startsWith("Added") && <Check size={16} />}
            {message}{" "}
            {message.startsWith("Added") && (
              <a className="underline" href="/bag">
                View bag
              </a>
            )}
            <button aria-label="Dismiss" onClick={() => tell("")}>
              <X size={17} />
            </button>
          </>
        )}
      </div>
    </Context.Provider>
  );
}
