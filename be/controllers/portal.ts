import type { FastifyRequest, FastifyReply } from "fastify";
import { portal, complain } from "../services/portal.js";
import { complaint } from "../schemas/portal.js";
export async function home(req: FastifyRequest, res: FastifyReply) {
  return (
    (await portal(req.user.org, req.user.stayId!)) ??
    res.code(404).send({ error: "inactive" })
  );
}
export async function report(req: FastifyRequest, res: FastifyReply) {
  const { title, details } = complaint.parse(req.body);
  return (
    (await complain(req.user.org, req.user.stayId!, title, details)) ??
    res.code(404).send({ error: "inactive" })
  );
}
