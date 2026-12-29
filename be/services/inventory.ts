import { and, eq, isNull, count } from "drizzle-orm";
import { db } from "../lib/db.js";
import { properties, rooms, stays } from "../db/schema.js";
import type { RoomInput } from "../schemas/inventory.js";

export async function inventory(org: string) {
  const filter = eq(properties.organizationId, org);
  const locations = await db()
    .select({ id: properties.id, name: properties.name })
    .from(properties)
    .where(filter)
    .orderBy(properties.name);
  const units = await db()
    .select({
      id: rooms.id,
      number: rooms.number,
      capacity: rooms.capacity,
      property: properties.name,
      occupied: count(stays.id),
    })
    .from(rooms)
    .innerJoin(properties, eq(rooms.propertyId, properties.id))
    .leftJoin(stays, and(eq(stays.roomId, rooms.id), isNull(stays.departed)))
    .where(filter)
    .groupBy(rooms.id, properties.name)
    .orderBy(properties.name, rooms.number);
  return { properties: locations, rooms: units };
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
