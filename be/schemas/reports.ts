import { z } from "zod";
export const period = z.object({
  days: z.enum(["7", "30", "90"]).default("30"),
  before: z
    .string()
    .regex(/^[1-9]\d{0,17}$/)
    .optional(),
});
