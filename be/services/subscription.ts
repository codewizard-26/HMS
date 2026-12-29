import { count, eq, sql } from "drizzle-orm";
import { db } from "../lib/db.js";
import { properties, rooms, subscriptions } from "../db/schema.js";
import type { Preferences } from "../schemas/subscription.js";

function previewRate(cycle: Preferences["cycle"]) {
  const value =
    cycle === "Annual"
      ? process.env.PREVIEW_ANNUAL_PAISE
      : process.env.PREVIEW_MONTHLY_PAISE;
  return value && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}
export async function summary(org: string, email: string) {
  const [saved] = await db()
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.organizationId, org));
  const stock = await db()
    .select({ name: properties.name, rooms: count(rooms.id) })
    .from(properties)
    .leftJoin(rooms, eq(rooms.propertyId, properties.id))
    .where(eq(properties.organizationId, org))
    .groupBy(properties.id)
    .orderBy(properties.name);
  const total = stock.reduce((n, p) => n + p.rooms, 0);
  const cycle = saved?.cycle ?? "Monthly";
  const rate = previewRate(cycle);
  return {
    cycle,
    contact: saved?.contact ?? email,
    properties: stock,
    rooms: total,
    rate,
    estimate: rate === null ? null : total * rate,
    collectionEnabled: false,
  };
}
export async function save(org: string, settings: Preferences) {
  await db()
    .insert(subscriptions)
    .values({ organizationId: org, ...settings })
    .onConflictDoUpdate({
      target: subscriptions.organizationId,
      set: { ...settings, updatedAt: sql`now()` },
    });
  return { ok: true };
}
