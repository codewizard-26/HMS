import type { FastifyInstance } from "fastify";
import { allow, operations } from "../middleware/auth.js";
import { list, save, select, serve } from "../controllers/mess.js";
export async function messRoutes(api: FastifyInstance) {
  api.get("/mess", { preHandler: allow("owner", "warden", "resident") }, list);
  api.post("/mess", { preHandler: operations }, save);
  api.post("/mess/choice", { preHandler: allow("resident") }, select);
  api.post("/mess/serve", { preHandler: operations }, serve);
}
