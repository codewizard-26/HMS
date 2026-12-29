import { stays, properties, rooms, tickets, updates } from "../db/schema.js";
import { and, eq, desc, isNull, sql } from "drizzle-orm";
import { db } from "../lib/db.js";
import { listDues } from "./dues.js";

export async function portal(org: string, stayId: string) {
  const [stay] = await db()
    .select({
      resident: stays.resident,
      bed: stays.bed,
      arrived: stays.arrived,
      number: rooms.number,
      property: properties.name,
    })
    .from(stays)
    .innerJoin(rooms, eq(rooms.id, stays.roomId))
    .innerJoin(properties, eq(properties.id, rooms.propertyId))
    .where(
      and(
        eq(properties.organizationId, org),
        eq(stays.id, stayId),
        isNull(stays.departed),
      ),
    );
  if (!stay) return null;
  const dues = await listDues(org, stayId);
  const complaints = await db()
    .select({
      id: tickets.id,
      title: tickets.title,
      status: sql<string>`coalesce(${updates.status},'Open')`,
    })
    .from(tickets)
    .leftJoin(
      updates,
      and(
        eq(updates.ticketId, tickets.id),
        eq(updates.version, tickets.version),
      ),
    )
    .where(eq(tickets.stayId, stayId))
    .orderBy(desc(tickets.createdAt));
  return { stay, dues, tickets: complaints };
}
export async function complain(
  org: string,
  stayId: string,
  title: string,
  details: string,
) {
  const { rows } = await db().execute(sql`
 INSERT INTO tickets(room_id,stay_id,kind,title,details,priority)
 SELECT s.room_id,s.id,'Complaint',${title},${details},'Normal'
 FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=${org} AND s.id=${stayId} AND s.departed IS NULL RETURNING id`);
  return rows[0];
}
