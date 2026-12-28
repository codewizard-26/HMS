import type { FastifyInstance } from "fastify";
import { view } from "../controllers/reports.js";
import { requireOwner } from "../middleware/auth.js";
export async function reportsRoutes(api: FastifyInstance) {
  api.get("/reports", { preHandler: requireOwner }, view);
}
