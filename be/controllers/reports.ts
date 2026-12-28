import type { FastifyRequest } from "fastify";
import { period } from "../schemas/reports.js";
import { summary } from "../services/reports.js";
export function view(req: FastifyRequest) {
  const { days, before } = period.parse(req.query);
  return summary(req.user.org, Number(days), before);
}
