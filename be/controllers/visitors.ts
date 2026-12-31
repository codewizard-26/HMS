import type { FastifyRequest, FastifyReply } from "fastify";
import { token } from "../middleware/auth.js";
import { visits, register, transition } from "../services/visitors.js";
import { visit, change, registerQuery } from "../schemas/visitors.js";

export async function list(req: FastifyRequest, res: FastifyReply) {
  const session = token(req);
  if (!session) return res.code(401).send({ error: "session" });
  return (
    (await visits(
      session,
      Boolean(req.server.mailer),
      registerQuery.parse(req.query).page,
    )) ?? res.code(403).send({ error: "forbidden" })
  );
}
export async function create(req: FastifyRequest, res: FastifyReply) {
  const { org, stayId } = req.user;
  if (!stayId) return res.code(403).send({ error: "forbidden" });
  return (
    (await register(org, stayId, visit.parse(req.body))) ??
    res.code(400).send({ error: "invalid" })
  );
}
export async function update(req: FastifyRequest, res: FastifyReply) {
  return (
    (await transition(req.user.org, req.user.email, change.parse(req.body))) ??
    res.code(409).send({ error: "conflict" })
  );
}
