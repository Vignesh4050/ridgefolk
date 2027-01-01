import { existsSync } from "node:fs";
if (!process.env.DATABASE_URL && existsSync(".env.local"))
  process.loadEnvFile(".env.local");
if (process.env.DIRECT_URL) process.env.DATABASE_URL = process.env.DIRECT_URL;
if (!process.env.DATABASE_URL)
  throw Error("Set DATABASE_URL to a dedicated Ridgefolk database.");
