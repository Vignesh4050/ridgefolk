import { z } from "zod";
import {
  viewer,
  operator,
  analyst,
  json,
  failure,
  payload,
  limit,
} from "@/lib/guard";
import { ensure, Fault } from "@/lib/db";
import { basket, management, addresses, orderList, products } from "@/lib/read";
import { write } from "@/lib/write";
import { report, csv } from "@/lib/report";
import { invoice } from "@/lib/invoice";
export const dynamic = "force-dynamic";
type Params = { params: Promise<{ cmd: string }> };
export async function GET(req: Request, { params }: Params) {
  try {
    const { cmd } = await params;
    const args = new URL(req.url).searchParams;
    if (cmd === "products") return json(await products());
    const a = await viewer(req.headers);
    ensure(a, "Sign in to continue.", 401);
    switch (cmd) {
      case "basket":
        return json(await basket(a.id));
      case "addresses":
        return json(await addresses(a.id));
      case "orders":
        return json(await orderList(a.id));
      case "invoice": {
        const [o] = await orderList(a.id, z.uuid().parse(args.get("id")));
        ensure(o, "Order not found", 404);
        return new Response(await invoice(o), {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="Ridgefolk-demo-${o.id}.pdf"`,
            "Cache-Control": "private, no-store",
          },
        });
      }
      case "manage":
        operator(a);
        return json(await management());
      case "analytics":
      case "export": {
        analyst(a);
        const summary = await report(args);
        if (cmd === "analytics") return json(summary);
        return new Response(csv(summary), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": "attachment; filename=ridgefolk.csv",
            "Cache-Control": "private, no-store",
          },
        });
      }
      default:
        throw new Fault("Unknown resource", 404);
    }
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request, { params }: Params) {
  try {
    const input = await payload(req);
    const a = await viewer(req.headers);
    ensure(a, "Sign in to continue.", 401);
    const { cmd } = await params;
    await limit("writes:" + a.id, 100);
    if (["checkout", "contact", "request", "review"].includes(cmd))
      await limit(cmd + ":" + a.id, 12);
    return json(await write(a, cmd, input));
  } catch (e) {
    return failure(e);
  }
}
