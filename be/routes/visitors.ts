import type { FastifyInstance } from "fastify";
import { allow, operations } from "../middleware/auth.js";
import { list, create, update } from "../controllers/visitors.js";
export async function visitorsRoutes(api: FastifyInstance) {
  const preHandler = allow("owner", "warden", "resident");
  api.get("/visitors", { preHandler }, list);
  api.post("/visitors", { preHandler }, create);
  api.post("/visitors/update", { preHandler: operations }, update);
}
