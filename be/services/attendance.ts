import { sql } from "drizzle-orm";
import { db } from "../lib/db.js";
import type { LeaveInput } from "../schemas/attendance.js";
import { localDay as today } from "../db/schema.js";
import { sessionQuery } from "./auth.js";

// Compute the roll and recent history from the same snapshot of approved days.
// No midnight job is needed. Dates and arrival boundaries use India time.
export async function register(token: string, verified: boolean) {
  const { rows } = await db().execute(sql`
    WITH viewer AS (${sessionQuery(token, verified)}),
    scope AS (
      SELECT s.id,s.resident,p.name AS property,r.number,s.bed,
             (s.arrived AT TIME ZONE 'Asia/Kolkata')::date AS first_day
      FROM viewer v JOIN properties p ON p.organization_id=v.org
      JOIN rooms r ON r.property_id=p.id JOIN stays s ON s.room_id=r.id
      WHERE v.role IN ('owner','warden','resident') AND s.departed IS NULL
        AND (v.role <> 'resident' OR s.id=v.stay_id)
    ), roll AS (
      SELECT s.id,s.resident,s.property,s.number,s.bed,
        CASE WHEN l.day IS NULL THEN 'Present' ELSE 'Absent' END AS status
      FROM scope s LEFT JOIN leave_days l ON l.stay_id=s.id AND l.day=${today}
      ORDER BY s.property,s.number,s.bed
    ), requests AS (
      SELECT q.id,s.resident,s.property,s.number,s.bed,q.starts,q.ends,q.reason,q.decision
      FROM scope s JOIN leave_requests q ON q.stay_id=s.id
      ORDER BY (q.decision='Pending') DESC,q.created_at DESC
    ), recent AS (
      SELECT s.id,s.resident,s.property,s.number,s.bed,${today}-days.n AS day
      FROM scope s CROSS JOIN generate_series(1,30) AS days(n)
      WHERE ${today}-days.n >= s.first_day
      ORDER BY day DESC,s.resident,s.id LIMIT 100
    ), history AS (
      SELECT r.*,CASE WHEN l.day IS NULL THEN 'Present' ELSE 'Absent' END AS status
      FROM recent r LEFT JOIN leave_days l ON l.stay_id=r.id AND l.day=r.day
      ORDER BY r.day DESC,r.resident,r.id
    )
    SELECT v.name,v.role,${today}::text AS day,
      COALESCE((SELECT json_agg(roll) FROM roll),'[]') AS roll,
      COALESCE((SELECT json_agg(requests) FROM requests),'[]') AS leave,
      COALESCE((SELECT json_agg(history) FROM history),'[]') AS history
    FROM viewer v WHERE v.role IN ('owner','warden','resident')
  `);
  return rows[0];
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
