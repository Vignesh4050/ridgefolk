import "./env";
import { pool } from "../lib/db";
import { auth } from "../lib/auth";
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
const role = process.argv[2];
if (
  !["admin", "recruiter"].includes(role) ||
  (role === "admin" && process.env.ALLOW_ADMIN !== "1")
)
  throw Error("Use recruiter, or enable admin on a private installation");
const email =
  role + "-" + randomBytes(5).toString("hex") + "@ridgefolk.example";
const password = randomBytes(20).toString("base64url");
try {
  const { user } = await auth().api.signUpEmail({
    body: {
      name: role === "admin" ? "Store operator" : "Portfolio viewer",
      email,
      password,
    },
  });
  await pool.query("insert into staff values($1,$2)", [user.id, role]);
  mkdirSync(".local", { recursive: true, mode: 0o700 });
  const file = ".local/" + email + ".txt";
  writeFileSync(file, email + "\n" + password + "\n", {
    mode: 0o600,
    flag: "wx",
  });
  console.log("One account created. Read credentials privately in", file);
} finally {
  await pool.end();
}
