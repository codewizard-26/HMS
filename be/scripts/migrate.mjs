import { supabaseProject } from "../lib/postgres.mjs";
import pg from "pg";
import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";

import { directUrl } from "./direct.mjs";
const url = directUrl();

const client = new pg.Client({
  connectionString: url,
  connectionTimeoutMillis: 15000,
});
await client.connect();
try {
  await client.query("BEGIN");
  await client.query("SET LOCAL search_path TO public");
  await client.query("SELECT pg_advisory_xact_lock(482019)");
  await client.query(
    "CREATE TABLE IF NOT EXISTS hmss_migrations (name text primary key, digest text not null)",
  );
  for (const name of (await readdir("migrations"))
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    const sql = (await readFile("migrations/" + name, "utf8")).replaceAll(
      "\r\n",
      "\n",
    );
    const digest = createHash("sha256").update(sql).digest("hex");
    const { rows } = await client.query(
      "select digest from hmss_migrations where name=$1",
      [name],
    );
    if (rows.length) {
      if (rows[0].digest !== digest)
        throw Error("Applied migration changed: " + name);
      continue;
    }
    await client.query(sql);
    await client.query("insert into hmss_migrations values ($1,$2)", [
      name,
      digest,
    ]);
    console.log("Applied", name);
  }
  if (supabaseProject(new URL(url))) {
    // Secure the application tables before the same transaction makes them visible.
    const permissions = new URL("./supabase-access.sql", import.meta.url);
    await client.query(await readFile(permissions, "utf8"));
  }
  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
