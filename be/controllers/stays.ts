import type { FastifyRequest, FastifyReply } from "fastify";
import { arrival, departure } from "../schemas/stays.js";
import { checkIn, checkOut, listStays } from "../services/stays.js";
export const list = (req: FastifyRequest) =>
  listStays(req.user.org, req.user.role === "accountant");
export async function arrive(req: FastifyRequest, res: FastifyReply) {
  const { roomId, resident } = arrival.parse(req.body);
  return (
    (await checkIn(req.user.org, roomId, resident)) ??
    res.code(409).send({ error: "unavailable" })
  );
}
export async function depart(req: FastifyRequest, res: FastifyReply) {
  const { id } = departure.parse(req.body);
  return (
    (await checkOut(req.user.org, id)) ??
    res.code(404).send({ error: "missing" })
  );
}
