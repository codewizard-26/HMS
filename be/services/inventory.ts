import { db } from "../lib/db.js";
import type { RoomInput } from "../schemas/inventory.js";
export async function inventory(org: string) {
  const properties = await db().query(
    "SELECT id,name FROM properties WHERE organization_id=$1 ORDER BY name",
    [org],
  );
  const rooms = await db().query(
    `
 SELECT r.id,r.number,r.capacity,p.name AS property,
 (SELECT count(*)::int FROM stays WHERE room_id=r.id AND departed IS NULL) AS occupied FROM rooms r
 JOIN properties p ON r.property_id=p.id
 WHERE p.organization_id=$1 ORDER BY p.name,r.number`,
    [org],
  );
  return { properties: properties.rows, rooms: rooms.rows };
}
export async function addProperty(org: string, name: string) {
  const result = await db().query(
    "INSERT INTO properties(organization_id,name) VALUES ($1,$2) RETURNING id",
    [org, name],
  );
  return result.rows[0];
}
export async function addRoom(org: string, input: RoomInput) {
  const result = await db().query(
    `
 INSERT INTO rooms(property_id,number,capacity)
 SELECT id,$3,$4 FROM properties WHERE id=$2 AND organization_id=$1 RETURNING id`,
    [org, input.propertyId, input.number, input.capacity],
  );
  return result.rows[0];
}
