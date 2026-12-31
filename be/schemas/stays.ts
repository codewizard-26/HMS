import { credentials } from "./auth.js";
import { z } from "zod";
export const arrival = z.object({
  email: credentials.shape.email.or(z.literal("")).optional(),
  roomId: z.uuid(),
  resident: z.string().trim().min(1).max(100),
});
export const departure = z.object({ id: z.uuid() });

export const residentInvite = credentials
  .pick({ email: true })
  .extend({ stayId: z.uuid() });
