import type { FastifyInstance } from "fastify";
import { signedIn, operations } from "../middleware/auth.js";
import { list, arrive, depart } from "../controllers/stays.js";
export async function stayRoutes(router: FastifyInstance) {
  router.get("/stays", { preHandler: signedIn }, list);
  router.post("/check-in", { preHandler: operations }, arrive);
  router.post("/check-out", { preHandler: operations }, depart);
}
