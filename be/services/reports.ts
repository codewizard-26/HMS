import { db } from "../lib/db.js";
export async function summary(org: string, days: number, before?: string) {
  const { rows: properties } = await db().query(
    `
 WITH stock AS (
 SELECT r.id,r.property_id,r.capacity FROM rooms r JOIN properties p ON p.id=r.property_id WHERE p.organization_id=$1
 ), stays_in_scope AS (
 SELECT s.id,r.property_id,s.departed FROM stays s JOIN stock r ON r.id=s.room_id
 ), charges AS (
 SELECT d.id,d.amount,d.paid,s.property_id FROM dues d JOIN stays_in_scope s ON s.id=d.stay_id
 )
 SELECT p.name,
 (SELECT count(*)::int FROM stock WHERE property_id=p.id) AS rooms,
 (SELECT COALESCE(sum(capacity),0)::int FROM stock WHERE property_id=p.id) AS beds,
 (SELECT count(*)::int FROM stays_in_scope WHERE property_id=p.id AND departed IS NULL) AS occupied,
 (SELECT COALESCE(sum(amount-paid),0)::text FROM charges WHERE property_id=p.id) AS outstanding,
 (SELECT COALESCE(sum(t.amount),0)::text FROM receipts t JOIN charges c ON c.id=t.due_id
 WHERE c.property_id=p.id AND t.recorded_at>=((now() AT TIME ZONE 'Asia/Kolkata')::date-($2::int-1))::timestamp AT TIME ZONE 'Asia/Kolkata') AS collected,
 (SELECT count(*)::int FROM tickets t JOIN stock r ON r.id=t.room_id
 LEFT JOIN ticket_updates u ON u.ticket_id=t.id AND u.version=t.version
 WHERE r.property_id=p.id AND u.status IS DISTINCT FROM 'Resolved') AS unresolved
 FROM properties p WHERE p.organization_id=$1 ORDER BY p.name`,
    [org, days],
  );
  const { rows: events } = await db().query(
    `
 SELECT id::text,actor,role,action,subject,occurred_at AS "occurredAt" FROM activity a
 WHERE organization_id=$1 AND ($2::bigint IS NULL OR a.id<$2)
 ORDER BY a.id DESC LIMIT 26`,
    [org, before ?? null],
  );
  return { properties, events: events.slice(0, 25), more: events.length > 25 };
}
