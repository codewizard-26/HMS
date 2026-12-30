import type { FastifyInstance } from "fastify";
import { allow } from "../middleware/auth.js";
import { view, manage } from "../controllers/platform.js";

export async function platformRoutes(api: FastifyInstance) {
  api.get("/platform", view);
  api.post("/platform/manage", { preHandler: allow("super_admin") }, manage);
}
