import type { FastifyInstance } from "fastify";
import { requireOwner } from "../middleware/auth.js";
import { view, update } from "../controllers/subscription.js";
export async function subscriptionRoutes(api: FastifyInstance) {
  api.addHook("preHandler", requireOwner);
  api.get("/subscription", view);
  api.post("/subscription", update);
}
