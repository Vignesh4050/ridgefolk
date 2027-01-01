/** For a direct, protected Vercel preview, only trust its assigned deployment URL. */
export function origin() {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL;
  const host = process.env.VERCEL_URL;
  if (
    process.env.VERCEL_ENV === "preview" &&
    host &&
    /^[a-z0-9-]+\.vercel\.app$/i.test(host)
  )
    return "https://" + host;
  return undefined;
}
