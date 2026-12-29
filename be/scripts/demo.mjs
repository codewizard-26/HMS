import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { hashPassword } from "../dist/services/auth.js";
import { directUrl } from "./direct.mjs";
import pg from "pg";

const logins = "../DEMO.local.md";
const directory = "../.neon-demo";
const accounts = [
  ["super_admin", "Super admin", "admin", "Platform overview"],
  [
    "owner",
    "Organization owner",
    "owner",
    "Inventory, staff, reports and subscriptions",
  ],
  ["warden", "Warden", "warden", "Stays, operations and complaints"],
  ["accountant", "Accountant", "accountant", "Dues and receipts"],
  ["resident", "Resident", "resident", "My stay, leave, visitors and mess"],
];
async function credentials() {
  const rows = accounts.map(
    ([, title, id, access]) =>
      "| " +
      title +
      " | " +
      id +
      "@haven.example.com | " +
      randomBytes(18).toString("base64url") +
      " | " +
      access +
      " |",
  );
  const text = [
    "# Haven demo logins",
    "",
    "Organization: Maple Grove Hostels",
    "",
    "Run `npm run demo` at the repository root, then open http://127.0.0.1:4310 and use **Sign in**. Local changes reset when you restart the demo API. Sign out before switching roles.",
    "",
    "| Role | Email ID | Password | Access |",
    "| --- | --- | --- | --- |",
    ...rows,
    "",
    "The super admin preview is read-only and limited to Maple Grove. These are fake accounts. Use only on a demo branch.",
    "",
    "For Neon, run `npm run demo:setup` on a network with access to your development database, or run `.neon-demo/setup.sql` in its SQL Editor. Then use `npm run dev` and http://localhost:3000.",
    "",
    "This file is private. Keep it out of Git, screenshots and shared drives.",
    "",
    "Fixture ID: " + randomUUID(),
    "",
  ].join("\n");
  try {
    await writeFile(logins, text, { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  const saved = await readFile(logins, "utf8");
  const org = saved.match(/Fixture ID: ([a-f0-9-]{36})/)?.[1];
  if (!org) throw Error("Cannot read the fixture ID in DEMO.local.md");
  const entries = [];
  for (const [role, , id] of accounts) {
    const email = id + "@haven.example.com";
    const password = saved.split("| " + email + " | ")[1]?.split(" |")[0];
    if (!password || !/^[A-Za-z0-9_-]{24}$/.test(password))
      throw Error("Invalid local login file");
    const hash = await hashPassword(password);
    entries.push(
      `(org_id,'${email}','${hash}','${role}',now(),${role === "resident" ? "resident_stay" : "NULL"})`,
    );
  }
  return { org, entries };
}

async function bundle() {
  const { org, entries } = await credentials();
  const sql = [
    `-- Haven development demo. Run the complete file in the target branch.
 BEGIN;
 SET LOCAL search_path TO public;
 SELECT pg_advisory_xact_lock(482019);
 CREATE TABLE IF NOT EXISTS hmss_migrations(name text PRIMARY KEY,digest text NOT NULL);`,
  ];
  for (const name of (await readdir("migrations"))
    .filter((n) => /^\d+_[a-z_]+\.sql$/.test(n))
    .sort()) {
    const migration = (await readFile("migrations/" + name, "utf8")).replaceAll(
      "\r\n",
      "\n",
    );
    const digest = createHash("sha256").update(migration).digest("hex");
    sql.push(`DO $migration$
 BEGIN
 IF EXISTS(SELECT 1 FROM hmss_migrations WHERE name='${name}' AND digest<>'${digest}') THEN
 RAISE EXCEPTION 'Migration mismatch: ${name}';
 ELSIF NOT EXISTS(SELECT 1 FROM hmss_migrations WHERE name='${name}') THEN
 ${migration}
 INSERT INTO hmss_migrations VALUES ('${name}','${digest}');
 END IF;
 END $migration$;`);
  }
  sql.push(`DO $demo$
 DECLARE
 org_id uuid := '${org}';
 house uuid;
 bedroom uuid;
 resident_stay uuid;
 charge uuid;
 meal uuid;
 today date := (now() AT TIME ZONE 'Asia/Kolkata')::date;
 BEGIN
 IF EXISTS(SELECT 1 FROM organizations WHERE id=org_id AND is_demo) THEN RETURN; END IF;
 IF EXISTS(SELECT 1 FROM organizations WHERE is_demo) THEN
 RAISE EXCEPTION 'A different demo is already present. No accounts changed.'; END IF;
 INSERT INTO organizations(id,name,is_demo) VALUES(org_id,'Maple Grove Hostels',true);
 INSERT INTO properties(organization_id,name) VALUES(org_id,'Maple House') RETURNING id INTO house;
 INSERT INTO rooms(property_id,number,capacity) VALUES(house,'101',2) RETURNING id INTO bedroom;
 INSERT INTO rooms(property_id,number,capacity) VALUES(house,'102',3),(house,'103',1),(house,'201',2);
 INSERT INTO stays(room_id,bed,resident,arrived) VALUES(bedroom,1,'Aarav Sharma',now()-interval '12 days') RETURNING id INTO resident_stay;
 INSERT INTO accounts(organization_id,email,password_hash,role,verified_at,stay_id) VALUES
 ${entries.join(",\n")};
 INSERT INTO dues(stay_id,request_id,description,due_on,amount,paid)
 VALUES(resident_stay,gen_random_uuid(),'Monthly hostel fee',today+5,850000,500000) RETURNING id INTO charge;
 INSERT INTO receipts(request_id,due_id,amount,method,reference)
 VALUES(gen_random_uuid(),charge,500000,'UPI','Demo receipt');
 INSERT INTO tickets(room_id,stay_id,kind,title,details,priority)
 VALUES(bedroom,resident_stay,'Maintenance','Desk lamp needs repair','Reading light by bed 1','Normal');
 INSERT INTO attendance(stay_id,day,status,recorded_by)
 VALUES(resident_stay,today,'Present','warden@haven.example.com');
 INSERT INTO leave_requests(stay_id,starts,ends,reason) VALUES(resident_stay,today+3,today+4,'Family visit');
 INSERT INTO visits(stay_id,guest,purpose,expected) VALUES(resident_stay,'Priya Sharma','Family visit',today);
 INSERT INTO meals(property_id,day,slot,menu) VALUES(house,today,'Lunch','Dal, rice, chapati and salad') RETURNING id INTO meal;
 INSERT INTO meal_choices(meal_id,stay_id,choice) VALUES(meal,resident_stay,'Eating');
 INSERT INTO subscription_preferences(organization_id,cycle,contact) VALUES(org_id,'Monthly','owner@haven.example.com');
 INSERT INTO activity(organization_id,actor,role,action) VALUES(org_id,'admin@haven.example.com','super_admin','Demo workspace initialized');
 END $demo$;
 COMMIT;
 SELECT o.name,a.role,a.email FROM organizations o JOIN accounts a ON a.organization_id=o.id WHERE o.id='${org}' ORDER BY a.role;`);
  return sql.join("\n");
}
async function main() {
  const sql = await bundle();
  await mkdir(directory, { recursive: true });
  await writeFile(directory + "/setup.sql", sql, { mode: 0o600 });
  console.log(
    "Private credentials: DEMO.local.md. Neon SQL: .neon-demo/setup.sql",
  );
  if (process.argv[2] !== "setup") return;
  const client = new pg.Client({
    connectionString: directUrl(),
    connectionTimeoutMillis: 15000,
  });
  try {
    await client.connect();
    const results = await client.query(sql);
    console.log(
      "Demo accounts:",
      results
        .at(-1)
        .rows.map((a) => a.role)
        .join(", "),
    );
    const tables = await client.query(
      "SELECT count(*) FROM pg_tables WHERE schemaname='public'",
    );
    console.log("Tables in public:", tables.rows[0].count);
  } finally {
    await client.end();
  }
}
main().catch((error) => {
  console.error(
    "Demo setup failed:",
    error.code ?? "configuration error",
    error.constraint ?? "",
  );
  process.exitCode = 1;
});
