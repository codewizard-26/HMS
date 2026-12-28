import pg from "pg";
import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw Error("Set DATABASE_URL_UNPOOLED in .env.local first");
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("BEGIN");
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
  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
