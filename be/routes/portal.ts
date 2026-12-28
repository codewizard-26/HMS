import type { FastifyInstance } from "fastify";
import { allow } from "../middleware/auth.js";
import { home, report } from "../controllers/portal.js";
export async function portalRoutes(api: FastifyInstance) {
  api.addHook("preHandler", allow("resident"));
  api.get("/portal", home);
  api.post("/portal/complaints", report);
}
