import type { FastifyInstance } from "fastify";
import { requireOwner } from "../middleware/auth.js";
import { list, arrive, depart } from "../controllers/stays.js";
export async function stayRoutes(router: FastifyInstance) {
  router.addHook("preHandler", requireOwner);
  router.get("/stays", list);
  router.post("/check-in", arrive);
  router.post("/check-out", depart);
}
