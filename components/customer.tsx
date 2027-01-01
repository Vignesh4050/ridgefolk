"use client";
import { useEffect, useState, useRef } from "react";
import {
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Download,
  CheckCircle2,
} from "lucide-react";
import { Button, Empty, Form, Field, api, useShop, useData, src } from "./ui";
import { money, calculate, day } from "@/lib/pricing";
const guestKey = "ridgefolk-bag";
export function Auth({ register }: { register: boolean }) {
  const { search } = useShop();
  const suffix = search.next ? "?next=" + encodeURIComponent(search.next) : "";
  return (
    <section className="wrap section narrow">
      <Form
        className="paper"
        action={async (data) => {
          await api(
            "auth/" + (register ? "sign-up" : "sign-in") + "/email",
            data,
          );
          const saved = localStorage.getItem(guestKey);
          if (saved) {
            try {
              await api("merge", JSON.parse(saved));
              localStorage.removeItem(guestKey);
            } catch (e: any) {
              if (e.message.includes("customer account")) {
                location.assign("/account");
                return;
              }
              throw Error(
                "Signed in, but guest items could not be synced. Return to your account and try again.",
              );
            }
          }
          location.assign(
            ["checkout", "admin", "orders", "bag", "contact"].includes(
              search.next,
            )
              ? "/" + search.next
              : "/account",
          );
        }}
      >
        <h1>{register ? "Create account" : "Welcome back"}</h1>
        <p>Demo store. Use fictional details and a unique test password.</p>
        {register && (
          <Field
            name="name"
            label="Name"
            minLength={2}
            maxLength={60}
            autoComplete="name"
          />
        )}
        <Field name="email" type="email" label="Email" autoComplete="email" />
        <Field
          name="password"
          type="password"
          label="Password (10+ characters)"
          minLength={10}
          maxLength={100}
          autoComplete={register ? "new-password" : "current-password"}
        />
        <Button>{register ? "Create account" : "Sign in"}</Button>
        <a
          className="textlink"
          href={(register ? "/signin" : "/register") + suffix}
        >
          {register ? "Already registered? Sign in" : "Create an account"}
        </a>
      </Form>
    </section>
  );
}
function Lines({ editable = false }: { editable?: boolean }) {
  const { items, bag, change } = useShop();
  return (
    <div className="stack">
      {bag.cart.map((i) => {
        const p = items.find((p) => p.variants.some((v) => v.id === i.id)),
          v = p?.variants.find((v) => v.id === i.id);
        return (
          <div key={i.id} className="bagline">
            {p && (
              <a href={"/product/" + p.id}>
                <img
                  width="92"
                  height="92"
                  src={src(p.images[0])}
                  alt={p.name}
                />
              </a>
            )}
            <div className="flex-1">
              <b>{p?.name || "Unavailable item"}</b>
              <p>
                {v?.label} · Qty {i.qty}
              </p>
              {(!v || i.qty > v.stock) && (
                <span role="alert">Update quantity or remove this item.</span>
              )}
              {editable && (
                <div className="row mt-2">
                  <div className="stepper">
                    <button
                      aria-label="Decrease quantity"
                      onClick={() => change(i.id, i.qty - 1)}
                    >
                      <Minus size={15} />
                    </button>
                    {i.qty}
                    <button
                      disabled={!v || i.qty >= Math.min(v.stock, 10)}
                      aria-label="Increase quantity"
                      onClick={() => change(i.id, i.qty + 1)}
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                  <button
                    aria-label="Remove item"
                    className="icon"
                    onClick={() => change(i.id, 0)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              )}
            </div>
            {v && <b>{money(v.price * i.qty)}</b>}
          </div>
        );
      })}
    </div>
  );
}
export function Costs({ value: v }: { value: any }) {
  return (
    <div className="stack costs">
      {[
        ["Subtotal", v.subtotal],
        ["Discount", -v.discount],
        ["Shipping", v.freight],
        ["Demo tax (5%)", v.tax],
        ["Total", v.total],
      ].map(([k, n]) => (
        <div key={k} className="between">
          <span>{k}</span>
          <b>{money(n)}</b>
        </div>
      ))}
    </div>
  );
}
export function Cart() {
  const { bag, user, items } = useShop();
  const variants = items.flatMap((i) => i.variants);
  const sub = bag.cart.reduce(
    (sum, i) => sum + i.qty * (variants.find((v) => v.id === i.id)?.price ?? 0),
    0,
  );
  return (
    <section className="wrap section">
      <h1 className="heading">Shopping bag</h1>
      {bag.cart.length ? (
        <div className="split">
          <Lines editable />
          <aside className="paper stack">
            <h2>Estimated total</h2>
            <Costs value={calculate(sub, 0, "standard")} />
            <p>Apply a coupon and choose delivery at checkout.</p>
            <Button asChild>
              <a href={user ? "/checkout" : "/signin?next=checkout"}>
                Checkout <ArrowRight size={18} />
              </a>
            </Button>
            <a className="textlink" href="/shop">
              Continue shopping
            </a>
          </aside>
        </div>
      ) : (
        <Empty title="Your bag is empty" />
      )}
    </section>
  );
}
const fields = {
  recipient: "Recipient",
  street: "Street address",
  city: "City",
  state: "State",
  pin: "PIN code",
};
function AddressFields({ a = {} }: { a?: any }) {
  return (
    <div className="fields">
      {Object.entries(fields).map(([k, label]) => (
        <Field
          key={k}
          name={k}
          label={label}
          minLength={2}
          maxLength={k === "pin" ? 6 : 100}
          pattern={k === "pin" ? "[1-9][0-9]{5}" : undefined}
          defaultValue={a[k] || ""}
        />
      ))}
    </div>
  );
}
export const addressText = (a: any) =>
  Object.keys(fields)
    .map((k) => a[k])
    .join(", ");
export function Checkout() {
  const { bag, user } = useShop();
  const { data: addresses } = useData("addresses");
  const [chosen, choose] = useState(""),
    [shipping, ship] = useState("standard"),
    [coupon, apply] = useState(""),
    [draft, edit] = useState(""),
    [outcome, simulate] = useState("paid");
  const [cost, set] = useState<any>(null),
    [error, fail] = useState(""),
    [busy, lock] = useState(false),
    [save, remember] = useState(false);
  const attempt = useRef("");
  useEffect(() => {
    let live = true;
    fail("");
    set(null);
    if (bag.cart.length)
      api("quote", { shipping, coupon })
        .then((r) => {
          if (live) set(r);
        })
        .catch((e) => {
          if (live) fail(e.message);
        });
    return () => {
      live = false;
    };
  }, [shipping, coupon, bag]);
  if (!bag.cart.length) return <Empty title="Your bag is empty" />;
  return (
    <section className="wrap section">
      <h1 className="heading">Checkout</h1>
      <form
        className="split"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!cost || busy) return;
          const address = Object.fromEntries(new FormData(e.currentTarget));
          fail("");
          lock(true);
          try {
            if (save) await api("address", address);
            if (!attempt.current) attempt.current = crypto.randomUUID();
            const result = await api("checkout", {
              shipping,
              coupon,
              attempt: attempt.current,
              outcome,
              address,
              quote: cost.quote,
            });
            if (result.state === "declined") {
              attempt.current = "";
              throw Error(
                "Payment declined in the simulator. Your bag is saved. Choose success to retry.",
              );
            }
            location.assign("/order/" + result.id + "?confirmed=1");
          } catch (e: any) {
            fail(e.message);
            lock(false);
          }
        }}
      >
        <div className="stack">
          <h2>Delivery details</h2>
          <p>{user?.email} · India only. Use a fictional address.</p>
          {!!addresses?.length && (
            <label>
              Saved address
              <select value={chosen} onChange={(e) => choose(e.target.value)}>
                <option value="">Enter new address</option>
                {addresses.map((a: any) => (
                  <option value={a.id} key={a.id}>
                    {addressText(a)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <AddressFields
            key={chosen}
            a={addresses?.find((a: any) => a.id === chosen)}
          />
          <label className="row">
            <input
              type="checkbox"
              checked={save}
              onChange={(e) => remember(e.target.checked)}
            />
            Save to my address book
          </label>
          <label>
            Delivery
            <select value={shipping} onChange={(e) => ship(e.target.value)}>
              <option value="standard">Standard · 4–6 days</option>
              <option value="express">Express · 1–2 days · ₹249</option>
            </select>
          </label>
          <label>
            Payment simulator
            <select
              value={outcome}
              onChange={(e) => {
                simulate(e.target.value);
                fail("");
              }}
            >
              <option value="paid">Successful payment</option>
              <option value="declined">Declined payment</option>
            </select>
          </label>
          <p>No money is collected. No goods are shipped.</p>
        </div>
        <aside className="paper stack">
          <h2>Order summary</h2>
          <Lines />
          <div className="inlineForm">
            <input
              placeholder="Coupon code"
              aria-label="Coupon"
              value={draft}
              onChange={(e) => edit(e.target.value)}
              maxLength={16}
            />
            <Button
              type="button"
              onClick={() => apply(draft.trim().toUpperCase())}
            >
              Apply
            </Button>
          </div>
          {coupon && (
            <button
              className="textlink"
              type="button"
              onClick={() => {
                apply("");
                edit("");
              }}
            >
              Remove {coupon}
            </button>
          )}
          {cost && <Costs value={cost} />}
          {error && (
            <p role="alert" className="err">
              {error}
            </p>
          )}
          <Button disabled={busy || !cost}>
            {busy ? "Processing…" : "Place demo order"}
          </Button>
          <a className="textlink" href="/bag">
            Edit bag
          </a>
        </aside>
      </form>
    </section>
  );
}
export function Account() {
  const { user, notice } = useShop();
  const { data, reload, pending } = useData("addresses");
  return (
    <section className="wrap section">
      <h1 className="heading">My account</h1>
      <div className="split">
        <div className="stack">
          <p>{user!.email}</p>
          {user!.role !== "customer" ? (
            <Button asChild>
              <a href="/admin">
                Staff dashboard <ArrowRight />
              </a>
            </Button>
          ) : (
            <>
              <div className="row">
                <a href="/orders" className="textlink">
                  Order history
                </a>
                <a className="textlink" href="/wishlist">
                  Wishlist
                </a>
              </div>
              <Form
                action={async (d) => {
                  await api("profile", d);
                  notice("Profile updated");
                }}
              >
                <Field
                  label="Name"
                  name="name"
                  defaultValue={user!.name}
                  minLength={2}
                />
                <Button>Save changes</Button>
              </Form>
            </>
          )}
          <Form
            action={async () => {
              await api("auth/sign-out", {});
              location.assign("/");
            }}
          >
            <Button tone="outline">Sign out</Button>
          </Form>
        </div>
        {user!.role === "customer" && (
          <div className="paper stack">
            <h2>Address book</h2>
            {data
              ? data.map((a: any) => (
                  <div className="between" key={a.id}>
                    <p>{addressText(a)}</p>
                    <button
                      className="icon"
                      aria-label="Remove address"
                      onClick={async () => {
                        try {
                          await api("remove-address", { id: a.id });
                          reload();
                        } catch (e: any) {
                          notice(e.message);
                        }
                      }}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))
              : pending}
            <Form
              key={data?.length}
              action={async (d) => {
                await api("address", d);
                notice("Address saved");
                reload();
              }}
            >
              <AddressFields />
              <Button>Save address</Button>
            </Form>
          </div>
        )}
      </div>
    </section>
  );
}
export function Orders({ id }: { id: string }) {
  const { data, reload, pending } = useData("orders");
  const { search } = useShop();
  if (!data) return <div className="wrap section">{pending}</div>;
  const o = data.find((r: any) => r.id === id);
  if (!id)
    return (
      <section className="wrap section stack">
        <h1>Your orders</h1>
        {!data.length && <Empty title="No orders yet" />}
        {data.map((r: any) => (
          <a key={r.id} className="paper between" href={"/order/" + r.id}>
            <div>
              <b>#{r.id.slice(0, 8)}</b>
              <p>
                {day(r.created)} · {r.status}
              </p>
            </div>
            <b>{money(r.total)}</b>
            <ArrowRight />
          </a>
        ))}
      </section>
    );
  if (!o) return <Empty title="Order unavailable" />;
  const canRequest =
    ["packed", "confirmed", "delivered"].includes(o.status) &&
    (!o.kind ||
      (o.kind === "cancel" &&
        o.decision === "declined" &&
        o.status === "delivered"));
  return (
    <section className="wrap section stack">
      <a className="textlink" href="/orders">
        All orders
      </a>
      {search.confirmed && (
        <div className="row">
          <CheckCircle2 /> Simulated payment successful
        </div>
      )}
      <h1>
        {search.confirmed ? "Order confirmed" : "Order #" + id.slice(0, 8)}
      </h1>
      <div className="split">
        <div className="stack">
          <h3>
            #{id.slice(0, 8)} · {o.status}
          </h3>
          <p>
            {addressText(o.address)} · {o.shipping}
          </p>
          {o.items.map((l: any, i: number) => (
            <a key={i} href={"/product/" + l.product} className="between">
              <span>
                {l.title} × {l.qty}
              </span>
              <b>{money(l.qty * l.price)}</b>
            </a>
          ))}
          <h3>Tracking</h3>
          {o.events.map((v: any, i: number) => (
            <div className="row capitalize" key={i}>
              <CheckCircle2 size={18} />
              {v.name} · {day(v.time)}
            </div>
          ))}
          {canRequest && (
            <Form
              action={async (d) => {
                await api("request", { ...d, id });
                reload();
              }}
            >
              <Field name="reason" label="Reason for request" minLength={5} />
              <Button tone="outline">
                Request {o.status === "delivered" ? "return" : "cancellation"}
              </Button>
            </Form>
          )}
        </div>
        <div className="paper stack">
          <h2>Payment · {o.state}</h2>
          <Costs value={o} />
          <Button asChild>
            <a href={"/api/invoice?id=" + o.id}>
              <Download size={18} /> Demo invoice
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
const info: Record<string, string[][]> = {
  faq: [
    [
      "Can I buy real gear?",
      "This is a portfolio store. Every payment, parcel and customer review in the sample dataset is fictional.",
    ],
    [
      "What does delivery cost?",
      "Standard shipping is ₹99, waived at ₹2,999 before discounts. Express shipping is ₹249. An illustrative 5% tax applies after discounts.",
    ],
    [
      "How do I test a decline?",
      "At checkout, select Declined payment. Choose Successful payment to try again.",
    ],
    [
      "Can I recover a password?",
      "No email delivery service is connected. Use a unique test password.",
    ],
  ],
  returns: [
    [
      "Before dispatch",
      "Open your order to request cancellation while it is confirmed or packed. An operator reviews the request.",
    ],
    [
      "After delivery",
      "Use Request return on a delivered order. Approved returns restore stock and mark the simulated payment refunded. No physical shipment is necessary.",
    ],
  ],
  privacy: [
    [
      "Use fictional data",
      "Ridgefolk stores your demo profile, saved addresses, bag, wishlist, requests and orders in PostgreSQL. Public reviews display a first name. Guest selections stay in this browser.",
    ],
    [
      "Access and retention",
      "Sign-in uses a session cookie. Operators can see order and support details. Records remain until the demonstration database is retired. Contact the operator for removal. Do not submit real addresses or payment data.",
    ],
  ],
};
export function Information({ page }: { page: string }) {
  const { user } = useShop();
  const [done, set] = useState(false);
  return (
    <section className="wrap section narrow stack">
      <h1 className="capitalize">{page === "faq" ? "FAQ" : page}</h1>
      {page === "contact" ? (
        <>
          <p>
            Send a message to the demo store operator. Only use fictional
            details.
          </p>
          {done ? (
            <p>Message saved in the operator inbox.</p>
          ) : user ? (
            <Form
              action={async (d) => {
                await api("contact", d);
                set(true);
              }}
            >
              <label>
                Message
                <textarea
                  required
                  name="message"
                  minLength={5}
                  maxLength={500}
                />
              </label>
              <Button>Send message</Button>
            </Form>
          ) : (
            <a className="textlink" href="/signin?next=contact">
              Sign in to send a message
            </a>
          )}
        </>
      ) : (
        info[page].map(([q, a]) => (
          <div key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </div>
        ))
      )}
    </section>
  );
}
