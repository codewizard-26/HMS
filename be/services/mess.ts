import { sql } from "drizzle-orm";
import { db } from "../lib/db.js";
import type { MealInput } from "../schemas/mess.js";
import { localDay as today } from "../db/schema.js";

export async function menus(org: string, stayId: string | null) {
  const result = await db().execute(sql`
 SELECT m.id,m.day::text,m.slot,m.menu,p.name AS property,p.id AS "propertyId",
 COALESCE((
 SELECT json_agg(json_build_object('stayId',s.id,'choice',c.choice))
 FROM meal_choices c JOIN stays s ON s.id=c.stay_id
 WHERE c.meal_id=m.id AND (${stayId}::uuid IS NULL OR s.id=${stayId})
 AND (s.departed IS NULL OR c.choice='Served')
 ),'[]') AS choices
 FROM meals m JOIN properties p ON p.id=m.property_id
 WHERE p.organization_id=${org} AND m.day>=${today}-7 AND (${stayId}::uuid IS NULL OR EXISTS(
 SELECT 1 FROM stays s JOIN rooms r ON r.id=s.room_id
 WHERE s.id=${stayId} AND r.property_id=p.id AND s.departed IS NULL AND m.day >= (s.arrived AT TIME ZONE 'Asia/Kolkata')::date))
 ORDER BY (m.day<${today}),m.day,p.name,CASE m.slot WHEN 'Breakfast' THEN 1 WHEN 'Lunch' THEN 2 ELSE 3 END`);
  return result.rows;
}

export async function publish(org: string, meal: MealInput) {
  const result = await db().execute(sql`
 INSERT INTO meals(property_id,day,slot,menu)
 SELECT id,${meal.day}::date,${meal.slot},${meal.menu} FROM properties WHERE id=${meal.propertyId} AND organization_id=${org} AND ${meal.day}::date>=${today}
 ON CONFLICT(property_id,day,slot) DO UPDATE SET menu=EXCLUDED.menu
 RETURNING id`);
  return result.rows[0];
}

export async function choose(
  org: string,
  stayId: string,
  mealId: string,
  choice: "Eating" | "Skipping" | "Served",
) {
  const result = await db().execute(sql`
 INSERT INTO meal_choices(meal_id,stay_id,choice)
 SELECT m.id,s.id,${choice} FROM meals m JOIN properties p ON p.id=m.property_id
 JOIN rooms r ON r.property_id=p.id JOIN stays s ON s.room_id=r.id
 WHERE p.organization_id=${org} AND s.id=${stayId} AND m.id=${mealId} AND s.departed IS NULL
 AND m.day>=${today} AND (${choice}<>'Served' OR m.day=${today})
 ON CONFLICT(meal_id,stay_id) DO UPDATE SET choice=EXCLUDED.choice,changed_at=now()
 WHERE meal_choices.choice<>'Served'
 RETURNING choice`);
  return result.rows[0];
}
