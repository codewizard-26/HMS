import { randomBytes } from "node:crypto";
import { organizations, invites, activity } from "../db/schema.js";
import { platformAdmin } from "../db/scope.js";
import { sql } from "drizzle-orm";
import { db } from "../lib/db.js";
import { digest, sessionQuery } from "./auth.js";
import type { Directory, Operation, Onboarding } from "../schemas/platform.js";

const pageSize = 12;
// One authorized snapshot. Only the selected organization's page includes emails.
export async function overview(
  token: string,
  verified: boolean,
  { org, q, page }: Directory,
) {
  const { rows } = await db().execute(sql`
WITH viewer AS (${sessionQuery(token, verified)}),
admin AS (SELECT * FROM viewer WHERE role='super_admin'),
directory AS (
 SELECT o.id,o.name,(SELECT email FROM staff_invites WHERE organization_id=o.id AND role='owner') AS "pendingOwner",o.suspended_at IS NOT NULL AS suspended,sp.cycle,
 (SELECT count(*) FROM accounts WHERE organization_id=o.id) AS members,
 count(DISTINCT p.id) AS properties, count(r.id) AS rooms,
 coalesce(sum(r.capacity),0) AS beds,coalesce(sum(live.occupied),0) AS occupied
 FROM admin a JOIN organizations o ON a.platform OR o.id=a.org
 LEFT JOIN subscription_preferences sp ON sp.organization_id=o.id
 LEFT JOIN properties p ON p.organization_id=o.id
 LEFT JOIN rooms r ON r.property_id=p.id
 LEFT JOIN LATERAL (SELECT count(*) AS occupied FROM stays WHERE room_id=r.id AND departed IS NULL) live ON true
 GROUP BY o.id,sp.cycle
), selected AS (
 SELECT d.id FROM directory d,admin a ORDER BY (d.id=coalesce(${org ?? null}::uuid,a.org)) DESC,lower(d.name),d.id LIMIT 1
), matches AS (
 SELECT u.id,u.email,u.role,u.enabled,
 s.departed IS NOT NULL AS departed
 FROM accounts u JOIN selected d ON d.id=u.organization_id LEFT JOIN stays s ON s.id=u.stay_id
 WHERE strpos(lower(u.email||' '||replace(u.role,'_',' ')),lower(${q}))>0
), paging AS (
 SELECT count(*)::int AS total,least(${page}::int,greatest(1,ceil(count(*)::numeric/${pageSize})::int)) AS page FROM matches
), members AS (
 SELECT * FROM matches ORDER BY (role='super_admin') DESC,(role='owner') DESC,email
 LIMIT ${pageSize} OFFSET (SELECT (page-1)*${pageSize} FROM paging)
)
SELECT a.email,a.platform,selected.id AS selected,paging.*,${pageSize}::int AS "pageSize",
 (SELECT json_agg(d ORDER BY lower(d.name),d.id) FROM directory d) AS organizations,
 coalesce((SELECT json_agg(m) FROM members m),'[]') AS members
FROM admin a CROSS JOIN selected CROSS JOIN paging`);
  return rows[0];
}

export async function changeAccess(input: Operation) {
  const { org, action } = input;
  if (!("id" in input)) {
    const suspend = action === "suspend";
    const { rows } = await db().execute(sql`
 WITH changed AS (
 UPDATE organizations SET suspended_at=CASE WHEN ${suspend} THEN now() END
 WHERE id=${org} AND (suspended_at IS NULL)=${suspend} RETURNING id
 ), affected AS (
 SELECT a.id FROM accounts a JOIN changed c ON a.organization_id=c.id WHERE ${suspend} AND a.id<>${platformAdmin}
 ), revoked AS (DELETE FROM sessions WHERE account_id IN (SELECT id FROM affected)),
 expired AS (DELETE FROM account_codes WHERE account_id IN (SELECT id FROM affected))
 SELECT id FROM changed`);
    return rows[0];
  }
  const target = sql`id=${input.id} AND organization_id=${org} AND role<>'super_admin'`;
  if (input.action === "delete") {
    // Foreign keys remove sessions and codes. Stays and financial records remain.
    const { rows } = await db().execute(sql`
 WITH removed AS (
 DELETE FROM accounts WHERE ${target} AND role<>'owner' AND email=${input.email} RETURNING id,email
 ), expired AS (DELETE FROM staff_invites WHERE organization_id=${org} AND email IN (SELECT email FROM removed))
 SELECT id FROM removed`);
    return rows[0];
  }
  const enabled = action === "enable";
  const mutation =
    action === "revoke"
      ? sql`SELECT id FROM accounts WHERE ${target} FOR UPDATE`
      : sql`UPDATE accounts SET enabled=${enabled} WHERE ${target} AND role<>'owner' AND enabled<>${enabled} RETURNING id`;
  const { rows } = await db().execute(sql`
 WITH changed AS (${mutation}),
 revoked AS (DELETE FROM sessions WHERE account_id IN (SELECT id FROM changed)),
 expired AS (DELETE FROM account_codes WHERE account_id IN (SELECT id FROM changed))
 SELECT id FROM changed`);
  return rows[0];
}

export async function inviteOwner(input: Onboarding, actor: string) {
  const code = randomBytes(24).toString("hex");
  const tokenHash = digest(code);
  return db().transaction(async (tx) => {
    const email = input.email;
    const existing = await tx.execute(
      sql`SELECT 1 FROM accounts WHERE email=${email}`,
    );
    if (existing.rows.length) return null;
    let org: string;
    if ("org" in input) {
      org = input.org;
      // Update only an unclaimed invitation. Never replace an existing owner.
      const result = await tx.execute(sql`
    UPDATE staff_invites i SET token_hash=${tokenHash},email=${email},expires_at=now()+interval '24 hours'
    FROM organizations o WHERE i.organization_id=o.id AND o.id=${org}
    AND i.role='owner' AND o.suspended_at IS NULL AND NOT o.is_demo
    RETURNING i.id`);
      if (!result.rows.length) return null;
    } else {
      const [created] = await tx
        .insert(organizations)
        .values({ name: input.name })
        .returning({ id: organizations.id });
      org = created.id;
      await tx
        .insert(invites)
        .values({ organizationId: org, email, role: "owner", tokenHash });
    }
    await tx
      .insert(activity)
      .values({
        organizationId: org,
        actor,
        role: "super_admin",
        subject: org,
        action:
          "org" in input ? "Owner invite replaced" : "Organization created",
      });
    return { org, code, email };
  });
}
