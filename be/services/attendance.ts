import { db } from "../lib/db.js";
import type { LeaveInput } from "../schemas/attendance.js";
const today = "(now() AT TIME ZONE 'Asia/Kolkata')::date";

export async function register(org: string, stayId: string | null) {
  const scope = `FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id`;
  const filter = `WHERE p.organization_id=$1 AND ($2::uuid IS NULL OR s.id=$2) AND s.departed IS NULL`;
  const params = [org, stayId];
  const roll = await db().query(
    `
 SELECT s.id,s.resident,p.name AS property,r.number,s.bed,a.status,l.day IS NOT NULL AS "onLeave"
 ${scope}
 LEFT JOIN attendance a ON a.stay_id=s.id AND a.day=${today}
 LEFT JOIN leave_days l ON l.stay_id=s.id AND l.day=${today}
 ${filter} ORDER BY p.name,r.number,s.bed`,
    params,
  );
  const leave = await db().query(
    `
 SELECT q.id,s.resident,p.name AS property,r.number,s.bed,q.starts::text,q.ends::text,q.reason,q.decision
 ${scope} JOIN leave_requests q ON q.stay_id=s.id
 ${filter} ORDER BY (q.decision='Pending') DESC,q.created_at DESC`,
    params,
  );
  const history = await db().query(
    `
 SELECT s.resident,p.name AS property,r.number,s.bed,a.day::text,a.status
 ${scope} JOIN attendance a ON a.stay_id=s.id
 ${filter} AND a.day<${today} ORDER BY a.day DESC,s.resident LIMIT 100`,
    params,
  );
  return { roll: roll.rows, leave: leave.rows, history: history.rows };
}
export async function markToday(
  org: string,
  email: string,
  stayId: string,
  status: string,
) {
  const result = await db().query(
    `
 INSERT INTO attendance(stay_id,status,recorded_by)
 SELECT s.id,$3,$4 FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=$1 AND s.id=$2 AND s.departed IS NULL
 ON CONFLICT(stay_id,day) DO UPDATE SET status=EXCLUDED.status,recorded_by=EXCLUDED.recorded_by,recorded_at=now()
 RETURNING status`,
    [org, stayId, status, email],
  );
  return result.rows[0];
}
export async function applyLeave(stayId: string, input: LeaveInput) {
  const result = await db().query(
    `
 INSERT INTO leave_requests(stay_id,starts,ends,reason)
 SELECT s.id,$2::date,$3::date,$4 FROM stays s
 WHERE s.id=$1 AND s.departed IS NULL AND $2::date>=${today}
 AND NOT EXISTS(SELECT 1 FROM leave_requests WHERE stay_id=$1 AND decision<>'Declined'
 AND ends >= $2 AND starts <= $3) RETURNING id`,
    [stayId, input.starts, input.ends, input.reason],
  );
  return result.rows[0];
}
export async function decide(
  org: string,
  email: string,
  id: string,
  decision: string,
) {
  // Reserving each approved day prevents concurrent approvals from overlapping.
  const result = await db().query(
    `
 WITH reviewed AS (
 UPDATE leave_requests q SET decision=$3,reviewed_by=$4
 FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE q.id=$2 AND q.stay_id=s.id AND p.organization_id=$1 AND s.departed IS NULL
 AND q.decision='Pending' AND (q.ends>=${today} OR $3='Declined')
 RETURNING q.*
 ), reserved AS (
 INSERT INTO leave_days(stay_id,day,request_id)
 SELECT stay_id,starts+n,id FROM reviewed CROSS JOIN LATERAL generate_series(0,ends-starts) n
 WHERE decision='Approved'
 )
 SELECT id FROM reviewed`,
    [org, id, decision, email],
  );
  return result.rows[0];
}
