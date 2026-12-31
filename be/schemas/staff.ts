import { z } from "zod";
import { credentials } from "./auth.js";
export const invitation = credentials
  .pick({ email: true })
  .extend({ role: z.enum(["warden", "accountant"]) })
  .strict();
export const redemption = credentials.extend({
  code: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{48}$/),
});
export const identifier = z.object({ id: z.uuid() });
export const access = identifier.extend({
  enabled: z.enum(["true", "false"]).transform((value) => value === "true"),
});
