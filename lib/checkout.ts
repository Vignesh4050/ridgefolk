import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { db, query, sql, ensure } from "./db";
import { calculate } from "./pricing";
const text = z.string().trim().min(2).max(100);
export const address = z.strictObject({
  recipient: text,
  street: text,
  city: text,
  state: text,
  pin: z.string().regex(/^[1-9][0-9]{5}$/),
});
const choices = z.strictObject({
  shipping: z.enum(["standard", "express"]),
  coupon: z.string().trim().max(16).toUpperCase(),
});
const submission = choices.extend({
  attempt: z.uuid(),
  outcome: z.enum(["paid", "declined"]),
  address,
  quote: z.string().length(64),
});
const sign = (label: string, data: unknown) =>
  createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update(label + JSON.stringify(data))
    .digest("hex");
export function simulatedWebhook(
  event: { attempt: string; amount: number; state: string },
  signature: string,
) {
  const expected = Buffer.from(sign("simulator", event));
  const supplied = Buffer.from(signature);
  ensure(
    expected.length === supplied.length && timingSafeEqual(supplied, expected),
    "Invalid simulator signature",
    403,
  );
  return event.state;
}
export async function purchase(
  user: string,
  input: unknown,
  quoteOnly = false,
) {
  const request = quoteOnly ? null : submission.parse(input);
  const { shipping, coupon } = request ?? choices.parse(input);
  return db.transaction(async (tx) => {
    const q = query(tx);
    await q(sql`select id from "user" where id=${user} for update`);
    if (request) {
      const [seen] = await q(
        sql`select p.state,o.id from payments p left join orders o on o.payment_id=p.id where p.user_id=${user} and p.attempt=${request.attempt}`,
      );
      if (seen) return seen;
    }
    const items = await q(
      sql`select v.id,v.price,v.label,v.stock,v.active,c.qty,p.name,p.archived,k.name category from cart c join variants v on c.variant_id=v.id join products p on v.product_id=p.id join categories k on k.id=p.category_id where c.user_id=${user} order by v.id for update of v,c`,
    );
    ensure(items.length, "Your bag is empty");
    ensure(
      items.every((i) => !i.archived && i.active && i.qty <= i.stock),
      "An item is unavailable. Please check your bag.",
      409,
    );
    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    let percent = 0;
    if (coupon) {
      const [deal] = await q(
        sql`select * from coupons where code=${coupon} and active for share`,
      );
      ensure(
        deal && subtotal >= deal.minimum,
        "Coupon is invalid or the minimum spend has not been reached.",
      );
      percent = deal.percent;
    }
    const cost = calculate(subtotal, percent, shipping);
    const quote = sign("quote", [
      user,
      items.map((i) => [i.id, i.price, i.qty]),
      cost,
      coupon,
      shipping,
    ]);
    if (!request) return { ...cost, quote };
    ensure(
      request.quote === quote,
      "Bag or price changed. Refresh your order summary.",
      409,
    );
    const event = {
      amount: cost.total,
      state: request.outcome,
      attempt: request.attempt,
    };
    const state = simulatedWebhook(event, sign("simulator", event));
    const [p] = await q(
      sql`insert into payments(user_id,attempt,amount,state) values (${user},${request.attempt},${cost.total},${state}) returning id`,
    );
    if (state === "declined") return { state };
    const [order] = await q(
      sql`insert into orders(user_id,payment_id,address,shipping,status,subtotal,discount,freight,tax,coupon) values (${user},${p.id},${JSON.stringify(request.address)}::jsonb,${shipping},'confirmed',${subtotal},${cost.discount},${cost.freight},${cost.tax},${coupon || null}) returning id`,
    );
    for (const i of items) {
      const [changed] = await q(
        sql`update variants set stock=stock-${i.qty} where id=${i.id} and stock>=${i.qty} returning id`,
      );
      ensure(changed, "Out of stock", 409);
      await q(
        sql`insert into lines values (${order.id},${i.id},${i.name + " · " + i.label},${i.category},${i.qty},${i.price})`,
      );
      await q(
        sql`insert into stock_events(variant_id,delta,reason,order_id) values(${i.id},${-i.qty},'Sale',${order.id})`,
      );
    }
    await q(
      sql`insert into events(order_id,description) values(${order.id},'confirmed')`,
    );
    await q(sql`delete from cart where user_id=${user}`);
    return { state, id: order.id };
  });
}
