import { randomBytes } from "node:crypto";
import { digest } from "./auth.js";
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
  const result = await db().execute<{ id: string; bed: number }>(sql`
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
 WITH departed AS (UPDATE stays s SET departed=now() FROM rooms r JOIN properties p ON p.id=r.property_id
 WHERE s.room_id=r.id AND s.id=${id} AND p.organization_id=${org} AND s.departed IS NULL
 RETURNING s.id), expired AS (DELETE FROM staff_invites WHERE stay_id IN (SELECT id FROM departed)) SELECT id FROM departed`);
  return result.rows[0];
}

// The activity middleware wraps the stay and invitation writes in one transaction.
export async function inviteResident(
  org: string,
  stayId: string,
  email: string,
) {
  const locked = await db().execute(sql`
 SELECT s.id FROM stays s JOIN rooms r ON s.room_id=r.id JOIN properties p ON p.id=r.property_id
 WHERE s.id=${stayId} AND p.organization_id=${org} AND s.departed IS NULL FOR UPDATE OF s`);
  if (!locked.rows.length)
    throw Object.assign(new Error("Inactive stay"), { statusCode: 409 });
  const code = randomBytes(24).toString("hex");
  await db().execute(
    sql`DELETE FROM staff_invites WHERE organization_id=${org} AND stay_id=${stayId} AND role='resident'`,
  );
  const result = await db().execute<{ id: string }>(sql`
 INSERT INTO staff_invites(organization_id,stay_id,email,role,token_hash)
 SELECT ${org},${stayId},${email},'resident',${digest(code)}
 WHERE NOT EXISTS(SELECT 1 FROM accounts WHERE email=${email} OR stay_id=${stayId})
 RETURNING id`);
  if (!result.rows.length)
    throw Object.assign(new Error("Account already linked"), {
      statusCode: 409,
    });
  return { code, email, inviteId: result.rows[0].id };
}
export async function cancelResident(org: string, id: string) {
  const result = await db().execute(
    sql`DELETE FROM staff_invites WHERE organization_id=${org} AND role='resident' AND id=${id} RETURNING id`,
  );
  return result.rows[0];
}
