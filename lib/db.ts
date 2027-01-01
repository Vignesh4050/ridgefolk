import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql, type SQL } from "drizzle-orm";
const globalPool = globalThis as typeof globalThis & { ridgePool?: Pool };
export const pool = (globalPool.ridgePool ??= new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 15000,
  connectionTimeoutMillis: 10000,
  statement_timeout: 15000,
}));
export const db = drizzle(pool);
export type Runner = Pick<typeof db, "execute">;
export const query =
  (r: Runner) =>
  async <T = any>(s: SQL) =>
    (await r.execute(s)).rows as T[];
export const rows = query(db);
export { sql };
export class Fault extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function ensure(
  value: unknown,
  msg: string,
  status = 400,
): asserts value {
  if (!value) throw new Fault(msg, status);
}
