import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import pg from "pg";
import { directUrl } from "./direct.mjs";

const expected = new Map();
for (const file of (await readdir("migrations"))
  .filter((name) => name.endsWith(".sql"))
  .sort()) {
  const sql = (await readFile("migrations/" + file, "utf8")).replaceAll(
    "\r\n",
    "\n",
  );
  expected.set(file, createHash("sha256").update(sql).digest("hex"));
}
const advice = {
  ENOTFOUND: "Host not found. Check the Neon branch URL and DNS.",
  EAI_AGAIN: "DNS lookup failed. Check the network and retry.",
  ECONNREFUSED: "Connection refused. Check the host and port.",
  ETIMEDOUT: "Connection timed out. Check network access.",
  "28P01": "Check the database username and password.",
  "3D000": "Check the database name.",
  "42P01":
    "Missing migration history or app tables. Check the branch before running npm run migrate.",
  42501: "The configured role cannot read the schema.",
};

async function check(label, connectionString) {
  let client;
  try {
    const url = new URL(connectionString());
    if (url.hostname.endsWith(".neon.tech"))
      url.searchParams.set("sslmode", "verify-full");
    client = new pg.Client({
      connectionString: url.href,
      connectionTimeoutMillis: 8000,
      statement_timeout: 8000,
    });
    await client.connect();
    await client.query("BEGIN READ ONLY");
    const { rows } = await client.query(
      "SELECT name,digest FROM hmss_migrations",
    );
    const applied = new Map(rows.map((row) => [row.name, row.digest]));
    const pending = [...expected.keys()].filter((name) => !applied.has(name));
    const drift = [...applied.keys()].filter(
      (name) => expected.get(name) !== applied.get(name),
    );
    if (pending.length || drift.length) {
      console.error(
        label,
        "pending migrations",
        pending.length,
        "changed or unknown",
        drift.length,
      );
      process.exitCode = 1;
      return;
    }
    await client.query(
      "SELECT a.verified_at, o.is_demo FROM accounts a JOIN organizations o ON a.organization_id=o.id LIMIT 0",
    );
    console.log(label, "connected,", expected.size, "migrations verified");
  } catch (error) {
    const code = error.code ?? "CONNECTION_FAILED";
    console.error(
      label,
      code,
      advice[code] ??
        "Check the connection string, TLS and database availability.",
    );
    process.exitCode = 1;
  } finally {
    // Closing the session rolls back any read-only transaction.
    await client?.end();
  }
}
await Promise.all([
  check("API", () => process.env.DATABASE_URL),
  check("Migrations", directUrl),
]);
