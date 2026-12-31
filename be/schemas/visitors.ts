import { z } from "zod";
export const registerQuery = z.object({
  page: z.coerce.number().int().min(1).max(1000000).default(1),
});
export const visit = z.strictObject({
  guest: z.string().trim().min(1).max(80),
  purpose: z.string().trim().min(1).max(160),
  expected: z.iso.date(),
});
export const change = z.object({
  id: z.uuid(),
  from: z.enum(["Pending", "Approved", "Inside"]),
  state: z.enum(["Approved", "Declined", "Inside", "Left"]),
});
export type VisitInput = z.infer<typeof visit>;
export type VisitChange = z.infer<typeof change>;
