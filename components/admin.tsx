"use client";
import { useState } from "react";
import { Download, Plus } from "lucide-react";
import { api, Button, Field, Form, Modal, useData, useShop, src } from "./ui";
import { addressText } from "./customer";
import { day, money } from "@/lib/pricing";
type Submit = (cmd: string, d: any) => Promise<void>;
const pct = (x: number, y: number) =>
  y ? ((x * 100) / y).toFixed(1) + "%" : "—";
function Bars({
  title,
  points,
  currency = false,
}: {
  title: string;
  points: any[];
  currency?: boolean;
}) {
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <div className="paper stack">
      <h3>{title}</h3>
      {points.length === 0 && <p>No matching records.</p>}
      {points.map((p) => (
        <div key={p.label}>
          <div className="between">
            <span>{p.label}</span>
            <b>{currency ? money(p.value) : p.value}</b>
          </div>
          <div className="bar">
            <div style={{ width: (p.value / max) * 100 + "%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
function Reports() {
  const [range, set] = useState("");
  const { data: d, pending } = useData("analytics?" + range);
  const k = d?.kpi;
  const low = d?.inventory.filter((x: any) => x.value <= 5);
  const repeat = k
    ? k.buyers -
      (d.segments.find((x: any) => x.label === "One order")?.value ?? 0)
    : 0;
  return (
    <div className="stack">
      <form
        className="row flex-wrap"
        onSubmit={(e) => {
          e.preventDefault();
          set(
            new URLSearchParams(
              new FormData(e.currentTarget) as any,
            ).toString(),
          );
        }}
      >
        <Field type="date" label="From" name="start" required={false} />
        <Field type="date" label="To" name="end" required={false} />
        <Button>Apply dates</Button>
        {d && (
          <Button tone="outline" asChild>
            <a href={"/api/export?" + range}>
              <Download size={16} /> Export CSV
            </a>
          </Button>
        )}
      </form>
      {!d ? (
        pending
      ) : (
        <>
          <p>
            Order dates in India. Paid revenue includes shipping and
            illustrative tax after discounts. Refunded orders are excluded from
            sales.
          </p>
          <div className="metrics">
            {[
              ["Paid revenue", money(k.revenue)],
              ["Total orders", k.orders],
              ["Paid order average", money(k.average)],
              ["Customers · all time", k.customers],
              ["Repeat buyers", pct(repeat, k.buyers)],
              ["Cancellations", pct(k.cancelled, k.orders)],
              ["Returns", pct(k.returned, k.orders)],
              ["Low stock · now", low.length],
            ].map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <h3>{value}</h3>
              </div>
            ))}
          </div>
          <div className="panels">
            <Bars title="Monthly paid revenue" points={d.monthly} currency />
            <Bars title="Best sellers · units" points={d.best} />
            <Bars
              title="Category sales · before discounts"
              points={d.category}
              currency
            />
            <Bars title="Order status" points={d.status} />
            <Bars title="Customers by paid orders" points={d.segments} />
            <Bars title="Low stock · 5 or fewer left" points={low} />
          </div>
          <details className="paper">
            <summary>Current inventory · {d.inventory.length} variants</summary>
            {d.inventory.map((i: any) => (
              <div className="between listrow" key={i.label}>
                <span>{i.label}</span>
                <b>{i.value}</b>
              </div>
            ))}
          </details>
        </>
      )}
    </div>
  );
}
function EditProduct({
  p,
  data,
  submit,
}: {
  p: any;
  data: any;
  submit: Submit;
}) {
  const [variants, set] = useState<any[]>(p.variants ?? [{ active: true }]),
    [images, pick] = useState<number[]>(p.images ?? []);
  return (
    <Form
      action={async (d) => {
        await submit("product", {
          id: p.id,
          name: d.name,
          description: d.description,
          category_id: +d.category,
          brand_id: +d.brand,
          featured: !!d.featured,
          archived: !!d.archived,
          images,
          variants: variants.map((v, i) => ({
            id: v.id,
            label: d["opt" + i],
            stock: +d["qty" + i],
            previous: v.stock,
            price: Math.round(100 * Number(d["price" + i])),
            active: !!d["active" + i],
          })),
        });
      }}
    >
      <Field label="Product name" name="name" defaultValue={p.name} />
      <label>
        Description
        <textarea name="description" required defaultValue={p.description} />
      </label>
      <div className="fields">
        {["category", "brand"].map((key) => (
          <label key={key} className="capitalize">
            {key}
            <select name={key} defaultValue={p[key + "_id"]}>
              {data[key === "brand" ? "brands" : "categories"].map((x: any) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="row">
        {["featured", "archived"].map((k) => (
          <label className="row capitalize" key={k}>
            <input name={k} type="checkbox" defaultChecked={p[k]} />
            {k}
          </label>
        ))}
      </div>
      <b>Photos · select 1–4 in display order</b>
      <div className="picker">
        {Array.from({ length: 48 }, (_, i) => i + 1).map((id) => (
          <button
            type="button"
            key={id}
            aria-pressed={images.includes(id)}
            onClick={() =>
              pick(
                images.includes(id)
                  ? images.filter((n) => n !== id)
                  : [...images, id].slice(0, 4),
              )
            }
          >
            <img src={src(id)} alt={"Asset " + id} />
            {images.includes(id) && <small>{images.indexOf(id) + 1}</small>}
          </button>
        ))}
      </div>
      {variants.map((v, i) => (
        <div key={i} className="fields paper">
          <Field label="Option" name={"opt" + i} defaultValue={v.label} />
          <Field
            label="Price (₹)"
            type="number"
            min={1}
            step=".01"
            name={"price" + i}
            defaultValue={v.price ? v.price / 100 : ""}
          />
          <Field
            label="Stock"
            type="number"
            min="0"
            name={"qty" + i}
            defaultValue={v.stock}
          />
          <label className="row">
            <input
              type="checkbox"
              name={"active" + i}
              defaultChecked={v.active}
            />
            Active
          </label>
        </div>
      ))}
      <Button
        type="button"
        tone="outline"
        onClick={() => set([...variants, { active: true }])}
      >
        <Plus size={16} /> Add variant
      </Button>
      <Button disabled={!images.length}>Save product</Button>
    </Form>
  );
}
function Management({ tab }: { tab: string }) {
  const { data: d, pending, reload } = useData("manage");
  const { notice } = useShop();
  const [editing, edit] = useState<any>(null),
    [term, set] = useState("");
  const submit: Submit = async (cmd, input) => {
    await api("admin-" + cmd, input);
    edit(null);
    notice("Changes saved");
    reload();
  };
  if (!d) return pending;
  const match = (s: string) => s.toLowerCase().includes(term.toLowerCase());
  const search = (
    <input
      aria-label="Filter records"
      placeholder="Filter records"
      value={term}
      onChange={(e) => set(e.target.value)}
    />
  );
  switch (tab) {
    case "Products":
      return (
        <div className="stack">
          <div className="inlineForm">
            {search}
            <Button onClick={() => edit({})}>New product</Button>
          </div>
          {editing && (
            <Modal
              title={editing.id ? "Edit product" : "New product"}
              close={() => edit(null)}
            >
              <EditProduct p={editing} data={d} submit={submit} />
            </Modal>
          )}
          {d.catalogue
            .filter((p: any) => match(p.name))
            .map((p: any) => (
              <div className="between listrow" key={p.id}>
                <img width="54" src={src(p.images[0])} alt="" />
                <div className="flex-1">
                  <b>{p.name}</b>
                  <p>
                    {p.archived ? "Archived" : p.category} ·{" "}
                    {p.variants.reduce((s: number, v: any) => s + v.stock, 0)}{" "}
                    units
                  </p>
                </div>
                <button className="textlink" onClick={() => edit(p)}>
                  Edit
                </button>
              </div>
            ))}
        </div>
      );
    case "Groups":
      return (
        <div className="panels">
          {["categories", "brands"].map((type) => (
            <div className="paper stack" key={type}>
              <h3 className="capitalize">{type}</h3>
              {[{}, ...d[type]].map((v) => (
                <Form
                  key={v.id ?? 0}
                  action={(a) =>
                    submit("group", { id: v.id, type, name: a.name })
                  }
                >
                  <div className="inlineForm">
                    <input
                      name="name"
                      required
                      aria-label={type + " name"}
                      placeholder="New name"
                      defaultValue={v.name}
                    />
                    <Button>{v.id ? "Rename" : "Add"}</Button>
                  </div>
                </Form>
              ))}
            </div>
          ))}
        </div>
      );
    case "Coupons":
      return (
        <div className="panels">
          {[{}, ...d.coupons].map((c) => (
            <Form
              className="paper"
              key={c.code ?? "new"}
              action={(a) =>
                submit("coupon", {
                  code: a.code,
                  minimum: Math.round(+a.minimum * 100),
                  percent: +a.percent,
                  active: !!a.active,
                })
              }
            >
              <h3>{c.code || "Create offer"}</h3>
              <Field
                label="Code"
                name="code"
                defaultValue={c.code}
                readOnly={!!c.code}
              />
              <div className="fields">
                <Field
                  label="Percent"
                  name="percent"
                  type="number"
                  min={1}
                  max={75}
                  defaultValue={c.percent}
                />
                <Field
                  label="Minimum (₹)"
                  name="minimum"
                  type="number"
                  min={0}
                  step=".01"
                  defaultValue={(c.minimum ?? 0) / 100}
                />
              </div>
              <label className="row">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={c.active ?? true}
                />
                Active
              </label>
              <Button>Save coupon</Button>
            </Form>
          ))}
        </div>
      );
    case "Orders":
      return (
        <div className="stack">
          {search}
          {d.orders
            .filter((o: any) =>
              match(
                o.id +
                  " " +
                  o.status +
                  " " +
                  o.address.recipient +
                  " " +
                  o.decision,
              ),
            )
            .map((o: any) => {
              const next = (
                {
                  confirmed: "packed",
                  packed: "shipped",
                  shipped: "delivered",
                } as Record<string, string>
              )[o.status];
              const actions =
                o.decision === "pending"
                  ? ["approved", "declined"]
                  : next
                    ? [next]
                    : [];
              return (
                <details className="paper" key={o.id}>
                  <summary>
                    #{o.id.slice(0, 8)} · {day(o.created)} · {o.status} ·{" "}
                    {money(o.total)}{" "}
                    {o.kind && " / " + o.kind + " " + o.decision}
                  </summary>
                  <div className="stack mt-4">
                    <p>
                      {addressText(o.address)} · {o.shipping}
                    </p>
                    {o.items.map((l: any) => (
                      <b key={l.title}>
                        {l.title} × {l.qty}
                      </b>
                    ))}
                    {o.reason && <p>{o.reason}</p>}
                    <div className="row flex-wrap">
                      {actions.map((action) => (
                        <Form
                          key={action}
                          action={() => submit("order", { id: o.id, action })}
                        >
                          <Button>
                            {action === "approved"
                              ? "Approve & refund"
                              : action === "declined"
                                ? "Decline"
                                : "Mark " + action}
                          </Button>
                        </Form>
                      ))}
                    </div>
                  </div>
                </details>
              );
            })}
        </div>
      );
    case "Reviews":
      return (
        <div className="stack">
          {search}
          {d.reviews
            .filter((r: any) => match(r.name + " " + r.body))
            .map((r: any) => (
              <div key={r.id} className="between listrow">
                <div>
                  <b>
                    {r.name} · {r.rating}/5
                  </b>
                  <p>{r.body}</p>
                </div>
                <Form
                  action={() =>
                    submit("review", { id: r.id, visible: !r.visible })
                  }
                >
                  <Button tone="outline">
                    {r.visible ? "Hide" : "Publish"}
                  </Button>
                </Form>
              </div>
            ))}
        </div>
      );
    default:
      return (
        <div className="stack">
          <h3>Support inbox</h3>
          {!d.support.length && <p>No messages yet.</p>}
          {d.support.map((s: any, i: number) => (
            <div key={i} className="paper">
              <b>{s.email}</b>
              <p>{s.message}</p>
            </div>
          ))}
          <h3>Customers</h3>
          {search}
          {d.customers
            .filter((c: any) => match(c.email + " " + c.name))
            .map((c: any) => (
              <div className="between listrow" key={c.email}>
                <div>
                  {c.name}
                  <p>{c.email}</p>
                </div>
                <b>{c.orders} orders</b>
              </div>
            ))}
        </div>
      );
  }
}
export default function Admin({ privateMode }: { privateMode: boolean }) {
  const { user } = useShop();
  const [tab, set] = useState("Insights");
  return (
    <section className="wrap section stack">
      <h1>Store overview</h1>
      {user?.role === "admin" && privateMode ? (
        <div className="row flex-wrap">
          {[
            "Insights",
            "Products",
            "Groups",
            "Orders",
            "Coupons",
            "Reviews",
            "Customers",
          ].map((t) => (
            <button
              key={t}
              className="option"
              aria-pressed={tab === t}
              onClick={() => set(t)}
            >
              {t}
            </button>
          ))}
        </div>
      ) : (
        <b>Read-only reporting</b>
      )}
      {tab === "Insights" ? <Reports /> : <Management key={tab} tab={tab} />}
    </section>
  );
}
