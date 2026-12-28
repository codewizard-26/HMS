import { z } from "zod";
export const meal = z.object({
  propertyId: z.uuid(),
  day: z.iso.date(),
  slot: z.enum(["Breakfast", "Lunch", "Dinner"]),
  menu: z.string().trim().min(1).max(500),
});
export const preference = z.object({
  mealId: z.uuid(),
  choice: z.enum(["Eating", "Skipping"]),
});
export const serving = z.object({ mealId: z.uuid(), stayId: z.uuid() });
export type MealInput = z.infer<typeof meal>;
