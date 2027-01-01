import { origin } from "./origin";
import { z } from "zod";
import { createHash } from "node:crypto";
import { auth } from "./auth";
import { ensure, Fault, rows, sql } from "./db";
export type Actor = {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin" | "recruiter";
};
export async function viewer(headers: Headers): Promise<Actor | null> {
  if (!headers.get("cookie")) return null;
  const s = await auth().api.getSession({ headers });
  if (!s) return null;
  const [staff] = await rows(
    sql`select role from staff where user_id=${s.user.id}`,
  );
  return {
    id: s.user.id,
    name: s.user.name,
    email: s.user.email,
    role: staff?.role ?? "customer",
  };
}
export function operator(a: Actor) {
  ensure(
    a.role === "admin" && process.env.ALLOW_ADMIN === "1",
    "Private operator access required",
    403,
  );
}
export function analyst(a: Actor) {
  ensure(
    a.role === "admin" || a.role === "recruiter",
    "Restricted report",
    403,
  );
}
export async function payload(r: Request) {
  ensure(r.headers.get("origin") === origin(), "Origin rejected", 403);
  ensure(
    r.headers.get("content-type")?.split(";")[0] === "application/json",
    "Expected JSON",
    415,
  );
  ensure(
    Number(r.headers.get("content-length") || 0) < 24000,
    "Request too large",
    413,
  );
  const data = await r.text();
  ensure(data.length <= 20000, "Request too large", 413);
  try {
    return JSON.parse(data);
  } catch {
    throw new Fault("Invalid JSON");
  }
}
export async function limit(key: string, max = 40) {
  const bucket = createHash("sha256").update(key).digest("hex");
  const [r] = await rows(
    sql`insert into throttle values(${bucket},1,now()+interval '60 seconds') on conflict(bucket) do update set hits=case when throttle.expires<=now() then 1 else throttle.hits+1 end,expires=case when throttle.expires<=now() then excluded.expires else throttle.expires end returning hits`,
  );
  ensure(r.hits <= max, "Too many attempts. Try again in one minute.", 429);
  if (Math.random() < 0.02)
    await rows(sql`delete from throttle where expires<now()`);
}
export const json = (obj: unknown, status = 200) =>
  Response.json(obj, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
export function failure(e: unknown) {
  if (e instanceof Fault) return json({ error: e.message }, e.status);
  if (e instanceof z.ZodError)
    return json(
      {
        error:
          "Check " +
          (e.issues[0].path.join(".") || "the submitted details") +
          ". " +
          e.issues[0].message,
      },
      400,
    );
  const code = (e as any)?.cause?.code ?? (e as any)?.code;
  if (["23505", "23503", "23514", "40001", "40P01"].includes(code))
    return json(
      { error: "Data changed or already exists. Check the entry and retry." },
      409,
    );
  console.error("Store operation failed", code ?? "internal");
  return json({ error: "Service unavailable. Please try again." }, 500);
}
