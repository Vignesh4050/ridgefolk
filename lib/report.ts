import { z } from "zod";
import { db, sql, query, ensure } from "./db";
export async function report(params: URLSearchParams) {
  const start = z.iso.date().parse(params.get("start") || "2000-01-01");
  const end = z.iso.date().parse(params.get("end") || "2099-12-31");
  ensure(start <= end, "Choose a valid date range");
  const scope = sql`with sales as (select o.*,p.state='paid' paid from orders o join payments p on p.id=o.payment_id where o.created>=${start}::date::timestamp at time zone 'Asia/Kolkata' and o.created<(${end}::date+1)::timestamp at time zone 'Asia/Kolkata')`;
  return db.transaction(
    async (tx) => {
      const q = query(tx);
      const [kpi] =
        await q(sql`${scope} select count(*)::int orders,count(*) filter(where paid)::int paid,coalesce(sum(total) filter(where paid),0)::float8 revenue,coalesce(round(avg(total) filter(where paid)),0)::float8 average,count(distinct user_id) filter(where paid)::int buyers,
count(*) filter(where status='cancelled')::int cancelled,count(*) filter(where status='returned')::int returned,
(select count(*)::int from "user" u where not exists(select 1 from staff s where s.user_id=u.id)) customers from sales`);
      const monthly = await q(
        sql`${scope} select to_char(created at time zone 'Asia/Kolkata','YYYY-MM') label,coalesce(sum(total) filter(where paid),0)::float8 value,count(*)::int orders from sales group by 1 order by 1`,
      );
      const status = await q(
        sql`${scope} select status label,count(*)::int value from sales group by 1 order by 2 desc`,
      );
      const segments = await q(
        sql`${scope} select case when n=1 then 'One order' when n<5 then '2–4 orders' else '5+ orders' end label,count(*)::int value from (select user_id,count(*) n from sales where paid group by 1) a group by 1 order by 2 desc`,
      );
      const category = await q(
        sql`${scope} select category label,sum(price::bigint*qty)::float8 value from sales s join lines l on s.id=l.order_id where paid group by 1 order by 2 desc`,
      );
      const best = await q(
        sql`${scope} select p.name label,sum(l.qty)::int value from sales s join lines l on s.id=l.order_id join variants v on v.id=l.variant_id join products p on p.id=v.product_id where paid group by 1 order by 2 desc,1 limit 10`,
      );
      const inventory = await q(
        sql`select p.name||' / '||v.label label,v.stock value from products p join variants v on v.product_id=p.id where not p.archived and v.active order by 2,1`,
      );
      return { kpi, monthly, status, segments, category, best, inventory };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}
export function csv(data: Awaited<ReturnType<typeof report>>) {
  const escape = (s: unknown) => {
    const v = String(s);
    return (
      '"' + (/^[\s=+@-]/.test(v) ? "'" : "") + v.replaceAll('"', '""') + '"'
    );
  };
  const out = [["Series", "Label", "Value", "Unit"]];
  for (const [k, v] of Object.entries(data.kpi))
    out.push([
      "Summary",
      k,
      String(v),
      ["average", "revenue"].includes(k) ? "paise" : "count",
    ]);
  for (const k of [
    "monthly",
    "category",
    "best",
    "status",
    "inventory",
    "segments",
  ] as const)
    for (const row of data[k])
      out.push([
        k,
        row.label,
        String(row.value),
        ["category", "monthly"].includes(k) ? "paise" : "count",
      ]);
  return out.map((line) => line.map(escape).join(",")).join("\r\n");
}
