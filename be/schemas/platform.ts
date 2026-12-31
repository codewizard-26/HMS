import { credentials } from "./auth.js";
import { z } from "zod";
export const directory = z.object({
  org: z.uuid().optional(),
  q: z.string().trim().max(254).default(""),
  page: z.coerce.number().int().min(1).max(1000000).default(1),
});
const organization = z.object({ org: z.uuid() });
const member = organization.extend({ id: z.uuid() });
export const operation = z.discriminatedUnion("action", [
  organization.extend({ action: z.enum(["suspend", "restore"]) }),
  member.extend({ action: z.enum(["enable", "disable", "revoke"]) }),
  member.extend({
    action: z.literal("delete"),
    email: z.string().trim().min(1).max(254),
  }),
]);
export type Operation = z.infer<typeof operation>;
export type Directory = z.infer<typeof directory>;

export const onboarding = z.union([
  credentials
    .pick({ email: true })
    .extend({ name: z.string().trim().min(1).max(80) })
    .strict(),
  organization.extend({ email: credentials.shape.email }).strict(),
]);
export type Onboarding = z.infer<typeof onboarding>;
