import type { FastifyInstance } from "fastify";
import { allow, operations } from "../middleware/auth.js";
import { list, apply, respond } from "../controllers/attendance.js";
export async function attendanceRoutes(api: FastifyInstance) {
  api.get("/attendance", list);
  api.post("/leave", { preHandler: allow("resident") }, apply);
  api.post("/leave/review", { preHandler: operations }, respond);
}
