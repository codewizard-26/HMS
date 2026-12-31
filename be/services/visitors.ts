import { sql } from "drizzle-orm";
import { db } from "../lib/db.js";
import type { VisitInput, VisitChange } from "../schemas/visitors.js";
import { localDay as today } from "../db/schema.js";
import { sessionQuery } from "./auth.js";

export async function visits(token: string, verified: boolean, page: number) {
  const { rows } = await db().execute(sql`
 WITH viewer AS (${sessionQuery(token, verified)}),
 permitted AS (SELECT * FROM viewer WHERE role IN ('owner','warden','resident')),
 entries AS (
 SELECT v.id,v.guest,v.purpose,v.expected,v.state,
        v.entered_at AS "enteredAt",v.exited_at AS "exitedAt",
        s.resident,r.number,p.name AS property,
        l.day IS NOT NULL AS "onLeave",
        (v.state='Inside' OR (v.state IN ('Pending','Approved')
         AND v.expected>=${today} AND s.departed IS NULL)) AS current_visit
 FROM permitted a JOIN properties p ON p.organization_id=a.org
 JOIN rooms r ON r.property_id=p.id JOIN stays s ON s.room_id=r.id
 JOIN visits v ON v.stay_id=s.id
 LEFT JOIN leave_days l ON l.stay_id=s.id AND l.day=v.expected
 WHERE a.role<>'resident' OR s.id=a.stay_id
 ), paging AS (
 SELECT greatest(1,ceil(count(*)::numeric/25)::int) AS pages FROM entries WHERE NOT current_visit
 ), recent AS (
 SELECT * FROM entries WHERE NOT current_visit ORDER BY expected DESC,id LIMIT 25 OFFSET (SELECT (least(pages,${page}::int)-1)*25 FROM paging)
 )
 SELECT name,role,pages,least(pages,${page}::int) AS page,${today}::text AS day,
 coalesce((SELECT json_agg(e ORDER BY e.expected,e.guest,e.id) FROM entries e WHERE current_visit),'[]') AS active,
 coalesce((SELECT json_agg(r ORDER BY r.expected DESC,r.id) FROM recent r),'[]') AS history
 FROM permitted CROSS JOIN paging`);
  return rows[0];
}
export async function register(org: string, stayId: string, input: VisitInput) {
  const result = await db().execute(sql`
 INSERT INTO visits(stay_id,guest,purpose,expected)
 SELECT s.id,${input.guest},${input.purpose},${input.expected}::date FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=${org} AND s.id=${stayId} AND s.departed IS NULL AND ${input.expected}::date>=${today}
 AND NOT EXISTS (SELECT 1 FROM leave_days l WHERE l.stay_id=s.id AND l.day=${input.expected}::date)
 RETURNING id`);
  return result.rows[0];
}
export async function transition(
  org: string,
  email: string,
  { id, state, from }: VisitChange,
) {
  const result = await db().execute(sql`
 UPDATE visits v SET state=${state},
 reviewed_by=CASE WHEN ${state} IN ('Approved','Declined') THEN ${email} ELSE reviewed_by END,
 entered_at=CASE WHEN ${state}='Inside' THEN now() ELSE entered_at END,
 exited_at=CASE WHEN ${state}='Left' THEN now() ELSE exited_at END
 FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=${org} AND v.stay_id=s.id AND v.id=${id} AND v.state=${from}
 AND (${state} NOT IN ('Approved','Inside') OR NOT EXISTS (
   SELECT 1 FROM leave_days l WHERE l.stay_id=s.id AND l.day=v.expected
 ))
 AND (
 (v.state='Pending' AND ${state}='Approved' AND s.departed IS NULL AND v.expected>=${today}) OR
 (v.state IN ('Pending','Approved') AND ${state}='Declined' AND s.departed IS NULL AND v.expected>=${today}) OR
 (v.state='Approved' AND ${state}='Inside' AND s.departed IS NULL AND v.expected=${today}) OR
 (v.state='Inside' AND ${state}='Left'))
 RETURNING v.id,v.state`);
  return result.rows[0];
}
