import { Pool } from "pg";
const cache = globalThis as typeof globalThis & { hmssPool?: Pool };
export function db() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw Error("Missing DATABASE_URL in .env.local");
  return (cache.hmssPool ??= new Pool({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 10000,
  }));
}
