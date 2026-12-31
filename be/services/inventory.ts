import { and, eq, sql } from "drizzle-orm";
import { db } from "../lib/db.js";
import { properties, rooms, localDay } from "../db/schema.js";
import type { RoomInput } from "../schemas/inventory.js";
import { sessionQuery } from "./auth.js";

// Both reads use the same room counts. Only operations staff can see inventory.
const inventoryQuery = sql`
 locations AS (
 SELECT p.id,p.name FROM viewer v JOIN properties p ON p.organization_id=v.org
 ), units AS (
 SELECT r.id,r.number,r.capacity,p.name AS property,count(s.id) AS occupied
 FROM locations p JOIN rooms r ON r.property_id=p.id
 LEFT JOIN stays s ON s.room_id=r.id AND s.departed IS NULL GROUP BY r.id,p.name
 )`;
const inventoryFields = sql`
 coalesce((SELECT json_agg(p ORDER BY p.name) FROM locations p),'[]') AS properties,
 coalesce((SELECT json_agg(u ORDER BY u.property,u.number) FROM units u),'[]') AS rooms`;

export async function workspace(token: string, verified: boolean) {
  const { rows } = await db().execute(sql`
 WITH authorized AS (${sessionQuery(token, verified)}),viewer AS (SELECT org,role FROM authorized WHERE role IN ('owner','warden')), ${inventoryQuery},
 residents AS (
 SELECT s.id,s.room_id AS "roomId",s.bed,s.resident,s.arrived,s.departed,u.number,u.property,
 a.id AS "accountId",a.enabled,i.id AS "inviteId",coalesce(a.email,i.email) AS email
 FROM units u JOIN stays s ON s.room_id=u.id CROSS JOIN viewer v
 LEFT JOIN accounts a ON v.role='owner' AND a.organization_id=v.org AND s.departed IS NULL AND a.stay_id=s.id
 LEFT JOIN LATERAL (SELECT id,email FROM staff_invites WHERE organization_id=v.org AND stay_id=s.id AND expires_at>now() ORDER BY expires_at DESC LIMIT 1) i
 ON v.role='owner' AND s.departed IS NULL AND a.id IS NULL
 )
 SELECT v.name,v.role, ${inventoryFields},
 (SELECT count(*)::int FROM visits g JOIN residents s ON s.id=g.stay_id
  WHERE s.departed IS NULL AND g.state='Pending' AND g.expected>=${localDay}) AS "pendingVisits",
 (SELECT count(*)::int FROM visits g JOIN residents s ON s.id=g.stay_id
  WHERE g.state='Inside' OR (g.state='Approved' AND g.expected=${localDay} AND s.departed IS NULL)) AS "gateToday",
 (SELECT count(*)::int FROM leave_requests q JOIN residents s ON s.id=q.stay_id
  WHERE s.departed IS NULL AND q.decision='Pending') AS "pendingLeave",
 (SELECT count(*)::int FROM tickets t JOIN units u ON u.id=t.room_id
  LEFT JOIN ticket_updates h ON h.ticket_id=t.id AND h.version=t.version
  WHERE h.status IS DISTINCT FROM 'Resolved') AS "openTickets",
 coalesce((SELECT json_agg(s ORDER BY s.arrived DESC) FROM residents s),'[]') AS stays
 FROM authorized v`);
  return rows[0];
}

export async function inventory(org: string) {
  const { rows } = await db().execute(sql`
 WITH viewer AS (SELECT ${org}::uuid AS org), ${inventoryQuery}
 SELECT ${inventoryFields}`);
  return rows[0];
}
export async function addProperty(org: string, name: string) {
  const [row] = await db()
    .insert(properties)
    .values({ organizationId: org, name })
    .returning({ id: properties.id });
  return row;
}
export async function addRoom(org: string, input: RoomInput) {
  const [property] = await db()
    .select({ id: properties.id })
    .from(properties)
    .where(
      and(
        eq(properties.id, input.propertyId),
        eq(properties.organizationId, org),
      ),
    )
    .for("key share");
  if (!property) return;
  const [row] = await db()
    .insert(rooms)
    .values(input)
    .returning({ id: rooms.id });
  return row;
}
