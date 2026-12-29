import type { FastifyRequest, FastifyReply } from "fastify";
import { currentUser } from "../services/auth.js";
type User = NonNullable<Awaited<ReturnType<typeof currentUser>>>;
declare module "fastify" {
  interface FastifyRequest {
    user: User;
  }
}
export function token(req: FastifyRequest) {
  return req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1] ?? "";
}
export function allow(...roles: User["role"][]) {
  return async (req: FastifyRequest, res: FastifyReply) => {
    const user = await currentUser(token(req), Boolean(req.server.mailer));
    if (!user) return res.code(401).send({ error: "session" });
    if (!roles.includes(user.role))
      return res.code(403).send({ error: "forbidden" });
    req.user = user;
  };
}
export const requireOwner = allow("owner");
export const operations = allow("owner", "warden");
export const staffOnly = allow("owner", "warden", "accountant");

export const signedIn = allow(
  "super_admin",
  "owner",
  "warden",
  "accountant",
  "resident",
);
