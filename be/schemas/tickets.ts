import { z } from "zod";
export const ticket = z.object({
  roomId: z.uuid(),
  stayId: z.union([z.uuid(), z.literal("")]).optional(),
  kind: z.enum(["Complaint", "Maintenance"]),
  title: z.string().trim().min(1).max(120),
  details: z.string().trim().max(1500).default(""),
  priority: z.enum(["Normal", "High", "Urgent"]),
});
export const update = z.object({
  id: z.uuid(),
  version: z.coerce.number().int().nonnegative().max(2147483646),
  status: z.enum(["Open", "In progress", "Resolved"]),
  assignee: z.string().trim().max(80),
  note: z.string().trim().min(1).max(1000),
});
export type TicketInput = z.infer<typeof ticket>;
export type UpdateInput = z.infer<typeof update>;
