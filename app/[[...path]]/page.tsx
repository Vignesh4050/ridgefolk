import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/lib/guard";
import { basket, products } from "@/lib/read";
import Store from "@/components/store";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const segments = (await params).path ?? [];
  const [page = "home", id = ""] = segments,
    query = await searchParams;
  if (
    ![
      "home",
      "shop",
      "product",
      "wishlist",
      "bag",
      "signin",
      "register",
      "checkout",
      "account",
      "orders",
      "order",
      "admin",
      "contact",
      "faq",
      "returns",
      "privacy",
    ].includes(page) ||
    segments.length > 2
  )
    notFound();
  const user = await viewer(await headers());
  if (
    ["checkout", "account", "orders", "order", "admin"].includes(page) &&
    !user
  )
    redirect("/signin?next=" + page);
  if (page === "admin" && user?.role === "customer") notFound();
  const [items, initial] = await Promise.all([
    products(),
    user ? basket(user.id) : Promise.resolve({ cart: [], wish: [] }),
  ]);
  if (page === "product" && !items.some((i) => i.id === Number(id))) notFound();
  const search = Object.fromEntries(
    Object.entries(query).map(([k, v]) => [k, String(v ?? "")]),
  );
  return (
    <Store
      page={page}
      id={id}
      search={search}
      user={user}
      items={items}
      initial={initial}
      privateMode={process.env.ALLOW_ADMIN === "1"}
    />
  );
}
