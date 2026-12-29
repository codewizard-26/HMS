import { sql } from "drizzle-orm";
import { db } from "../lib/db.js";
import type { LeaveInput } from "../schemas/attendance.js";
import { localDay as today } from "../db/schema.js";

export async function register(org: string, stayId: string | null) {
  const scope = sql`FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id`;
  const filter = sql`WHERE p.organization_id=${org} AND (${stayId}::uuid IS NULL OR s.id=${stayId}) AND s.departed IS NULL`;

  const roll = await db().execute(sql`
 SELECT s.id,s.resident,p.name AS property,r.number,s.bed,a.status,l.day IS NOT NULL AS "onLeave"
 ${scope}
 LEFT JOIN attendance a ON a.stay_id=s.id AND a.day=${today}
 LEFT JOIN leave_days l ON l.stay_id=s.id AND l.day=${today}
 ${filter} ORDER BY p.name,r.number,s.bed`);
  const leave = await db().execute(sql`
 SELECT q.id,s.resident,p.name AS property,r.number,s.bed,q.starts::text,q.ends::text,q.reason,q.decision
 ${scope} JOIN leave_requests q ON q.stay_id=s.id
 ${filter} ORDER BY (q.decision='Pending') DESC,q.created_at DESC`);
  const history = await db().execute(sql`
 SELECT s.resident,p.name AS property,r.number,s.bed,a.day::text,a.status
 ${scope} JOIN attendance a ON a.stay_id=s.id
 ${filter} AND a.day<${today} ORDER BY a.day DESC,s.resident LIMIT 100`);
  return { roll: roll.rows, leave: leave.rows, history: history.rows };
}
export async function markToday(
  org: string,
  email: string,
  stayId: string,
  status: string,
) {
  const result = await db().execute(sql`
 INSERT INTO attendance(stay_id,status,recorded_by)
 SELECT s.id,${status},${email} FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=${org} AND s.id=${stayId} AND s.departed IS NULL
 ON CONFLICT(stay_id,day) DO UPDATE SET status=EXCLUDED.status,recorded_by=EXCLUDED.recorded_by,recorded_at=now()
 RETURNING status`);
  return result.rows[0];
}
export async function applyLeave(stayId: string, input: LeaveInput) {
  const result = await db().execute(sql`
 INSERT INTO leave_requests(stay_id,starts,ends,reason)
 SELECT s.id,${input.starts}::date,${input.ends}::date,${input.reason} FROM stays s
 WHERE s.id=${stayId} AND s.departed IS NULL AND ${input.starts}::date>=${today}
 AND NOT EXISTS(SELECT 1 FROM leave_requests WHERE stay_id=${stayId} AND decision<>'Declined'
 AND ends >= ${input.starts} AND starts <= ${input.ends}) RETURNING id`);
  return result.rows[0];
}
export async function decide(
  org: string,
  email: string,
  id: string,
  decision: string,
) {
  // Reserving each approved day prevents concurrent approvals from overlapping.
  const result = await db().execute(sql`
 WITH reviewed AS (
 UPDATE leave_requests q SET decision=${decision},reviewed_by=${email}
 FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE q.id=${id} AND q.stay_id=s.id AND p.organization_id=${org} AND s.departed IS NULL
 AND q.decision='Pending' AND (q.ends>=${today} OR ${decision}='Declined')
 RETURNING q.*
 ), reserved AS (
 INSERT INTO leave_days(stay_id,day,request_id)
 SELECT stay_id,starts+n,id FROM reviewed CROSS JOIN LATERAL generate_series(0,ends-starts) n
 WHERE decision='Approved'
 )
 SELECT id FROM reviewed`);
  return result.rows[0];
}
