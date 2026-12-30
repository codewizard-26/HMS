import { directUrl } from "./direct.mjs";
import { postgresUrl } from "../lib/postgres.mjs";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import pg from "pg";

const action = process.argv[2];
const target = process.env.RESTORE_DATABASE_URL;
const source =
  process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
    ? directUrl()
    : undefined;
function connection(url) {
  if (!url) throw Error("Missing direct PostgreSQL URL");
  const db = postgresUrl(url);
  if (
    !["postgres:", "postgresql:"].includes(db.protocol) ||
    !db.pathname.slice(1) ||
    !db.hostname ||
    !db.username ||
    db.hostname.includes("-pooler.")
  )
    throw Error("Use a direct PostgreSQL connection");
  const local = ["localhost", "127.0.0.1"].includes(db.hostname);
  return {
    PGHOST: db.hostname,
    PGPORT: db.port || "5432",
    PGDATABASE: decodeURIComponent(db.pathname.slice(1)),
    PGUSER: decodeURIComponent(db.username),
    PGPASSWORD: decodeURIComponent(db.password),
    PGSSLMODE: local ? "disable" : "verify-full",
    ...(!local
      ? {
          PGSSLROOTCERT:
            db.searchParams.get("sslrootcert") ||
            process.env.PGSSLROOTCERT ||
            "system",
        }
      : {}),
    PGCONNECT_TIMEOUT: "10",
  };
}
function run(name, args, env) {
  const executable = process.env.PG_BIN ? join(process.env.PG_BIN, name) : name;
  const result = spawnSync(executable, args, {
    windowsHide: true,
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, ...env },
  });
  if (result.error || result.status !== 0)
    throw Error(
      name +
        " failed. Check PostgreSQL client installation and connection settings.",
    );
}
async function assertEmpty(env) {
  const client = new pg.Client({
    host: env.PGHOST,
    port: Number(env.PGPORT),
    database: env.PGDATABASE,
    user: env.PGUSER,
    password: env.PGPASSWORD,
    ssl:
      env.PGSSLMODE === "disable"
        ? false
        : {
            rejectUnauthorized: true,
            ...(env.PGSSLROOTCERT !== "system"
              ? { ca: readFileSync(env.PGSSLROOTCERT) }
              : {}),
          },
    connectionTimeoutMillis: 10000,
  });
  await client.connect();
  try {
    const check = await client.query(
      "SELECT 1 FROM pg_class WHERE relnamespace='public'::regnamespace LIMIT 1",
    );
    if (check.rows.length)
      throw Error("Restore requires an empty public schema");
  } finally {
    await client.end();
  }
}
if (action === "backup") {
  const env = connection(source);
  const directory = resolve(process.env.BACKUP_DIR || "../backups");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const path = join(
    directory,
    "haven-" + new Date().toISOString().replaceAll(":", "-") + ".dump",
  );
  process.umask(0o077);
  run(
    "pg_dump",
    [
      "--no-password",
      "--format=custom",
      "--schema=public",
      "--no-acl",
      "--no-owner",
      ...["sessions", "account_codes", "staff_invites"].map(
        (name) => "--exclude-table-data=public." + name,
      ),
      "--file=" + path + ".partial",
    ],
    env,
  );
  run("pg_restore", ["--list", path + ".partial"], env);
  renameSync(path + ".partial", path);
  console.log("Created", path);
} else if (action === "restore") {
  const file = resolve(process.argv[3] || "");
  if (!file.endsWith(".dump") || !statSync(file).isFile())
    throw Error("Provide a trusted .dump archive");
  const env = connection(target);
  if (source) {
    const original = connection(source);
    if (["PGHOST", "PGPORT", "PGDATABASE"].every((k) => env[k] === original[k]))
      throw Error("Restore target cannot be the source");
  }
  await assertEmpty(env);
  run(
    "pg_restore",
    [
      "--no-password",
      "--single-transaction",
      "--schema=public",
      "--no-owner",
      "--no-acl",
      "--dbname=" + env.PGDATABASE,
      file,
    ],
    env,
  );
  console.log("Restored into the empty target.");
} else throw Error("Expected backup or restore");
