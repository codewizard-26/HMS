import { accounts, invites } from "../db/schema.js";
import { currentStay } from "../db/scope.js";
import { and, eq, notInArray, desc, gt, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { db } from "../lib/db.js";
import { digest, hashPassword } from "./auth.js";

export async function roster(org: string) {
  const members = await db()
    .select({
      id: accounts.id,
      email: accounts.email,
      role: accounts.role,
      enabled: accounts.enabled,
    })
    .from(accounts)
    .where(
      and(
        eq(accounts.organizationId, org),
        notInArray(accounts.role, ["owner", "super_admin"]),
        currentStay(),
      ),
    )
    .orderBy(accounts.email);
  const pending = await db()
    .select({
      id: invites.id,
      email: invites.email,
      role: invites.role,
      expiresAt: invites.expiresAt,
    })
    .from(invites)
    .where(
      and(eq(invites.organizationId, org), gt(invites.expiresAt, sql`now()`)),
    )
    .orderBy(desc(invites.expiresAt));
  return { members, pending };
}

export async function invite(
  org: string,
  email: string,
  role: "warden" | "accountant" | "resident",
  stayId?: string,
) {
  const code = randomBytes(24).toString("hex");
  const result = await db().execute(sql`
 INSERT INTO staff_invites(organization_id,email,role,token_hash,stay_id)
 SELECT ${org},${email},${role},${digest(code)},${stayId ?? null} WHERE NOT EXISTS(SELECT 1 FROM accounts WHERE email=${email} OR stay_id=${stayId ?? null}) AND (${stayId ?? null}::uuid IS NULL OR EXISTS (SELECT 1 FROM stays s JOIN rooms r ON s.room_id=r.id JOIN properties p ON r.property_id=p.id WHERE s.id=${stayId ?? null} AND s.departed IS NULL AND p.organization_id=${org}))
 ON CONFLICT (organization_id,email) DO UPDATE
 SET id=gen_random_uuid(),stay_id=EXCLUDED.stay_id,token_hash=EXCLUDED.token_hash,expires_at=EXCLUDED.expires_at,role=EXCLUDED.role
 RETURNING id`);
  return result.rows[0] ? { code } : null;
}

export async function cancel(org: string, id: string) {
  const [cancelled] = await db()
    .delete(invites)
    .where(and(eq(invites.organizationId, org), eq(invites.id, id)))
    .returning({ id: invites.id });
  return cancelled;
}

export async function redeem(
  email: string,
  code: string,
  password: string,
  passwordOnly: boolean,
) {
  const hash = await hashPassword(password);
  const result = await db().execute<{ id: string }>(sql`
 WITH claimed AS (
 DELETE FROM staff_invites WHERE email=${email} AND token_hash=${digest(code)} AND expires_at>now()
 AND EXISTS(SELECT 1 FROM organizations WHERE id=staff_invites.organization_id AND NOT is_demo AND suspended_at IS NULL)
 AND (stay_id IS NULL OR EXISTS(SELECT 1 FROM stays WHERE id=staff_invites.stay_id AND departed IS NULL))
 RETURNING organization_id,email,role,stay_id
 )
 INSERT INTO accounts(organization_id,email,role,password_hash,stay_id,password_only)
 SELECT organization_id,email,role,${hash},stay_id,${passwordOnly} FROM claimed RETURNING id`);
  return result.rows[0];
}

export async function setAccess(org: string, id: string, enabled: boolean) {
  const result = await db().execute(sql`
 WITH changed AS (
 UPDATE accounts SET enabled=${enabled} WHERE organization_id=${org} AND id=${id} AND role NOT IN ('owner','super_admin')
 AND enabled <> ${enabled} RETURNING id
 ), revoked AS (DELETE FROM sessions WHERE account_id IN (SELECT id FROM changed))
 SELECT id FROM changed`);
  return result.rows[0];
}
