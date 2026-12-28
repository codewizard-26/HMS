import { db } from "../lib/db.js";
export async function listStays(org: string, activeOnly: boolean) {
  const result = await db().query(
    `
 SELECT s.id,s.room_id AS "roomId",s.bed,s.resident,s.arrived,s.departed,r.number,p.name AS property
 FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=$1 AND (NOT $2::boolean OR s.departed IS NULL) ORDER BY s.arrived DESC`,
    [org, activeOnly],
  );
  return result.rows;
}
export async function checkIn(org: string, roomId: string, resident: string) {
  // The partial unique index resolves concurrent requests for the same vacancy.
  const result = await db().query(
    `
 INSERT INTO stays(room_id,bed,resident)
 SELECT r.id,slot,$3 FROM rooms r JOIN properties p ON p.id=r.property_id
 CROSS JOIN LATERAL generate_series(1,r.capacity) AS slot
 WHERE r.id=$2 AND p.organization_id=$1
 AND NOT EXISTS (SELECT 1 FROM stays WHERE room_id=r.id AND bed=slot AND departed IS NULL)
 ORDER BY slot LIMIT 1 RETURNING id,bed`,
    [org, roomId, resident],
  );
  return result.rows[0];
}
export async function checkOut(org: string, id: string) {
  const result = await db().query(
    `
 UPDATE stays s SET departed=now() FROM rooms r JOIN properties p ON p.id=r.property_id
 WHERE s.room_id=r.id AND s.id=$2 AND p.organization_id=$1 AND s.departed IS NULL
 RETURNING s.id`,
    [org, id],
  );
  return result.rows[0];
}
