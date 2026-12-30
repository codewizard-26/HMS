import type { FastifyInstance } from "fastify";
import { allow } from "../middleware/auth.js";
import { view } from "../controllers/platform.js";

export async function platformRoutes(api: FastifyInstance) {
  api.get("/platform", { preHandler: allow("super_admin") }, view);
}
