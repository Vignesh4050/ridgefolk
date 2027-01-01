import type { PoolClient } from "pg";
import { calculate } from "../lib/pricing";
const catalogue = [
  "Passage Trek Pack",
  "Timberline Dome Tent",
  "Basalt Insulated Flask",
  "Summit Trek Boots",
  "Fern Rolltop Pack",
  "Amber Ridge Tent",
  "Spruce Trail Bottle",
  "Ember Trail Runners",
  "Dune Weekend Duffel",
  "Lakehouse Dome Tent",
  "Campfire Enamel Mug",
  "Riverbed Sandals",
  "Monsoon Shell Jacket",
  "Nightfall Headlamp",
  "Meadow Camp Chair",
  "Campfire Rib Beanie",
  "Evergreen Half Zip",
  "Dusk Storm Lantern",
  "Ember Sleeping Bag",
  "Juniper Trail Cap",
  "Midnight Down Jacket",
  "Traverse Pole Pair",
  "Fern Roll Mat",
  "Frost Trek Gloves",
  "Honey Sling Pack",
  "Cedar Dome Tent",
  "Brew Steel Kettle",
  "Hinterland Leather Boots",
  "Slate Trek Pack",
  "Canopy Trail Tarp",
  "Pocket Camp Stove",
  "Limestone Trail Shoes",
  "Switchback Hip Pack",
  "Basecamp Bell Tent",
  "Mess Steel Pot",
  "Raven Approach Boots",
  "Sunrise Softshell",
  "Waypoint Compass",
  "Drift Canvas Chair",
  "Hearth Trail Socks",
  "Woodland Rain Shell",
  "Beacon Dry Bag",
  "Lagoon Sleeping Bag",
  "Dune Bucket Hat",
  "Cloud Fleece Jacket",
  "Shadow Hand Torch",
  "Moss Camp Pillow",
  "Vista Sport Shades",
  "Overnight Kit",
  "First Light Brew Kit",
];
const price = [
  4299, 6499, 1299, 5499, 2499, 7299, 1199, 3999, 3299, 9999, 649, 1999, 4999,
  1699, 2299, 899, 2799, 1599, 3299, 899, 6499, 2599, 1299, 1199, 1399, 5999,
  1599, 6299, 5499, 2699, 1999, 3799, 1299, 14999, 1799, 4999, 3699, 1199, 3199,
  599, 3799, 899, 3999, 999, 3299, 1299, 799, 1899, 9199, 1999,
];
const groups = [
  "Backpacks",
  "Tents",
  "Kitchen",
  "Footwear",
  "Apparel",
  "Equipment",
  "Camp living",
  "Accessories",
];
const makers = ["Ridgefolk", "Fell & Pine", "South Moraine", "Kora Field"];
const options = [
  ["24 L", "36 L"],
  ["2 person", "3 person"],
  ["Single", "Set of 2"],
  ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10"],
  ["S", "M", "L", "XL"],
  ["Standard", "With carry case"],
  ["Regular", "Long"],
  ["Regular", "Large"],
];
const info = [
  "An easy carry for early starts and long switchbacks. Adjustable webbing helps keep the load close as you move.",
  "Make a quiet base for the night. Packs down into a carry sack with the poles and ground stakes included.",
  "Compact camp kitchen gear that slips neatly into your weekend kit. Hand wash and dry before packing.",
  "Textured soles and a secure fit for uneven paths. Choose your usual UK size with walking socks.",
  "A comfortable layer for changing conditions. Leave room for a light base layer underneath.",
  "A handy companion for the trail. Keep it in an outside pocket for quick access at your next stop.",
  "Settle in after a day on the move. Packs into a neat bundle for the journey home.",
  "A small addition to your daily walking kit. Designed for repeated use on and off the trail.",
];
const notes = [
  "Took this on a two-day walk. Easy to pack and the finish is excellent.",
  "The colour matches the photo and the stitching feels solid.",
  "A useful piece of kit for short trips. I would choose the larger option next time.",
  "Stood up to a wet weekend in the hills.",
  "Good value. The size guide helped me choose.",
  "Light enough to bring on every trip.",
  "The little details make a difference after a long day.",
];
export async function seed(c: PoolClient) {
  const run = async (s: string, v: unknown[] = []) =>
    (await c.query(s, v)).rows[0];
  for (const name of groups)
    await run("insert into categories(name) values ($1)", [name]);
  for (const name of makers)
    await run("insert into brands(name) values ($1)", [name]);
  await run(
    "insert into coupons values ('TRAIL10',10,0,true),('CAMP15',15,600000,true),('WINTER20',20,100000,true)",
  );
  await run("update coupons set active=false where code='WINTER20'");
  const skus = [];
  for (let i = 0; i < catalogue.length; i++) {
    const group =
      i >= 48 ? (i === 48 ? 6 : 2) : (i % 4) + (Math.floor(i / 12) % 2) * 4;
    const id = i + 1;
    const photos = id === 49 ? [2, 19] : id === 50 ? [27, 11] : [id];
    const label =
      id === 49
        ? "Timberline tent and Ember sleeping bag packed as a weekend set."
        : id === 50
          ? "Brew Steel Kettle and Campfire Enamel Mug for a quiet morning outside."
          : info[group];
    await run(
      "insert into products(name,description,category_id,brand_id,featured) values ($1,$2,$3,$4,$5)",
      [
        catalogue[i],
        label,
        group + 1,
        1 + ((i * 7 + Math.floor(i / 5)) % 4),
        [1, 2, 3, 4, 13, 15, 17, 21].includes(id),
      ],
    );
    for (let j = 0; j < photos.length; j++)
      await run("insert into photos values ($1,$2,$3)", [id, j + 1, photos[j]]);
    const sizes =
      id >= 49
        ? ["One kit", "Two kits"]
        : [25, 33].includes(id)
          ? ["2 L", "4 L"]
          : id === 9
            ? ["40 L", "55 L"]
            : id === 1
              ? ["45 L", "60 L"]
              : options[group];
    for (let j = 0; j < sizes.length; j++) {
      const value =
        (group === 2 || id >= 49
          ? price[i] * (j + 1)
          : price[i] + ([3, 4, 7].includes(group) ? 0 : j * 400)) * 100;
      const v = await run(
        "insert into variants(product_id,label,price,stock) values ($1,$2,$3,$4) returning *",
        [id, sizes[j], value, 15 + ((i * 7 + j * 2) % 22)],
      );
      await run(
        "insert into stock_events(variant_id,delta,reason,created) values ($1,$2,'Opening count',now()-interval '365 days')",
        [v.id, v.stock],
      );
      if (!j)
        skus.push({
          ...v,
          title: catalogue[i] + " · " + v.label,
          category: groups[group],
        });
    }
  }
  for (let i = 0; i < 36; i++) {
    const name =
      "Aarav Tara Isha Rohan Lavin Aditi Mahi Neel Amaya Reya Veda Zoya".split(
        " ",
      )[i % 12] +
      " " +
      "Joshi Rao Das".split(" ")[Math.floor(i / 12)];
    await run(
      'insert into "user"(id,name,email,"emailVerified","createdAt") values ($1,$2,$3,false,now()-interval \'365 days\')',
      ["sample-" + i, name, "hiker" + i + "@example.invalid"],
    );
  }
  for (let i = 0; i < 180; i++) {
    const v = skus[(i * 17 + Math.floor(i / 14)) % 50],
      qty = 1 + Number(i % 5 === 0);
    const buyer = "sample-" + (i < 36 ? i : i % 29);
    const status =
      i % 19 === 0
        ? "cancelled"
        : i % 27 === 0
          ? "returned"
          : i < 4
            ? "confirmed"
            : i < 8
              ? "packed"
              : i < 13
                ? "shipped"
                : "delivered";
    const paid = !["cancelled", "returned"].includes(status);
    const amount = calculate(v.price * qty, i % 6 === 0 ? 10 : 0, "standard");
    const when = new Date(Date.now() - (i * 1.67 + 0.3) * 86400000);
    const p = await run(
      "insert into payments(user_id,attempt,amount,state,created) values ($1,gen_random_uuid(),$2,$3,$4) returning id",
      [buyer, amount.total, paid ? "paid" : "refunded", when],
    );
    const address = {
      recipient: "Demo Walker",
      street: "14 Sample Lane",
      city: "Panaji",
      state: "Goa",
      pin: "403001",
    };
    const o = await run(
      "insert into orders(user_id,payment_id,address,shipping,status,subtotal,discount,freight,tax,coupon,created) values ($1,$2,$3,'standard',$4,$5,$6,$7,$8,$9,$10) returning id",
      [
        buyer,
        p.id,
        address,
        status,
        amount.subtotal,
        amount.discount,
        amount.freight,
        amount.tax,
        i % 6 === 0 ? "TRAIL10" : null,
        when,
      ],
    );
    await run("insert into lines values ($1,$2,$3,$4,$5,$6)", [
      o.id,
      v.id,
      v.title,
      v.category,
      qty,
      v.price,
    ]);
    await run(
      "insert into events(order_id,created,description) values ($1,$2,$3)",
      [o.id, when, status],
    );
    await run(
      "insert into stock_events(variant_id,delta,order_id,reason,created) values ($1,$2,$3,'Sale',$4)",
      [v.id, -qty, o.id, when],
    );
    if (paid)
      await run("update variants set stock=stock-$1 where id=$2", [qty, v.id]);
    else {
      await run(
        "insert into stock_events(variant_id,delta,order_id,reason,created) values ($1,$2,$3,'Restock',$4)",
        [v.id, qty, o.id, when],
      );
      await run(
        "insert into requests(order_id,kind,reason,decision,created) values ($1,$2,'Change of plans','approved',$3)",
        [o.id, status === "returned" ? "return" : "cancel", when],
      );
    }
    if (status === "delivered")
      await run(
        "insert into reviews(product_id,user_id,rating,body,visible,created) values ($1,$2,$3,$4,true,$5) on conflict do nothing",
        [
          v.product_id,
          buyer,
          i % 9 === 0 ? 3 : i % 3 ? 5 : 4,
          notes[i % 7],
          when,
        ],
      );
  }
  await run(
    "with changed as (select id,stock,case when product_id=48 then 0 else 3 end as n from variants where product_id in (8,23,30,48)), log as (insert into stock_events(variant_id,delta,reason) select id,n-stock,'Stock count' from changed) update variants v set stock=n from changed where v.id=changed.id",
  );
  console.log("Seeded 50 products, 36 fictional shoppers and 180 orders");
}
