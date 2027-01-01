import { beforeAll, afterAll, test, expect } from "vitest";
import { auth } from "../lib/auth";
import { sql, rows, pool } from "../lib/db";
import { purchase, simulatedWebhook } from "../lib/checkout";
import { write } from "../lib/write";
import { basket, products, orderList } from "../lib/read";
import { report, csv } from "../lib/report";
import { calculate } from "../lib/pricing";
import type { Actor } from "../lib/guard";
const addr = {
  recipient: "Test Walker",
  street: "Sample Street",
  city: "Panaji",
  state: "Goa",
  pin: "403001",
};
const choice = { shipping: "standard", coupon: "TRAIL10" };
let a: Actor, b: Actor, admin: Actor, viewer: Actor;
async function signup(role: Actor["role"]): Promise<Actor> {
  const { user } = await auth().api.signUpEmail({
    body: {
      email: crypto.randomUUID() + "@example.com",
      password: crypto.randomUUID(),
      name: "Demo Walker",
    },
  });
  if (role !== "customer")
    await rows(sql`insert into staff values(${user.id},${role})`);
  return { ...user, role };
}
beforeAll(async () => {
  if (
    process.env.RIDGE_TEST !== "1" ||
    !process.env.DATABASE_URL?.includes("@127.0.0.1:54492/")
  )
    throw Error("Use npm run local -- --test");
  a = await signup("customer");
  b = await signup("customer");
  admin = await signup("admin");
  viewer = await signup("recruiter");
});
afterAll(() => pool.end());
test("integer pricing, discount rounding, shipping threshold", () => {
  expect(calculate(299900, 10, "standard")).toEqual({
    subtotal: 299900,
    discount: 29990,
    freight: 0,
    tax: 13496,
    total: 283406,
  });
  expect(calculate(100, 0, "express").freight).toBe(24900);
});
test("fixture, persisted wish and cart", async () => {
  expect((await products()).length).toBe(50);
  await write(a, "merge", { cart: [{ id: 1, qty: 1 }], wish: [2] });
  expect(await basket(a.id)).toEqual({ cart: [{ id: 1, qty: 1 }], wish: [2] });
  await write(a, "wish", { id: 2, saved: false });
  expect((await basket(a.id)).wish).toEqual([]);
});
test("denies role escalation, forged events, invalid coupons, client prices and negative quantities", async () => {
  for (const actor of [a, viewer])
    await expect(write(actor, "admin-group", {})).rejects.toMatchObject({
      status: 403,
    });
  expect(() =>
    simulatedWebhook({ amount: 1, state: "paid", attempt: "test" }, "invalid"),
  ).toThrow();
  await expect(
    purchase(a.id, { ...choice, coupon: "WINTER20" }, true),
  ).rejects.toThrow();
  await expect(write(a, "cart", { id: 1, qty: 1, price: 0 })).rejects.toThrow();
  await expect(write(a, "cart", { id: 1, qty: -1 })).rejects.toThrow();
  await expect(
    write(a, "review", { id: 1, rating: 5, body: "Great pack!" }),
  ).rejects.toMatchObject({ status: 403 });
});
const order = async (actor: Actor) => ({
  address: addr,
  ...choice,
  outcome: "paid",
  attempt: crypto.randomUUID(),
  quote: (await purchase(actor.id, choice, true)).quote,
});
test("decline preserves basket and competing retries settle once", async () => {
  const req = await order(a);
  const stock = async () =>
    Number((await rows(sql`select stock from variants where id=1`))[0].stock);
  const initial = await stock();
  expect((await purchase(a.id, { ...req, outcome: "declined" })).state).toBe(
    "declined",
  );
  expect((await purchase(a.id, req)).state).toBe("declined");
  expect(await stock()).toBe(initial);
  const paid = await order(a);
  const [x, y] = await Promise.all([
    purchase(a.id, paid),
    purchase(a.id, paid),
  ]);
  expect(x.id).toBe(y.id);
  expect(await stock()).toBe(initial - 1);
  expect((await basket(a.id)).cart).toEqual([]);
  expect(await orderList(b.id, x.id)).toEqual([]);
  await expect(
    write(b, "request", { id: x.id, reason: "Changed my mind" }),
  ).rejects.toMatchObject({ status: 404 });
  await write(a, "request", { id: x.id, reason: "Changed my mind" });
  await write(admin, "admin-order", { id: x.id, action: "approved" });
  expect(await stock()).toBe(initial);
  expect((await orderList(a.id, x.id))[0].state).toBe("refunded");
  await expect(
    write(admin, "admin-order", { id: x.id, action: "approved" }),
  ).rejects.toThrow();
});
test("last available unit, competing customers, stale edits, return and review moderation", async () => {
  const spec = {
    name: "Test pack " + crypto.randomUUID(),
    description: "Demo gear",
    category_id: 1,
    brand_id: 1,
    images: [1],
    archived: false,
    featured: false,
    variants: [{ active: true, price: 120000, stock: 1, label: "Regular" }],
  };
  const result = await write(admin, "admin-product", spec);
  const key = Number(result.target);
  const [v] = await rows(sql`select * from variants where product_id=${key}`);
  await Promise.all(
    [a, b].map((actor) => write(actor, "cart", { id: v.id, qty: 1 })),
  );
  const intents = await Promise.all([order(a), order(b)]);
  const res = await Promise.allSettled(
    [a, b].map((actor, i) => purchase(actor.id, intents[i])),
  );
  expect(res.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  const idx = res.findIndex((x) => x.status === "fulfilled");
  const buyer = [a, b][idx];
  const id = (res[idx] as PromiseFulfilledResult<any>).value.id;
  expect(
    (await rows(sql`select stock from variants where id=${v.id}`))[0].stock,
  ).toBe(0);
  await expect(
    write(admin, "admin-product", {
      ...spec,
      id: key,
      variants: [{ ...spec.variants[0], id: v.id, previous: 1 }],
    }),
  ).rejects.toMatchObject({ status: 409 });
  for (const action of ["packed", "shipped", "delivered"])
    await write(admin, "admin-order", { id, action });
  await write(buyer, "review", { id: key, rating: 4, body: "Worth it." });
  const [review] = await rows(
    sql`select id,visible from reviews where product_id=${key}`,
  );
  expect(review.visible).toBe(false);
  await write(admin, "admin-review", { id: review.id, visible: true });
  await write(buyer, "request", { id, reason: "Wrong size" });
  await write(admin, "admin-order", { id, action: "approved" });
  expect((await orderList(buyer.id, id))[0].status).toBe("returned");
  await write(admin, "admin-product", {
    ...spec,
    id: key,
    archived: true,
    variants: [{ ...spec.variants[0], id: v.id, previous: 1 }],
  });
  expect((await products()).some((p) => p.id === key)).toBe(false);
});
test("revenue and inventory agree with independent ledgers, period and CSV", async () => {
  const data = await report(new URLSearchParams());
  const [ledger] = await rows(
    sql`select sum(amount) as revenue,count(*) n from payments where state='paid'`,
  );
  expect(data.kpi.revenue).toBe(+ledger.revenue);
  expect(data.kpi.paid).toBe(+ledger.n);
  expect(data.monthly.reduce((t, r) => t + r.value, 0)).toBe(+ledger.revenue);
  expect(
    await rows(
      sql`select v.id from variants v left join stock_events e on e.variant_id=v.id group by v.id having v.stock<>coalesce(sum(delta),0)`,
    ),
  ).toEqual([]);
  expect((await report(new URLSearchParams("end=2001-01-01"))).kpi.orders).toBe(
    0,
  );
  expect(csv(data)).toContain('"revenue"');
});

test("address ownership, saved profile and support inbox", async () => {
  await write(b, "profile", { name: "Second Walker" });
  await write(b, "address", addr);
  const [saved] = await rows(
    sql`select id from addresses where user_id=${b.id}`,
  );
  await write(a, "remove-address", { id: saved.id });
  expect(
    await rows(sql`select id from addresses where id=${saved.id}`),
  ).toHaveLength(1);
  await write(b, "remove-address", { id: saved.id });
  expect(
    await rows(sql`select id from addresses where id=${saved.id}`),
  ).toHaveLength(0);
  await write(b, "contact", { message: "Demo order status question" });
  const [entry] = await rows(
    sql`select name,message from support join "user" on "user".id=sender where sender=${b.id}`,
  );
  expect(entry).toMatchObject({
    name: "Second Walker",
    message: "Demo order status question",
  });
});
test("operator manages groups and coupons, signed quote invalidates on change", async () => {
  const sample = await signup("customer");
  for (const type of ["categories", "brands"]) {
    await write(admin, "admin-group", { type, name: "Demonstration" });
    const [group] = await rows(
      sql`select id from ${sql.identifier(type)} where name='Demonstration'`,
    );
    await write(admin, "admin-group", {
      type,
      id: group.id,
      name: "Demonstration revised",
    });
    expect(
      await rows(
        sql`select id from ${sql.identifier(type)} where name='Demonstration revised'`,
      ),
    ).toHaveLength(1);
  }
  await write(sample, "cart", { id: 1, qty: 1 });
  const spec = { code: "TEST9", percent: 9, minimum: 100, active: true };
  await write(admin, "admin-coupon", spec);
  const options = { ...choice, coupon: spec.code };
  const quoted = await purchase(sample.id, options, true);
  expect(quoted.discount).toBe(Math.round(quoted.subtotal * 0.09));
  await write(admin, "admin-coupon", { ...spec, percent: 12 });
  await expect(
    purchase(sample.id, {
      ...options,
      address: addr,
      outcome: "paid",
      quote: quoted.quote,
      attempt: crypto.randomUUID(),
    }),
  ).rejects.toMatchObject({ status: 409 });
  await write(admin, "admin-coupon", { ...spec, active: false });
  await expect(purchase(sample.id, options, true)).rejects.toThrow();
  await write(sample, "cart", { id: 1, qty: 0 });
  expect((await basket(sample.id)).cart).toHaveLength(0);
  const log = await rows(
    sql`select id from audit where actor=${admin.id} and action='admin-coupon'`,
  );
  expect(log).toHaveLength(3);
});
test("preview origin uses platform domain and operator access fails closed", async () => {
  const { origin } = await import("../lib/origin");
  const { operator } = await import("../lib/guard");
  const { vi } = await import("vitest");
  try {
    vi.stubEnv("ALLOW_ADMIN", undefined);
    expect(() => operator(admin)).toThrow();
    vi.stubEnv("BETTER_AUTH_URL", undefined);
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("VERCEL_URL", "ridgefolk-example.vercel.app");
    expect(origin()).toBe("https://ridgefolk-example.vercel.app");
    vi.stubEnv("VERCEL_URL", "untrusted.example");
    expect(origin()).toBeUndefined();
  } finally {
    vi.unstubAllEnvs();
  }
});
