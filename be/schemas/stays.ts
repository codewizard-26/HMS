import { z } from "zod";
export const arrival = z.object({
  roomId: z.uuid(),
  resident: z.string().trim().min(1).max(100),
});
export const departure = z.object({ id: z.uuid() });
