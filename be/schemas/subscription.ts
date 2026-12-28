import { z } from "zod";
export const preferences = z.object({
  cycle: z.enum(["Monthly", "Annual"]),
  contact: z.string().trim().email().max(254),
});
export type Preferences = z.infer<typeof preferences>;
