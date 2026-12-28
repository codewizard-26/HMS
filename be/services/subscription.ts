import { db } from "../lib/db.js";
import type { Preferences } from "../schemas/subscription.js";

function previewRate(cycle: Preferences["cycle"]) {
  const value =
    cycle === "Annual"
      ? process.env.PREVIEW_ANNUAL_PAISE
      : process.env.PREVIEW_MONTHLY_PAISE;
  return value && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}
export async function summary(org: string, email: string) {
  const {
    rows: [saved],
  } = await db().query<Preferences>(
    "SELECT cycle,contact FROM subscription_preferences WHERE organization_id=$1",
    [org],
  );
  const { rows: properties } = await db().query<{
    name: string;
    rooms: number;
  }>(
    `
 SELECT p.name,count(r.id)::integer AS rooms FROM properties p
 LEFT JOIN rooms r ON r.property_id=p.id WHERE p.organization_id=$1
 GROUP BY p.id,p.name ORDER BY p.name`,
    [org],
  );
  const rooms = properties.reduce((n, p) => n + p.rooms, 0);
  const cycle = saved?.cycle ?? "Monthly";
  const rate = previewRate(cycle);
  return {
    cycle,
    contact: saved?.contact ?? email,
    properties,
    rooms,
    rate,
    estimate: rate === null ? null : rooms * rate,
    collectionEnabled: false,
  };
}
export async function save(org: string, settings: Preferences) {
  await db().query(
    `
 INSERT INTO subscription_preferences (organization_id,cycle,contact) VALUES ($1,$2,$3)
 ON CONFLICT (organization_id) DO UPDATE SET cycle=EXCLUDED.cycle,contact=EXCLUDED.contact,updated_at=now()`,
    [org, settings.cycle, settings.contact],
  );
  return { ok: true };
}
