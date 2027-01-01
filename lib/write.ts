import { z } from "zod";
import { db, rows, sql, ensure, query, Fault } from "./db";
import { address, purchase } from "./checkout";
import { basket } from "./read";
import { operator, type Actor } from "./guard";
const id = z.int().positive().max(2147483647);
const short = z.string().trim().min(2).max(80);
const message = z.string().trim().min(5).max(500);
const item = z.strictObject({ id, qty: z.int().min(0).max(10) });
const sku = z.strictObject({
  id: id.optional(),
  price: z.int().min(100).max(10000000),
  stock: z.int().min(0).max(1000000),
  previous: z.int().nonnegative().optional(),
  label: z.string().trim().min(1).max(50),
  active: z.boolean(),
});
const product = z.strictObject({
  id: id.optional(),
  name: short,
  description: message,
  category_id: id,
  brand_id: id,
  featured: z.boolean(),
  archived: z.boolean(),
  images: z.array(z.int().min(1).max(48)).min(1).max(4),
  variants: z.array(sku).min(1).max(32),
});
export async function write(actor: Actor, cmd: string, input: unknown) {
  const user = actor.id;
  if (cmd.startsWith("admin-")) {
    operator(actor);
    return manage(user, cmd, input);
  }
  ensure(
    actor.role === "customer",
    "Shopping requires a customer account.",
    403,
  );
  switch (cmd) {
    case "quote":
    case "checkout":
      return purchase(user, input, cmd === "quote");
    case "profile": {
      const { name } = z.strictObject({ name: short }).parse(input);
      await rows(
        sql`update "user" set name=${name},"updatedAt"=now() where id=${user}`,
      );
      break;
    }
    case "address": {
      const a = address.parse(input);
      await rows(
        sql`insert into addresses(user_id,recipient,street,city,state,pin) values (${user},${a.recipient},${a.street},${a.city},${a.state},${a.pin}) on conflict do nothing`,
      );
      break;
    }
    case "remove-address": {
      const a = z.strictObject({ id: z.uuid() }).parse(input);
      await rows(
        sql`delete from addresses where id=${a.id} and user_id=${user}`,
      );
      break;
    }
    case "cart":
    case "wish":
    case "merge": {
      const body =
        cmd === "merge"
          ? z
              .strictObject({
                cart: z.array(item).max(100),
                wish: z.array(id).max(100),
              })
              .parse(input)
          : {
              cart: cmd === "cart" ? [item.parse(input)] : [],
              wish: cmd === "wish" ? [z.object({ id }).parse(input).id] : [],
            };
      await db.transaction(async (t) => {
        const q = query(t);
        await q(sql`select id from "user" where id=${user} for update`);
        for (const i of body.cart) {
          if (!i.qty) {
            await q(
              sql`delete from cart where user_id=${user} and variant_id=${i.id}`,
            );
            continue;
          }
          const [v] = await q(
            sql`select stock from variants v join products p on p.id=v.product_id where v.id=${i.id} and v.active and not p.archived`,
          );
          if (cmd === "merge" && !v?.stock) continue;
          ensure(
            v && (cmd === "merge" || v.stock >= i.qty),
            "Insufficient stock",
            409,
          );
          await q(
            sql`insert into cart values (${user},${i.id},${Math.min(v.stock, i.qty)}) on conflict(user_id,variant_id) do update set qty=${cmd === "merge" ? sql`least(10,${v.stock}::int,cart.qty+excluded.qty)` : sql`excluded.qty`}`,
          );
        }
        for (const key of body.wish) {
          if (
            cmd === "wish" &&
            !z.strictObject({ id, saved: z.boolean() }).parse(input).saved
          )
            await q(
              sql`delete from wishlist where user_id=${user} and product_id=${key}`,
            );
          else
            await q(
              sql`insert into wishlist select ${user},id from products where id=${key} and not archived on conflict do nothing`,
            );
        }
      });
      return basket(user);
    }
    case "review": {
      const a = z
        .strictObject({ id, rating: z.int().min(1).max(5), body: message })
        .parse(input);
      const [r] = await rows(
        sql`insert into reviews(product_id,user_id,rating,body) select ${a.id},${user},${a.rating},${a.body} where exists(select 1 from orders o join lines l on o.id=l.order_id join variants v on v.id=l.variant_id where o.user_id=${user} and v.product_id=${a.id} and o.status='delivered') on conflict(product_id,user_id) do update set rating=excluded.rating,body=excluded.body,visible=false,created=now() returning id`,
      );
      ensure(
        r,
        "Only customers with a delivered order can review this item.",
        403,
      );
      break;
    }
    case "contact": {
      const data = z.strictObject({ message }).parse(input);
      await rows(
        sql`insert into support(sender,message) values(${user},${data.message})`,
      );
      break;
    }
    case "request": {
      const a = z.strictObject({ id: z.uuid(), reason: message }).parse(input);
      await db.transaction(async (t) => {
        const q = query(t);
        const [o] = await q(
          sql`select status from orders where id=${a.id} and user_id=${user} for update`,
        );
        ensure(o, "Order not found", 404);
        ensure(
          ["confirmed", "packed", "delivered"].includes(o.status),
          "This order is not eligible",
          409,
        );
        const kind = o.status === "delivered" ? "return" : "cancel";
        const [result] = await q(
          sql`insert into requests(order_id,kind,reason) values(${a.id},${kind},${a.reason}) on conflict(order_id) do update set kind=excluded.kind,reason=excluded.reason,decision='pending',created=now() where requests.kind='cancel' and requests.decision='declined' and excluded.kind='return' returning order_id`,
        );
        ensure(result, "Request already filed", 409);
        await q(
          sql`insert into events(order_id,description) values (${a.id},${kind + " requested"})`,
        );
      });
      break;
    }
    default:
      throw new Fault("Unknown operation", 404);
  }
  return { ok: true };
}
async function manage(user: string, cmd: string, input: unknown) {
  return db.transaction(async (t) => {
    const q = query(t);
    let target = "";
    switch (cmd) {
      case "admin-product": {
        const a = product.parse(input);
        ensure(
          a.archived || a.variants.some((v) => v.active),
          "Keep at least one variant active",
        );
        const [p] = a.id
          ? await q(
              sql`update products set name=${a.name},description=${a.description},category_id=${a.category_id},brand_id=${a.brand_id},archived=${a.archived},featured=${a.featured} where id=${a.id} returning id`,
            )
          : await q(
              sql`insert into products(name,description,category_id,brand_id,archived,featured) values (${a.name},${a.description},${a.category_id},${a.brand_id},${a.archived},${a.featured}) returning id`,
            );
        ensure(p, "Unknown product", 404);
        target = String(p.id);
        const old = await q(
          sql`select id,stock from variants where product_id=${p.id} order by id for update`,
        );
        ensure(
          old.every(
            (v) => a.variants.filter((i) => i.id === v.id).length === 1,
          ),
          "Refresh variants before editing.",
          409,
        );
        for (const v of a.variants) {
          const existing = old.find((i) => i.id === v.id);
          ensure(
            !v.id || (existing && existing.stock === v.previous),
            "Stock changed. Reload before saving.",
            409,
          );
          const [saved] = existing
            ? await q(
                sql`update variants set price=${v.price},stock=${v.stock},label=${v.label},active=${v.active} where id=${v.id} and product_id=${p.id} returning id`,
              )
            : await q(
                sql`insert into variants(product_id,price,stock,label,active) values(${p.id},${v.price},${v.stock},${v.label},${v.active}) returning id`,
              );
          const delta = v.stock - (existing?.stock ?? 0);
          if (delta)
            await q(
              sql`insert into stock_events(variant_id,delta,reason) values(${saved.id},${delta},'Operator count')`,
            );
        }
        await q(sql`delete from photos where product_id=${p.id}`);
        for (const [idx, asset] of a.images.entries())
          await q(sql`insert into photos values(${p.id},${idx + 1},${asset})`);
        break;
      }
      case "admin-group": {
        const a = z
          .strictObject({
            id: id.optional(),
            type: z.enum(["brands", "categories"]),
            name: short,
          })
          .parse(input);
        const table = sql.identifier(a.type);
        const [result] = a.id
          ? await q(
              sql`update ${table} set name=${a.name} where id=${a.id} returning id`,
            )
          : await q(
              sql`insert into ${table}(name) values(${a.name}) returning id`,
            );
        ensure(result, "Unknown group", 404);
        target = a.type + result.id;
        break;
      }
      case "admin-coupon": {
        const a = z
          .strictObject({
            code: z
              .string()
              .trim()
              .toUpperCase()
              .regex(/^[A-Z0-9]{3,16}$/),
            percent: z.int().min(1).max(75),
            minimum: z.int().min(0).max(100000000),
            active: z.boolean(),
          })
          .parse(input);
        await q(
          sql`insert into coupons values(${a.code},${a.percent},${a.minimum},${a.active}) on conflict(code) do update set percent=excluded.percent,minimum=excluded.minimum,active=excluded.active`,
        );
        target = a.code;
        break;
      }
      case "admin-review": {
        const a = z.strictObject({ id, visible: z.boolean() }).parse(input);
        const [r] = await q(
          sql`update reviews set visible=${a.visible} where id=${a.id} returning id`,
        );
        ensure(r, "Unknown review", 404);
        target = a.id + " " + a.visible;
        break;
      }
      case "admin-order": {
        const a = z
          .strictObject({
            id: z.uuid(),
            action: z.enum([
              "packed",
              "shipped",
              "delivered",
              "approved",
              "declined",
            ]),
          })
          .parse(input);
        const [o] = await q(
          sql`select * from orders where id=${a.id} for update`,
        );
        ensure(o, "Unknown order", 404);
        const [req] = await q(
          sql`select * from requests where order_id=${a.id} and decision='pending' for update`,
        );
        let status = o.status;
        if (req) {
          ensure(
            ["approved", "declined"].includes(a.action),
            "Resolve the open request first",
            409,
          );
          await q(
            sql`update requests set decision=${a.action} where order_id=${a.id}`,
          );
          if (a.action === "approved") {
            status = req.kind === "return" ? "returned" : "cancelled";
            await q(
              sql`update payments set state='refunded' where id=${o.payment_id}`,
            );
            const lines = await q(
              sql`select * from lines where order_id=${a.id} order by variant_id`,
            );
            for (const l of lines) {
              await q(
                sql`update variants set stock=stock+${l.qty} where id=${l.variant_id}`,
              );
              await q(
                sql`insert into stock_events(variant_id,delta,reason,order_id) values(${l.variant_id},${l.qty},'Restock',${a.id})`,
              );
            }
          }
        } else {
          ensure(
            (
              {
                confirmed: "packed",
                packed: "shipped",
                shipped: "delivered",
              } as Record<string, string>
            )[o.status] === a.action,
            "Invalid order transition",
            409,
          );
          status = a.action;
        }
        await q(sql`update orders set status=${status} where id=${a.id}`);
        await q(
          sql`insert into events(order_id,description) values(${a.id},${req ? req.kind + " " + a.action + " · " + status : status})`,
        );
        target = a.id + " " + a.action;
        break;
      }
      default:
        throw new Fault("Unknown operation", 404);
    }
    await q(
      sql`insert into audit(actor,action,target) values(${user},${cmd},${target})`,
    );
    return { ok: true, target };
  });
}
