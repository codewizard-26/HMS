import { activity, localDay } from "../db/schema.js";
import { and, desc, lt, eq, sql } from "drizzle-orm";
import { db } from "../lib/db.js";
export async function summary(org: string, days: number, before?: string) {
  const { rows: properties } = await db().execute(sql`
 WITH stock AS (
 SELECT r.id,r.property_id,r.capacity FROM rooms r JOIN properties p ON p.id=r.property_id WHERE p.organization_id=${org}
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
 WHERE c.property_id=p.id AND t.recorded_at>=(${localDay}-(${days}::int-1))::timestamp AT TIME ZONE 'Asia/Kolkata') AS collected,
 (SELECT count(*)::int FROM tickets t JOIN stock r ON r.id=t.room_id
 LEFT JOIN ticket_updates u ON u.ticket_id=t.id AND u.version=t.version
 WHERE r.property_id=p.id AND u.status IS DISTINCT FROM 'Resolved') AS unresolved
 FROM properties p WHERE p.organization_id=${org} ORDER BY p.name`);
  const events = await db()
    .select({
      id: sql<string>`${activity.id}::text`,
      actor: activity.actor,
      role: activity.role,
      action: activity.action,
      subject: activity.subject,
      occurredAt: activity.occurredAt,
    })
    .from(activity)
    .where(
      and(
        eq(activity.organizationId, org),
        before ? lt(activity.id, BigInt(before)) : undefined,
      ),
    )
    .orderBy(desc(activity.id))
    .limit(26);
  return { properties, events: events.slice(0, 25), more: events.length > 25 };
}
