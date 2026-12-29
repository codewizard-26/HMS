import { sql } from "drizzle-orm";
import { db } from "../lib/db.js";
export async function overview(org: string) {
  const { rows } = await db().execute(sql`
 SELECT o.name, o.created_at AS "createdAt",
 (SELECT count(*)::int FROM properties WHERE organization_id=o.id) AS properties,
 (SELECT count(*)::int FROM rooms r JOIN properties p ON p.id=r.property_id WHERE p.organization_id=o.id) AS rooms,
 (SELECT count(*)::int FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id WHERE p.organization_id=o.id AND s.departed IS NULL) AS residents,
 (SELECT json_agg(json_build_object('role',role,'enabled',enabled) ORDER BY role) FROM accounts WHERE organization_id=o.id) AS accounts,
 COALESCE(pref.cycle,'Monthly') AS cycle
 FROM organizations o LEFT JOIN subscription_preferences pref ON pref.organization_id=o.id
 WHERE o.id=${org} AND o.is_demo`);
  return rows;
}
