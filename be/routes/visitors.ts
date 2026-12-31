import type { FastifyInstance } from "fastify";
import { allow, operations } from "../middleware/auth.js";
import { list, create, update } from "../controllers/visitors.js";
export async function visitorsRoutes(api: FastifyInstance) {
  // The register query verifies the session and scopes the rows together.
  api.get("/visitors", list);
  api.post("/visitors", { preHandler: allow("resident") }, create);
  api.post("/visitors/update", { preHandler: operations }, update);
}
