import type { FastifyRequest, FastifyReply } from "fastify";
import {
  listTickets,
  createTicket,
  updateTicket,
} from "../services/tickets.js";
import { ticket, update } from "../schemas/tickets.js";

export const list = (req: FastifyRequest) => listTickets(req.owner.org);
export async function create(req: FastifyRequest, res: FastifyReply) {
  const result = await createTicket(req.owner.org, ticket.parse(req.body));
  return result ?? res.code(404).send({ error: "location" });
}
export async function change(req: FastifyRequest, res: FastifyReply) {
  const result = await updateTicket(
    req.owner.org,
    req.owner.email,
    update.parse(req.body),
  );
  return result ?? res.code(409).send({ error: "stale" });
}
