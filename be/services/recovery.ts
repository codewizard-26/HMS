import { sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { db } from "../lib/db.js";
import type { Mailer, Purpose } from "../lib/mail.js";
import type { Confirmation } from "../schemas/recovery.js";
import { digest, hashPassword } from "./auth.js";

export async function issueCode(email: string, purpose: Purpose, send: Mailer) {
  const code = randomBytes(16).toString("hex");
  const result = await db().execute(sql`
 INSERT INTO account_codes(account_id,purpose,code_hash)
 SELECT a.id,${purpose},${digest(code)} FROM accounts a
 WHERE a.email=${email} AND a.enabled AND a.role <> 'super_admin'
 AND EXISTS (SELECT 1 FROM organizations WHERE id=a.organization_id AND NOT is_demo AND suspended_at IS NULL)
 AND (a.stay_id IS NULL OR EXISTS(SELECT 1 FROM stays WHERE id=a.stay_id AND departed IS NULL))
 AND (${purpose}='reset' OR a.verified_at IS NULL)
 ON CONFLICT(account_id,purpose) DO UPDATE
 SET code_hash=excluded.code_hash,issued_at=now(),expires_at=excluded.expires_at
 WHERE account_codes.issued_at<=now()-interval '1 minute'
 RETURNING account_id`);
  if (!result.rows.length) return;
  await send(email, purpose, code);
}
export async function confirm(input: Confirmation) {
  const password =
    input.purpose === "reset" ? await hashPassword(input.password) : null;
  // Consuming the code, changing credentials and revoking sessions are one statement.
  const { rows } = await db().execute(sql`
 WITH used AS (
 DELETE FROM account_codes c USING accounts a
 WHERE c.account_id=a.id AND a.email=${input.email} AND a.enabled AND a.role <> 'super_admin'
 AND EXISTS (SELECT 1 FROM organizations WHERE id=a.organization_id AND NOT is_demo AND suspended_at IS NULL)
 AND c.purpose=${input.purpose}
 AND c.code_hash=${digest(input.code)} AND c.expires_at>now() RETURNING c.account_id
 ), changed AS (
 UPDATE accounts a SET password_only=false,verified_at=COALESCE(verified_at,now()),password_hash=COALESCE(${password},password_hash)
 FROM used WHERE a.id=used.account_id RETURNING a.id,a.organization_id,a.email,a.role
 ), revoked AS (
 DELETE FROM sessions WHERE account_id IN (SELECT id FROM changed)
 ), expired AS (
 DELETE FROM account_codes WHERE account_id IN (SELECT id FROM changed) AND purpose<>${input.purpose}
 )
 INSERT INTO activity(organization_id,actor,role,action,subject)
 SELECT organization_id,email,role,CASE WHEN ${input.purpose}='reset' THEN 'Password reset' ELSE 'Email verified' END,id
 FROM changed RETURNING id`);
  return rows.length === 1;
}
