import { sql } from "drizzle-orm";
import { db } from "../lib/db.js";
import type { VisitInput, VisitChange } from "../schemas/visitors.js";
import { localDay as today } from "../db/schema.js";
export async function visits(org: string, stayId: string | null) {
  const result = await db().execute(sql`
 SELECT v.id,v.guest,v.purpose,v.expected::text,v.state,v.entered_at AS "enteredAt",v.exited_at AS "exitedAt",
 s.resident,r.number,p.name AS property,s.departed IS NOT NULL AS departed
 FROM visits v JOIN stays s ON s.id=v.stay_id JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=${org} AND (${stayId}::uuid IS NULL OR s.id=${stayId})
 ORDER BY (v.state='Inside') DESC,(v.expected=${today}) DESC,v.created_at DESC`);
  return result.rows;
}
export async function register(org: string, stayId: string, input: VisitInput) {
  const result = await db().execute(sql`
 INSERT INTO visits(stay_id,guest,purpose,expected)
 SELECT s.id,${input.guest},${input.purpose},${input.expected}::date FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=${org} AND s.id=${stayId} AND s.departed IS NULL AND ${input.expected}::date>=${today}
 RETURNING id`);
  return result.rows[0];
}
export async function transition(
  org: string,
  email: string,
  { id, state }: VisitChange,
) {
  const result = await db().execute(sql`
 UPDATE visits v SET state=${state},
 reviewed_by=CASE WHEN ${state} IN ('Approved','Declined') THEN ${email} ELSE reviewed_by END,
 entered_at=CASE WHEN ${state}='Inside' THEN now() ELSE entered_at END,
 exited_at=CASE WHEN ${state}='Left' THEN now() ELSE exited_at END
 FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=${org} AND v.stay_id=s.id AND v.id=${id} AND (
 (v.state='Pending' AND ${state}='Approved' AND s.departed IS NULL AND v.expected>=${today}) OR
 (v.state IN ('Pending','Approved') AND ${state}='Declined') OR
 (v.state='Approved' AND ${state}='Inside' AND s.departed IS NULL AND v.expected=${today}) OR
 (v.state='Inside' AND ${state}='Left'))
 RETURNING v.state`);
  return result.rows[0];
}
