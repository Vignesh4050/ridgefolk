import { NextRequest, NextResponse } from "next/server";
export function proxy(req: NextRequest) {
  const headers = new Headers(req.headers);
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${process.env.NODE_ENV === "development" ? "'unsafe-eval'" : ""}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'`;
  headers.set("Content-Security-Policy", csp);
  headers.set("x-nonce", nonce);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}
export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|gear/|.*\\.webp$).*)",
  ],
};
