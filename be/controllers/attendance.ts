import type { FastifyRequest, FastifyReply } from "fastify";
import { register, applyLeave, decide } from "../services/attendance.js";
import { leave, review } from "../schemas/attendance.js";
import { token } from "../middleware/auth.js";

export async function list(req: FastifyRequest, res: FastifyReply) {
  const session = token(req);
  if (!session) return res.code(401).send({ error: "session" });
  return (
    (await register(session, Boolean(req.server.mailer))) ??
    res.code(403).send({ error: "forbidden" })
  );
}
export async function apply(req: FastifyRequest, res: FastifyReply) {
  return (
    (await applyLeave(req.user.stayId!, leave.parse(req.body))) ??
    res.code(409).send({ error: "dates" })
  );
}
export async function respond(req: FastifyRequest, res: FastifyReply) {
  const { id, decision } = review.parse(req.body);
  return (
    (await decide(req.user.org, req.user.email, id, decision)) ??
    res.code(409).send({ error: "conflict" })
  );
}
