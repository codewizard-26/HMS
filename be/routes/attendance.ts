import type { FastifyInstance } from "fastify";
import { allow, operations } from "../middleware/auth.js";
import { list, record, apply, respond } from "../controllers/attendance.js";
export async function attendanceRoutes(api: FastifyInstance) {
  api.get(
    "/attendance",
    { preHandler: allow("owner", "warden", "resident") },
    list,
  );
  api.post("/attendance", { preHandler: operations }, record);
  api.post("/leave", { preHandler: allow("resident") }, apply);
  api.post("/leave/review", { preHandler: operations }, respond);
}
