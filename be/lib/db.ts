import { AsyncLocalStorage } from "node:async_hooks";
import { Pool, type PoolClient } from "pg";
type Connection = Pick<PoolClient, "query">;
interface LocalDatabase extends Connection {
  transaction<T>(work: (client: Connection) => Promise<T>): Promise<T>;
}
let local: LocalDatabase | undefined;
export function useLocalDatabase(database: LocalDatabase) {
  if (instance || local) throw Error("Database already initialized");
  local = database;
}
const transaction = new AsyncLocalStorage<Connection>();
let instance: Pool | undefined;
export function pool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw Error("Missing DATABASE_URL");
  if (!instance) {
    instance = new Pool({
      connectionString,
      max: 5,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
      statement_timeout: 15000,
    });
    instance.on("error", () =>
      console.error("Idle database connection failed"),
    );
  }
  return instance;
}
export function db(): Pick<Pool, "query"> {
  return transaction.getStore() ?? local ?? pool();
}

export async function atomic<T>(work: () => Promise<T>) {
  if (local)
    return local.transaction((client) => transaction.run(client, work));
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const value = await transaction.run(client, work);
    await client.query("COMMIT");
    return value;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
