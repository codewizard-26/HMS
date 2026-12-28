import type { FastifyRequest, FastifyReply } from "fastify";
import { currentUser } from "../services/auth.js";
declare module "fastify" {
  interface FastifyRequest {
    owner: NonNullable<Awaited<ReturnType<typeof currentUser>>>;
  }
}
export function token(req: FastifyRequest) {
  return req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1] ?? "";
}
export async function requireOwner(req: FastifyRequest, res: FastifyReply) {
  const owner = await currentUser(token(req));
  if (!owner) return res.code(401).send({ error: "session" });
  req.owner = owner;
}
