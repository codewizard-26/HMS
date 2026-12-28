import type { FastifyInstance } from "fastify";
import { operations } from "../middleware/auth.js";
import { list, create, change } from "../controllers/tickets.js";
export async function ticketRoutes(router: FastifyInstance) {
  router.addHook("preHandler", operations);
  router.get("/tickets", list);
  router.post("/tickets", create);
  router.post("/tickets/update", change);
}
