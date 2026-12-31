import type { FastifyInstance } from "fastify";
import { staffOnly, operations, requireOwner } from "../middleware/auth.js";
import {
  list,
  arrive,
  depart,
  issueResident,
  revokeResident,
  residentAccess,
} from "../controllers/stays.js";
export async function stayRoutes(router: FastifyInstance) {
  router.post("/residents/invite", { preHandler: requireOwner }, issueResident);
  router.post(
    "/residents/cancel",
    { preHandler: requireOwner },
    revokeResident,
  );
  router.post(
    "/residents/access",
    { preHandler: requireOwner },
    residentAccess,
  );
  router.get("/stays", { preHandler: staffOnly }, list);
  router.post("/check-in", { preHandler: operations }, arrive);
  router.post("/check-out", { preHandler: operations }, depart);
}
