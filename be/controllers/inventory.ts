import { token } from "../middleware/auth.js";
import type { FastifyRequest, FastifyReply } from "fastify";
import {
  workspace,
  inventory,
  addProperty,
  addRoom,
} from "../services/inventory.js";
import { room, property } from "../schemas/inventory.js";
export const listInventory = (req: FastifyRequest) => inventory(req.user.org);
export const createProperty = (req: FastifyRequest) =>
  addProperty(req.user.org, property.parse(req.body).name);
export async function createRoom(req: FastifyRequest, res: FastifyReply) {
  const result = await addRoom(req.user.org, room.parse(req.body));
  return result ?? res.code(404).send({ error: "property" });
}
export async function home(req: FastifyRequest, res: FastifyReply) {
  const session = token(req);
  if (session) {
    const viewer = await workspace(session, Boolean(req.server.mailer));
    if (viewer) return viewer;
  }
  return res.code(401).send({ error: "session" });
}
