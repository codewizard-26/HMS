import { z } from "zod";
import { credentials } from "./auth.js";
export const requestCode = credentials
  .pick({ email: true })
  .extend({ purpose: z.enum(["verify", "reset"]) });
const code = z
  .string()
  .trim()
  .regex(/^[a-f0-9]{32}$/);
export const confirmation = z.discriminatedUnion("purpose", [
  credentials.extend({ purpose: z.literal("reset"), code }),
  credentials
    .pick({ email: true })
    .extend({ purpose: z.literal("verify"), code }),
]);
export type Confirmation = z.infer<typeof confirmation>;
