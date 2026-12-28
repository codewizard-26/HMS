import type { FastifyRequest, FastifyReply } from "fastify";
import {
  register,
  markToday,
  applyLeave,
  decide,
} from "../services/attendance.js";
import { mark, leave, review } from "../schemas/attendance.js";
export const list = (req: FastifyRequest) =>
  register(req.user.org, req.user.stayId);
export async function record(req: FastifyRequest, res: FastifyReply) {
  const { stayId, status } = mark.parse(req.body);
  return (
    (await markToday(req.user.org, req.user.email, stayId, status)) ??
    res.code(404).send({ error: "inactive" })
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
