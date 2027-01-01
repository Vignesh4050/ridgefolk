import { rows, sql, ensure } from "./db";
import type { Actor } from "./guard";
export const products = (admin = false) =>
  rows(sql`select p.*,b.name brand,c.name category,
coalesce(recent.units,0) trending,
array(select asset from photos where product_id=p.id order by position) images,
(select json_agg(v order by v.price,v.id) from variants v where product_id=p.id and (active or ${admin})) variants,
coalesce((select json_agg(json_build_object('rating',rating,'body',body,'name',split_part(u.name,' ',1)) order by r.created desc)
from reviews r join "user" u on u.id=r.user_id where product_id=p.id and visible),'[]') reviews
from products p join categories c on c.id=p.category_id join brands b on b.id=p.brand_id
left join (select v.product_id,sum(l.qty)::int units from lines l join variants v on v.id=l.variant_id join orders o on o.id=l.order_id join payments m on m.id=o.payment_id where m.state='paid' and o.created>=now()-interval '90 days' group by v.product_id) recent on recent.product_id=p.id
where ${admin} or (not archived and exists(select 1 from variants where product_id=p.id and active)) order by p.id`);
export async function basket(id: string) {
  const [cart, wish] = await Promise.all([
    rows(
      sql`select variant_id id,qty from cart where user_id=${id} order by variant_id`,
    ),
    rows(sql`select product_id from wishlist where user_id=${id}`),
  ]);
  return { cart, wish: wish.map((x) => x.product_id) };
}
export async function orderList(user: string | null, order?: string) {
  return rows(sql`select o.*,o.total::float8 total,o.subtotal::float8 subtotal,o.discount::float8 discount,o.tax::float8 tax,
p.state,r.kind,r.decision,r.reason,
(select json_agg(json_build_object('title',l.title,'price',l.price,'qty',l.qty,'product',v.product_id)) from lines l join variants v on v.id=l.variant_id where order_id=o.id) items,
(select json_agg(json_build_object('name',e.description,'time',e.created) order by e.id) from events e where order_id=o.id) events
from orders o join payments p on o.payment_id=p.id left join requests r on r.order_id=o.id
where true ${user ? sql`and o.user_id=${user}` : sql``} ${order ? sql`and o.id=${order}` : sql``} order by o.created desc`);
}
export const addresses = (id: string) =>
  rows(
    sql`select id,recipient,street,city,state,pin from addresses where user_id=${id}`,
  );
export async function management() {
  const [
    catalogue,
    categories,
    brands,
    coupons,
    orders,
    reviews,
    customers,
    support,
  ] = await Promise.all([
    products(true),
    rows(sql`select * from categories order by id`),
    rows(sql`select * from brands order by id`),
    rows(sql`select * from coupons order by code`),
    orderList(null),
    rows(
      sql`select r.id,r.rating,r.body,r.visible,p.name from reviews r join products p on p.id=r.product_id order by r.created desc`,
    ),
    rows(
      sql`select u.name,u.email,count(o.id)::int orders from "user" u left join orders o on u.id=o.user_id where not exists(select 1 from staff where user_id=u.id) group by u.id order by u.name`,
    ),
    rows(
      sql`select message,email from support s join "user" u on u.id=s.sender order by s.created desc`,
    ),
  ]);
  return {
    catalogue,
    categories,
    brands,
    coupons,
    orders,
    reviews,
    customers,
    support,
  };
}
