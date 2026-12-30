import { and, eq, ne, isNull, or, exists } from "drizzle-orm";
import { db } from "../lib/db.js";
import { accounts, stays, rooms, properties, organizations } from "./schema.js";

export function activeAccount() {
  return and(
    eq(accounts.enabled, true),
    ne(accounts.role, "super_admin"),
    eq(organizations.isDemo, false),
    currentStay(),
  );
}
export function currentStay() {
  return or(
    isNull(accounts.stayId),
    exists(
      db()
        .select({ id: stays.id })
        .from(stays)
        .innerJoin(rooms, eq(rooms.id, stays.roomId))
        .innerJoin(properties, eq(properties.id, rooms.propertyId))
        .where(
          and(
            eq(stays.id, accounts.stayId),
            eq(properties.organizationId, accounts.organizationId),
            isNull(stays.departed),
          ),
        ),
    ),
  );
}
