import { randomBytes } from "node:crypto";
import { db } from "../lib/db.js";
import { digest, hashPassword } from "./auth.js";

export async function roster(org: string) {
  const members = await db().query(
    "SELECT id,email,role,enabled FROM accounts WHERE organization_id=$1 AND role NOT IN ('owner','super_admin') AND (stay_id IS NULL OR EXISTS(SELECT 1 FROM stays WHERE id=accounts.stay_id AND departed IS NULL)) ORDER BY email",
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
  role: "warden" | "accountant" | "resident",
  stayId?: string,
) {
  const code = randomBytes(24).toString("hex");
  const result = await db().query(
    `
 INSERT INTO staff_invites(organization_id,email,role,token_hash,stay_id)
 SELECT $1,$2,$3,$4,$5 WHERE NOT EXISTS(SELECT 1 FROM accounts WHERE email=$2 OR stay_id=$5) AND ($5::uuid IS NULL OR EXISTS (SELECT 1 FROM stays s JOIN rooms r ON s.room_id=r.id JOIN properties p ON r.property_id=p.id WHERE s.id=$5 AND s.departed IS NULL AND p.organization_id=$1))
 ON CONFLICT (organization_id,email) DO UPDATE
 SET id=gen_random_uuid(),stay_id=EXCLUDED.stay_id,token_hash=EXCLUDED.token_hash,expires_at=EXCLUDED.expires_at,role=EXCLUDED.role
 RETURNING id`,
    [org, email, role, digest(code), stayId ?? null],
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
 DELETE FROM staff_invites WHERE email=$1 AND token_hash=$2 AND expires_at>now() AND (stay_id IS NULL OR EXISTS(SELECT 1 FROM stays WHERE id=staff_invites.stay_id AND departed IS NULL))
 RETURNING organization_id,email,role,stay_id
 )
 INSERT INTO accounts(organization_id,email,role,password_hash,stay_id)
 SELECT organization_id,email,role,$3,stay_id FROM claimed RETURNING id`,
    [email, digest(code), hash],
  );
  return result.rows[0];
}

export async function setAccess(org: string, id: string, enabled: boolean) {
  const result = await db().query(
    `
 WITH changed AS (
 UPDATE accounts SET enabled=$3 WHERE organization_id=$1 AND id=$2 AND role NOT IN ('owner','super_admin')
 AND enabled <> $3 RETURNING id
 ), revoked AS (DELETE FROM sessions WHERE account_id IN (SELECT id FROM changed))
 SELECT id FROM changed`,
    [org, id, enabled],
  );
  return result.rows[0];
}
