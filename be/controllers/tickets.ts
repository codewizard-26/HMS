import type { FastifyRequest, FastifyReply } from "fastify";
import {
  listTickets,
  createTicket,
  updateTicket,
} from "../services/tickets.js";
import { ticket, update } from "../schemas/tickets.js";

export const list = (req: FastifyRequest) => listTickets(req.user.org);
export async function create(req: FastifyRequest, res: FastifyReply) {
  const result = await createTicket(req.user.org, ticket.parse(req.body));
  return result ?? res.code(404).send({ error: "location" });
}
export async function change(req: FastifyRequest, res: FastifyReply) {
  const result = await updateTicket(
    req.user.org,
    req.user.email,
    update.parse(req.body),
  );
  return result ?? res.code(409).send({ error: "stale" });
}
