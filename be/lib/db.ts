import { AsyncLocalStorage } from "node:async_hooks";
import { Pool } from "pg";
import { drizzle, type NodePgQueryResultHKT } from "drizzle-orm/node-postgres";
import type { PgDatabase } from "drizzle-orm/pg-core";
import type { PgliteQueryResultHKT, PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "../db/schema.js";

type Database = PgDatabase<
  NodePgQueryResultHKT | PgliteQueryResultHKT,
  typeof schema
>;
const context = new AsyncLocalStorage<Database>();
let instance: Pool | undefined;
let database: Database | undefined;

function connect() {
  const value = process.env.DATABASE_URL;
  if (!value) throw Error("Missing DATABASE_URL");
  const url = new URL(value);
  if (url.hostname.endsWith(".neon.tech"))
    url.searchParams.set("sslmode", "verify-full");
  instance = new Pool({
    connectionString: url.href,
    max: 5,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 30000,
    statement_timeout: 12000,
  });
  instance.on("error", () => console.error("Idle database connection failed"));
  return drizzle(instance, { schema });
}
export function db(): Database {
  return context.getStore() ?? (database ??= connect());
}
export function useLocalDatabase(local: PgliteDatabase<typeof schema>) {
  if (database) throw Error("Database already initialized");
  database = local;
}
export async function closeDatabase() {
  await instance?.end();
  instance = undefined;
  database = undefined;
}
export function atomic<T>(work: () => Promise<T>) {
  if (context.getStore()) return work();
  return db().transaction((tx) => context.run(tx, work));
}
