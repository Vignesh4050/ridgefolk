import EmbeddedPostgres from "embedded-postgres";
import { randomBytes } from "node:crypto";
import {
  mkdtempSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { spawn } from "node:child_process";
const test = process.argv.includes("--test");
mkdirSync(".local", { recursive: true, mode: 0o700 });
const path = test ? mkdtempSync(".local/run-") : ".local/demo";
mkdirSync(path, { recursive: true, mode: 0o700 });
const secrets = path + "/keys";
if (!existsSync(secrets))
  writeFileSync(
    secrets,
    [randomBytes(24).toString("hex"), randomBytes(36).toString("hex")].join(
      " ",
    ),
    { mode: 0o600, flag: "wx" },
  );
const [password, key] = readFileSync(secrets, "utf8").split(" ");
const port = test ? 54492 : 54491;
const pg = new EmbeddedPostgres({
  persistent: !test,
  databaseDir: path + "/pg",
  user: "ridge",
  password,
  port,
  authMethod: "scram-sha-256",
  autoRehydrateSymlinks: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-h", "127.0.0.1", "-c", "unix_socket_directories="],
  onLog: () => {},
});
const env = {
  DATABASE_URL: `postgres://ridge:${password}@127.0.0.1:${port}/postgres`,
  DIRECT_URL: "",
  BETTER_AUTH_URL: "http://localhost:3000",
  BETTER_AUTH_SECRET: key,
  ALLOW_ADMIN: "1",
  RIDGE_TEST: test ? "1" : "0",
  NEXT_TELEMETRY_DISABLED: "1",
};
Object.assign(process.env, env);
writeFileSync(
  path + "/local.env",
  Object.entries(env)
    .map(([k, v]) => k + "=" + v)
    .join("\n"),
  { mode: 0o600 },
);
if (!existsSync(path + "/pg/PG_VERSION")) await pg.initialise();
await pg.start();
console.log("Local PostgreSQL online on", port);
async function run(script: string, ...args: string[]) {
  const child = spawn(
    process.execPath,
    [process.env.npm_execpath!, "run", script, ...args],
    { stdio: "inherit" },
  );
  await new Promise<void>((ok, bad) =>
    child.on("exit", (code) =>
      code === 0 ? ok() : bad(Error(script + " stopped")),
    ),
  );
}
try {
  if (process.argv.includes("--db-only"))
    await new Promise<void>((done) => {
      process.once("SIGINT", () => done());
      process.once("SIGTERM", () => done());
    });
  else {
    await run("migrate");
    await run("seed");
    if (!test && !existsSync(path + "/provisioned")) {
      for (const role of ["recruiter", "admin"])
        await run("access", "--", role);
      writeFileSync(path + "/provisioned", "Local staff accounts created");
    }
    if (!test)
      console.log(
        "Local demo only. Open http://localhost:3000 and find private logins under .local/",
      );
    if (test && !process.argv.includes("--setup")) {
      for (const name of process.argv.includes("--browser")
        ? ["e2e"]
        : process.argv.includes("--unit")
          ? ["test"]
          : ["typecheck", "test", "build", "e2e"])
        await run(name);
    } else if (!test && !process.argv.includes("--setup")) await run("dev");
  }
} finally {
  await pg.stop();
}
