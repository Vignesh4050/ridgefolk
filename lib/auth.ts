import { origin } from "./origin";
import { betterAuth } from "better-auth";
import { pool } from "./db";
export function settings() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = origin();
  if (!baseURL || !secret || secret.length < 32 || !process.env.DATABASE_URL)
    throw Error("Set the Ridgefolk database, origin and auth secret");
  if (
    !baseURL.startsWith("https://") &&
    !/^http:\/\/localhost:\d+$/.test(baseURL)
  )
    throw Error("HTTPS required");
  return {
    database: pool,
    baseURL,
    secret,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 100,
    },
    session: { expiresIn: 604800 },
    advanced: { useSecureCookies: baseURL.startsWith("https:") },
    trustedOrigins: [baseURL],
    rateLimit: {
      enabled: true,
      storage: "database" as const,
      window: 60,
      max: 60,
    },
  };
}
const make = () => betterAuth(settings());
let service: ReturnType<typeof make> | undefined;
export const auth = () => (service ??= make());
