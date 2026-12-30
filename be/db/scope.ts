import { and, eq, ne, sql, isNull, or, exists } from "drizzle-orm";
import { z } from "zod";
import { db } from "../lib/db.js";
import { accounts, stays, rooms, properties, organizations } from "./schema.js";

// Only explicitly selected, marked organizations may use showcase accounts.
const showcase = z.uuid().safeParse(process.env.SHOWCASE_ORG_ID).data;

export const platformAdmin = z
  .uuid()
  .safeParse(process.env.PLATFORM_ADMIN_ID).data;
export function platformGrant() {
  return platformAdmin
    ? sql<boolean>`(${accounts.id}=${platformAdmin} AND ${accounts.role}='super_admin' AND ${accounts.verifiedAt} IS NOT NULL)`
    : sql<boolean>`false`;
}

export function activeAccount() {
  return and(
    eq(accounts.enabled, true),
    or(isNull(organizations.suspendedAt), platformGrant()),
    or(
      platformGrant(),
      and(ne(accounts.role, "super_admin"), eq(organizations.isDemo, false)),
      showcase
        ? and(eq(organizations.isDemo, true), eq(organizations.id, showcase))
        : undefined,
    ),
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
