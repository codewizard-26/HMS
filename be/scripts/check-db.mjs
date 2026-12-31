import { runtimeUrl } from "../lib/postgres.mjs";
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
  ENOTFOUND: "Host not found. Check the database host and DNS.",
  EAI_AGAIN: "DNS lookup failed. Check the network and retry.",
  ECONNREFUSED: "Connection refused. Check the host and port.",
  ETIMEDOUT: "Connection timed out. Check network access.",
  "28P01": "PostgreSQL rejected the username or database password.",
  SELF_SIGNED_CERT_IN_CHAIN: "Check the database CA certificate.",
  "3D000": "Check the database name.",
  "42P01":
    "Missing migration history or app tables. Check the branch before running npm run migrate.",
  42501: "The configured role cannot read the schema.",
};

async function check(label, connectionString) {
  let client;
  try {
    client = new pg.Client({
      connectionString: connectionString(),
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
      "SELECT a.verified_at, a.password_only, o.is_demo, o.suspended_at FROM accounts a JOIN organizations o ON a.organization_id=o.id LIMIT 0",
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
const api = runtimeUrl().href;
const migration = directUrl();
if (api === migration) await check("API and migrations", () => api);
else
  await Promise.all([
    check("API", () => api),
    check("Migrations", () => migration),
  ]);
