import type { FastifyRequest, FastifyReply } from "fastify";
import { menus, publish, choose } from "../services/mess.js";
import { meal, preference, serving } from "../schemas/mess.js";
export const list = (req: FastifyRequest) =>
  menus(req.user.org, req.user.stayId);
export async function save(req: FastifyRequest, res: FastifyReply) {
  return (
    (await publish(req.user.org, meal.parse(req.body))) ??
    res.code(400).send({ error: "invalid" })
  );
}
export async function select(req: FastifyRequest, res: FastifyReply) {
  const { mealId, choice } = preference.parse(req.body);
  return (
    (await choose(req.user.org, req.user.stayId!, mealId, choice)) ??
    res.code(409).send({ error: "closed" })
  );
}
export async function serve(req: FastifyRequest, res: FastifyReply) {
  const { mealId, stayId } = serving.parse(req.body);
  return (
    (await choose(req.user.org, stayId, mealId, "Served")) ??
    res.code(409).send({ error: "closed" })
  );
}
