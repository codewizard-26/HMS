import { db } from "../lib/db.js";
import type { MealInput } from "../schemas/mess.js";
const today = "(now() AT TIME ZONE 'Asia/Kolkata')::date";

export async function menus(org: string, stayId: string | null) {
  const result = await db().query(
    `
 SELECT m.id,m.day::text,m.slot,m.menu,p.name AS property,p.id AS "propertyId",
 COALESCE((
 SELECT json_agg(json_build_object('stayId',s.id,'choice',c.choice))
 FROM meal_choices c JOIN stays s ON s.id=c.stay_id
 WHERE c.meal_id=m.id AND ($2::uuid IS NULL OR s.id=$2)
 AND (s.departed IS NULL OR c.choice='Served')
 ),'[]') AS choices
 FROM meals m JOIN properties p ON p.id=m.property_id
 WHERE p.organization_id=$1 AND m.day>=${today}-7 AND ($2::uuid IS NULL OR EXISTS(
 SELECT 1 FROM stays s JOIN rooms r ON r.id=s.room_id
 WHERE s.id=$2 AND r.property_id=p.id AND s.departed IS NULL AND m.day >= (s.arrived AT TIME ZONE 'Asia/Kolkata')::date))
 ORDER BY (m.day<${today}),m.day,p.name,CASE m.slot WHEN 'Breakfast' THEN 1 WHEN 'Lunch' THEN 2 ELSE 3 END`,
    [org, stayId],
  );
  return result.rows;
}

export async function publish(org: string, meal: MealInput) {
  const result = await db().query(
    `
 INSERT INTO meals(property_id,day,slot,menu)
 SELECT id,$3::date,$4,$5 FROM properties WHERE id=$2 AND organization_id=$1 AND $3::date>=${today}
 ON CONFLICT(property_id,day,slot) DO UPDATE SET menu=EXCLUDED.menu
 RETURNING id`,
    [org, meal.propertyId, meal.day, meal.slot, meal.menu],
  );
  return result.rows[0];
}

export async function choose(
  org: string,
  stayId: string,
  mealId: string,
  choice: "Eating" | "Skipping" | "Served",
) {
  const result = await db().query(
    `
 INSERT INTO meal_choices(meal_id,stay_id,choice)
 SELECT m.id,s.id,$4 FROM meals m JOIN properties p ON p.id=m.property_id
 JOIN rooms r ON r.property_id=p.id JOIN stays s ON s.room_id=r.id
 WHERE p.organization_id=$1 AND s.id=$2 AND m.id=$3 AND s.departed IS NULL
 AND m.day>=${today} AND ($4<>'Served' OR m.day=${today})
 ON CONFLICT(meal_id,stay_id) DO UPDATE SET choice=EXCLUDED.choice,changed_at=now()
 WHERE meal_choices.choice<>'Served'
 RETURNING choice`,
    [org, stayId, mealId, choice],
  );
  return result.rows[0];
}
