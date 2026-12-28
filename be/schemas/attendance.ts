import { z } from "zod";
export const mark = z.object({
  stayId: z.uuid(),
  status: z.enum(["Present", "Absent"]),
});
export const leave = z
  .object({
    starts: z.iso.date(),
    ends: z.iso.date(),
    reason: z.string().trim().min(1).max(400),
  })
  .refine(
    (v) =>
      v.ends >= v.starts &&
      Date.parse(v.ends) - Date.parse(v.starts) < 90 * 86400000,
  );
export const review = z.object({
  id: z.uuid(),
  decision: z.enum(["Approved", "Declined"]),
});
export type LeaveInput = z.infer<typeof leave>;
