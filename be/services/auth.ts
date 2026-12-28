import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { db } from "../lib/db.js";

const derive = promisify(scrypt);
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export async function register(name: string, email: string, password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = (await derive(password, salt, 64)) as Buffer;
  const { rows } = await db().query<{ id: string }>(
    `
 WITH org AS (INSERT INTO organizations(name) VALUES ($1) RETURNING id)
 INSERT INTO accounts(organization_id,email,password_hash)
 SELECT id,$2,$3 FROM org RETURNING id`,
    [name, email, salt + ":" + key.toString("hex")],
  );
  return rows[0].id;
}

export async function authenticate(email: string, password: string) {
  const {
    rows: [user],
  } = await db().query("SELECT id,password_hash FROM accounts WHERE email=$1", [
    email,
  ]);
  const [salt, hash] = user?.password_hash.split(":") ?? ["missing", ""];
  const key = (await derive(password, salt, 64)) as Buffer;
  return user && timingSafeEqual(key, Buffer.from(hash, "hex"))
    ? (user.id as string)
    : null;
}

export async function startSession(id: string) {
  const token = randomBytes(32).toString("hex");
  await db().query(
    "INSERT INTO sessions VALUES ($1,$2,now()+interval '7 days')",
    [digest(token), id],
  );
  return token;
}
export async function currentUser(token: string) {
  if (!token) return null;
  const { rows } = await db().query<{
    org: string;
    name: string;
    email: string;
  }>(
    `
 SELECT o.id org,o.name,a.email FROM sessions s
 JOIN accounts a ON a.id=s.account_id JOIN organizations o ON o.id=a.organization_id
 WHERE token_hash=$1 AND expires_at>now()`,
    [digest(token)],
  );
  return rows[0] ?? null;
}

export async function endSession(token: string) {
  if (token)
    await db().query("DELETE FROM sessions WHERE token_hash=$1", [
      digest(token),
    ]);
}
