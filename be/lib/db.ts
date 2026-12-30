import { AsyncLocalStorage } from "node:async_hooks";
import { runtimeUrl } from "./postgres.mjs";
import { Pool } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../db/schema.js";

type Database = NodePgDatabase<typeof schema>;
const context = new AsyncLocalStorage<Database>();
let instance: Pool | undefined;
let database: Database | undefined;

function connect() {
  instance = new Pool({
    connectionString: runtimeUrl().href,
    min: 1,
    max: 5,
    connectionTimeoutMillis: 8000,
    // Reuse TLS connections across normal pauses between dashboard requests.
    idleTimeoutMillis: 120000,
    keepAlive: true,
    statement_timeout: 12000,
  });
  instance.on("error", () => console.error("Idle database connection failed"));
  return drizzle(instance, { schema });
}
export function db(): Database {
  return context.getStore() ?? (database ??= connect());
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
