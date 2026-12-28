import type { FastifyRequest, FastifyReply } from "fastify";
import { visits, register, transition } from "../services/visitors.js";
import { visit, change } from "../schemas/visitors.js";
export const list = (req: FastifyRequest) =>
  visits(req.user.org, req.user.stayId);
export async function create(req: FastifyRequest, res: FastifyReply) {
  const data = visit.parse(req.body);
  const host = req.user.stayId ?? data.stayId;
  if (!host) return res.code(400).send({ error: "host" });
  return (
    (await register(req.user.org, host, data)) ??
    res.code(400).send({ error: "invalid" })
  );
}
export async function update(req: FastifyRequest, res: FastifyReply) {
  return (
    (await transition(req.user.org, req.user.email, change.parse(req.body))) ??
    res.code(409).send({ error: "conflict" })
  );
}
