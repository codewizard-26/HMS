import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { db } from "../lib/db.js";

const derive = promisify(scrypt);
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = (await derive(password, salt, 64)) as Buffer;
  return salt + ":" + key.toString("hex");
}
export async function register(name: string, email: string, password: string) {
  const hash = await hashPassword(password);
  const { rows } = await db().query<{ id: string }>(
    `
 WITH org AS (INSERT INTO organizations(name) VALUES ($1) RETURNING id)
 INSERT INTO accounts(organization_id,email,password_hash,role)
 SELECT id,$2,$3,'owner' FROM org RETURNING id`,
    [name, email, hash],
  );
  return rows[0].id;
}

export async function authenticate(email: string, password: string) {
  const {
    rows: [user],
  } = await db().query(
    "SELECT id,password_hash,verified_at FROM accounts WHERE email=$1 AND enabled AND (stay_id IS NULL OR EXISTS(SELECT 1 FROM stays WHERE id=accounts.stay_id AND departed IS NULL))",
    [email],
  );
  const [salt, hash] = user?.password_hash.split(":") ?? ["missing", ""];
  const key = (await derive(password, salt, 64)) as Buffer;
  return user && timingSafeEqual(key, Buffer.from(hash, "hex"))
    ? { id: user.id as string, verified: Boolean(user.verified_at) }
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
export async function currentUser(token: string, verifiedOnly = false) {
  if (!token) return null;
  const { rows } = await db().query<{
    org: string;
    role: "owner" | "warden" | "accountant" | "resident" | "super_admin";
    stayId: string | null;
    name: string;
    email: string;
  }>(
    `
 SELECT o.id org,o.name,a.email,a.role,a.stay_id AS "stayId" FROM sessions s
 JOIN accounts a ON a.id=s.account_id JOIN organizations o ON o.id=a.organization_id
 WHERE (NOT $2::boolean OR a.verified_at IS NOT NULL) AND (a.stay_id IS NULL OR EXISTS(SELECT 1 FROM stays WHERE id=a.stay_id AND departed IS NULL)) AND a.enabled AND token_hash=$1 AND expires_at>now()`,
    [digest(token), verifiedOnly],
  );
  return rows[0] ?? null;
}

export async function endSession(token: string) {
  if (token)
    await db().query("DELETE FROM sessions WHERE token_hash=$1", [
      digest(token),
    ]);
}
