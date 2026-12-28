import type { FastifyInstance } from "fastify";
import { requireOwner } from "../middleware/auth.js";
import { list, create, change } from "../controllers/tickets.js";
export async function ticketRoutes(router: FastifyInstance) {
  router.addHook("preHandler", requireOwner);
  router.get("/tickets", list);
  router.post("/tickets", create);
  router.post("/tickets/update", change);
}
