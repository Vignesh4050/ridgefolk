import { origin } from "@/lib/origin";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { ensure } from "@/lib/db";
import { failure, limit, payload } from "@/lib/guard";
const login = z.strictObject({
  email: z
    .string()
    .trim()
    .email()
    .max(150)
    .transform((s) => s.toLowerCase()),
  password: z.string().min(10).max(100),
});
export async function POST(req: Request) {
  try {
    const path = new URL(req.url).pathname.slice(10);
    ensure(
      ["sign-in/email", "sign-up/email", "sign-out"].includes(path),
      "Unknown action",
      404,
    );
    const input = await payload(req);
    const data =
      path === "sign-out"
        ? {}
        : path === "sign-in/email"
          ? login.parse(input)
          : login
              .extend({ name: z.string().trim().min(2).max(60) })
              .parse(input);
    if ("email" in data) await limit("login:" + data.email, 10);
    const headers = new Headers(req.headers);
    headers.delete("content-length");
    const response = await auth().handler(
      new Request(origin() + "/api/auth/" + path, {
        method: "POST",
        headers,
        body: JSON.stringify(data),
      }),
    );
    const out = Response.json(
      response.ok
        ? { ok: true }
        : {
            error:
              response.status === 429
                ? "Try again shortly."
                : path === "sign-up/email"
                  ? "Unable to register. Try signing in."
                  : "Check your email and password.",
          },
      { status: response.status, headers: { "Cache-Control": "no-store" } },
    );
    for (const cookie of response.headers.getSetCookie())
      out.headers.append("Set-Cookie", cookie);
    return out;
  } catch (e) {
    return failure(e);
  }
}
