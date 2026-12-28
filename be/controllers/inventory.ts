import type { FastifyRequest, FastifyReply } from "fastify";
import { inventory, addProperty, addRoom } from "../services/inventory.js";
import { room, property } from "../schemas/inventory.js";
export const listInventory = (req: FastifyRequest) => inventory(req.owner.org);
export const createProperty = (req: FastifyRequest) =>
  addProperty(req.owner.org, property.parse(req.body).name);
export async function createRoom(req: FastifyRequest, res: FastifyReply) {
  const result = await addRoom(req.owner.org, room.parse(req.body));
  return result ?? res.code(404).send({ error: "property" });
}
