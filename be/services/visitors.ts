import { db } from "../lib/db.js";
import type { VisitInput, VisitChange } from "../schemas/visitors.js";
const today = "(now() AT TIME ZONE 'Asia/Kolkata')::date";
export async function visits(org: string, stayId: string | null) {
  const result = await db().query(
    `
 SELECT v.id,v.guest,v.purpose,v.expected::text,v.state,v.entered_at AS "enteredAt",v.exited_at AS "exitedAt",
 s.resident,r.number,p.name AS property,s.departed IS NOT NULL AS departed
 FROM visits v JOIN stays s ON s.id=v.stay_id JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=$1 AND ($2::uuid IS NULL OR s.id=$2)
 ORDER BY (v.state='Inside') DESC,(v.expected=${today}) DESC,v.created_at DESC`,
    [org, stayId],
  );
  return result.rows;
}
export async function register(org: string, stayId: string, input: VisitInput) {
  const result = await db().query(
    `
 INSERT INTO visits(stay_id,guest,purpose,expected)
 SELECT s.id,$3,$4,$5::date FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=$1 AND s.id=$2 AND s.departed IS NULL AND $5::date>=${today}
 RETURNING id`,
    [org, stayId, input.guest, input.purpose, input.expected],
  );
  return result.rows[0];
}
export async function transition(
  org: string,
  email: string,
  { id, state }: VisitChange,
) {
  const result = await db().query(
    `
 UPDATE visits v SET state=$3,
 reviewed_by=CASE WHEN $3 IN ('Approved','Declined') THEN $4 ELSE reviewed_by END,
 entered_at=CASE WHEN $3='Inside' THEN now() ELSE entered_at END,
 exited_at=CASE WHEN $3='Left' THEN now() ELSE exited_at END
 FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=$1 AND v.stay_id=s.id AND v.id=$2 AND (
 (v.state='Pending' AND $3='Approved' AND s.departed IS NULL AND v.expected>=${today}) OR
 (v.state IN ('Pending','Approved') AND $3='Declined') OR
 (v.state='Approved' AND $3='Inside' AND s.departed IS NULL AND v.expected=${today}) OR
 (v.state='Inside' AND $3='Left'))
 RETURNING v.state`,
    [org, id, state, email],
  );
  return result.rows[0];
}
