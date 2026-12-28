import type { FastifyInstance } from "fastify";
import { requireOwner } from "../middleware/auth.js";
import { list, issue, revoke, change } from "../controllers/staff.js";
export async function staffRoutes(router: FastifyInstance) {
  router.addHook("preHandler", requireOwner);
  router.get("/staff", list);
  router.post("/staff/invite", issue);
  router.post("/staff/cancel", revoke);
  router.post("/staff/access", change);
}
