import { z } from "zod";
export const visit = z.object({
  stayId: z.uuid().optional(),
  guest: z.string().trim().min(1).max(80),
  purpose: z.string().trim().min(1).max(160),
  expected: z.iso.date(),
});
export const change = z.object({
  id: z.uuid(),
  state: z.enum(["Approved", "Declined", "Inside", "Left"]),
});
export type VisitInput = z.infer<typeof visit>;
export type VisitChange = z.infer<typeof change>;
