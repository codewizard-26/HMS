// Run only against a new disposable cluster. No project .env files are read.
import { mkdtempSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { join, dirname, basename, resolve } from "node:path";
import { tmpdir } from "node:os";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { createServer } from "node:net";
import assert from "node:assert/strict";
import pg from "pg";
const temp = resolve(tmpdir());
const root = mkdtempSync(join(temp, "haven-drill-"));
const cluster = join(root, "data");
const password = randomBytes(24).toString("hex");
const passwordFile = join(root, "password");
writeFileSync(passwordFile, password, { mode: 0o600 });
const socket = createServer();
await new Promise((done) => socket.listen(0, "127.0.0.1", done));
const port = socket.address().port;
await new Promise((done) => socket.close(done));
const url = "postgresql://tester:" + password + "@127.0.0.1:" + port;
const env = {
  ...process.env,
  PGHOST: "127.0.0.1",
  PGPORT: String(port),
  PGUSER: "tester",
  PGPASSWORD: password,
  DATABASE_URL_UNPOOLED: url + "/postgres",
  RESTORE_DATABASE_URL: url + "/recovered",
  BACKUP_DIR: root,
};
function run(name, ...args) {
  const cmd =
    name === "node"
      ? process.execPath
      : process.env.PG_BIN
        ? join(process.env.PG_BIN, name)
        : name;
  const result = spawnSync(cmd, args, {
    env,
    windowsHide: true,
    stdio: ["ignore", "inherit", "inherit"],
  });
  if (result.status !== 0) throw Error(name + " failed");
}
async function query(database, sql) {
  const client = new pg.Client({ connectionString: url + "/" + database });
  await client.connect();
  try {
    return await client.query(sql);
  } finally {
    await client.end();
  }
}
let running = false;
try {
  run(
    "initdb",
    "-D",
    cluster,
    "-U",
    "tester",
    "--auth=scram-sha-256",
    "--pwfile=" + passwordFile,
    "--no-locale",
    "-E",
    "UTF8",
  );
  run(
    "pg_ctl",
    "-D",
    cluster,
    "-l",
    join(root, "postgres.log"),
    "-o",
    "-h 127.0.0.1 -p " + port,
    "-w",
    "start",
  );
  running = true;
  run("node", "scripts/migrate.mjs");
  run("node", "scripts/migrate.mjs");

  if (process.argv.includes("--demo")) {
    await query("postgres", "CREATE DATABASE demo");
    const source = env.DATABASE_URL_UNPOOLED;
    env.DATABASE_URL_UNPOOLED = url + "/demo";
    run("node", "scripts/demo.mjs", "setup");
    run("node", "scripts/demo.mjs", "setup");
    run("node", "scripts/migrate.mjs");
    const seeded = await query(
      "demo",
      "SELECT count(*)::int AS accounts,count(DISTINCT role)::int AS roles FROM accounts",
    );
    assert.deepEqual(seeded.rows, [{ accounts: 5, roles: 5 }]);
    env.DATABASE_URL = env.DATABASE_URL_UNPOOLED;
    run("node", "scripts/check-db.mjs");
    const { exerciseApi } = await import("../tests/postgres.mjs");
    await exerciseApi(env.DATABASE_URL_UNPOOLED);
    const tenants = await query(
      "demo",
      "SELECT count(*)::int AS total FROM organizations",
    );
    assert.equal(tenants.rows[0].total, 2);
    env.DATABASE_URL_UNPOOLED = source;
    console.log("Idempotent PostgreSQL demo setup passed");
  }
  await query("postgres", "CREATE DATABASE recovered");
  await query(
    "postgres",
    `
 WITH org AS (INSERT INTO organizations(name) VALUES ('Drill') RETURNING id),
 member AS (INSERT INTO accounts(organization_id,email,role,password_hash) SELECT id,'test@example.org','owner','placeholder' FROM org RETURNING id)
 INSERT INTO sessions SELECT 'disposable',id,now() FROM member`,
  );
  run("node", "scripts/archive.mjs", "backup");
  run(
    "node",
    "scripts/archive.mjs",
    "restore",
    join(
      root,
      readdirSync(root).find((n) => n.endsWith(".dump")),
    ),
  );
  const result = await query(
    "recovered",
    "SELECT name,(SELECT count(*)::int FROM sessions) AS sessions,(SELECT count(*)::int FROM activity) AS events FROM organizations",
  );
  assert.deepEqual(result.rows, [{ name: "Drill", sessions: 0, events: 1 }]);
  console.log(
    "Restore drill passed. Organization and activity preserved. Sessions excluded.",
  );
} finally {
  if (running) run("pg_ctl", "-D", cluster, "-m", "fast", "-w", "stop");
  if (dirname(root) === temp && basename(root).startsWith("haven-drill-"))
    rmSync(root, { recursive: true, force: true });
}
