import { z } from "zod";

// Convert the decimal text directly to paise, without floating point rounding.
const amount = z
  .string()
  .trim()
  .regex(/^\d{1,7}(?:\.\d{1,2})?$/)
  .transform((value) => {
    const [rupees, paise = ""] = value.split(".");
    return Number(rupees) * 100 + Number(paise.padEnd(2, "0"));
  })
  .pipe(z.number().int().positive());
export const due = z.object({
  requestId: z.uuid(),
  stayId: z.uuid(),
  description: z.string().trim().min(1).max(100),
  dueOn: z.iso.date().refine((date) => date >= "1900-01-01"),
  amount,
});
export const receipt = z.object({
  requestId: z.uuid(),
  dueId: z.uuid(),
  amount,
  method: z.enum(["Cash", "UPI", "Bank transfer"]),
  reference: z.string().trim().max(100).default(""),
});
export type DueInput = z.infer<typeof due>;
export type ReceiptInput = z.infer<typeof receipt>;
