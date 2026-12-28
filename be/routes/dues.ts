import type { FastifyInstance } from "fastify";
import { allow } from "../middleware/auth.js";
import { list, charge, collect } from "../controllers/dues.js";
export async function duesRoutes(router: FastifyInstance) {
  router.addHook("preHandler", allow("owner", "accountant"));
  router.get("/dues", list);
  router.post("/dues", charge);
  router.post("/receipts", collect);
}
