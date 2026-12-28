import { z } from "zod";
export const property = z.object({ name: z.string().trim().min(1).max(80) });
export const room = z.object({
  propertyId: z.uuid(),
  number: z.string().trim().min(1).max(20),
  capacity: z.coerce.number().int().min(1).max(100),
});
export type RoomInput = z.infer<typeof room>;
