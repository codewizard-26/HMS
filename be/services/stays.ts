import { and, eq, isNull, desc, sql } from "drizzle-orm";
import { db } from "../lib/db.js";
import { stays, properties, rooms } from "../db/schema.js";
export async function listStays(org: string, activeOnly: boolean) {
  return db()
    .select({
      id: stays.id,
      roomId: stays.roomId,
      bed: stays.bed,
      resident: stays.resident,
      arrived: stays.arrived,
      departed: stays.departed,
      number: rooms.number,
      property: properties.name,
    })
    .from(stays)
    .innerJoin(rooms, eq(rooms.id, stays.roomId))
    .innerJoin(properties, eq(properties.id, rooms.propertyId))
    .where(
      and(
        eq(properties.organizationId, org),
        activeOnly ? isNull(stays.departed) : undefined,
      ),
    )
    .orderBy(desc(stays.arrived));
}
export async function checkIn(org: string, roomId: string, resident: string) {
  // The partial unique index resolves concurrent requests for the same vacancy.
  const result = await db().execute(sql`
 INSERT INTO stays(room_id,bed,resident)
 SELECT r.id,slot,${resident} FROM rooms r JOIN properties p ON p.id=r.property_id
 CROSS JOIN LATERAL generate_series(1,r.capacity) AS slot
 WHERE r.id=${roomId} AND p.organization_id=${org}
 AND NOT EXISTS (SELECT 1 FROM stays WHERE room_id=r.id AND bed=slot AND departed IS NULL)
 ORDER BY slot LIMIT 1 RETURNING id,bed`);
  return result.rows[0];
}
export async function checkOut(org: string, id: string) {
  const result = await db().execute(sql`
 UPDATE stays s SET departed=now() FROM rooms r JOIN properties p ON p.id=r.property_id
 WHERE s.room_id=r.id AND s.id=${id} AND p.organization_id=${org} AND s.departed IS NULL
 RETURNING s.id`);
  return result.rows[0];
}
