import "./env";
import { pool } from "../lib/db";
import { readFileSync, readdirSync } from "node:fs";
import { seed } from "./seed";
const client = await pool.connect();
try {
  await client.query("BEGIN");
  await client.query("select pg_advisory_xact_lock(412294)");
  if (process.argv[2] === "migrate") {
    await client.query(
      "create table if not exists ridge_migrations(name text primary key,applied timestamptz default now())",
    );
    for (const f of readdirSync("db")
      .filter((f) => /^\d+.*\.sql$/.test(f))
      .sort()) {
      if (
        (
          await client.query("select 1 from ridge_migrations where name=$1", [
            f,
          ])
        ).rowCount
      )
        continue;
      await client.query(readFileSync("db/" + f, "utf8"));
      await client.query("insert into ridge_migrations(name) values ($1)", [f]);
      console.log("Applied", f);
    }
  } else if (process.argv[2] === "seed") {
    if (
      (
        await client.query(
          "insert into fixtures values ('field-v1') on conflict do nothing returning name",
        )
      ).rowCount
    )
      await seed(client);
    else console.log("Fixtures already present");
  } else throw Error("Expected migrate or seed");
  await client.query("COMMIT");
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  client.release();
  await pool.end();
}
