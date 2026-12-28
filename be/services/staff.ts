import { randomBytes } from "node:crypto";
import { db } from "../lib/db.js";
import { digest, hashPassword } from "./auth.js";

export async function roster(org: string) {
  const members = await db().query(
    "SELECT id,email,role,enabled FROM accounts WHERE organization_id=$1 AND role <> 'owner' ORDER BY email",
    [org],
  );
  const pending = await db().query(
    'SELECT id,email,role,expires_at AS "expiresAt" FROM staff_invites WHERE organization_id=$1 AND expires_at>now() ORDER BY expires_at DESC',
    [org],
  );
  return { members: members.rows, pending: pending.rows };
}

export async function invite(
  org: string,
  email: string,
  role: "warden" | "accountant",
) {
  const code = randomBytes(24).toString("hex");
  const result = await db().query(
    `
 INSERT INTO staff_invites(organization_id,email,role,token_hash)
 SELECT $1,$2,$3,$4 WHERE NOT EXISTS(SELECT 1 FROM accounts WHERE email=$2)
 ON CONFLICT (organization_id,email) DO UPDATE
 SET id=gen_random_uuid(),token_hash=EXCLUDED.token_hash,expires_at=EXCLUDED.expires_at,role=EXCLUDED.role
 RETURNING id`,
    [org, email, role, digest(code)],
  );
  return result.rows[0] ? { code } : null;
}

export async function cancel(org: string, id: string) {
  const result = await db().query(
    "DELETE FROM staff_invites WHERE organization_id=$1 AND id=$2 RETURNING id",
    [org, id],
  );
  return result.rows[0];
}

export async function redeem(email: string, code: string, password: string) {
  const hash = await hashPassword(password);
  const result = await db().query(
    `
 WITH claimed AS (
 DELETE FROM staff_invites WHERE email=$1 AND token_hash=$2 AND expires_at>now()
 RETURNING organization_id,email,role
 )
 INSERT INTO accounts(organization_id,email,role,password_hash)
 SELECT organization_id,email,role,$3 FROM claimed RETURNING id`,
    [email, digest(code), hash],
  );
  return result.rows[0];
}

export async function setAccess(org: string, id: string, enabled: boolean) {
  const result = await db().query(
    `
 WITH changed AS (
 UPDATE accounts SET enabled=$3 WHERE organization_id=$1 AND id=$2 AND role <> 'owner'
 AND enabled <> $3 RETURNING id
 ), revoked AS (DELETE FROM sessions WHERE account_id IN (SELECT id FROM changed))
 SELECT id FROM changed`,
    [org, id, enabled],
  );
  return result.rows[0];
}
