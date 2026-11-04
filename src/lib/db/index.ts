import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import * as schema from "./schema";

export const DATA_DIR = resolve(process.cwd(), "data");
export const DB_PATH = resolve(DATA_DIR, "app.db");
export const UPLOADS_DIR = resolve(DATA_DIR, "uploads");

mkdirSync(DATA_DIR, { recursive: true });
mkdirSync(UPLOADS_DIR, { recursive: true });

const client = createClient({ url: `file:${DB_PATH}` });

export const db = drizzle(client, { schema });
export type Db = typeof db;

const isBuilding =
  process.env.NEXT_PHASE === "phase-production-build";

if (!isBuilding) {
  await client.execute("PRAGMA busy_timeout = 5000");
  await migrate(db, { migrationsFolder: resolve(process.cwd(), "drizzle") });
}
