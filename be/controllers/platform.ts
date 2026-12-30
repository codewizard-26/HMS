import type { FastifyRequest } from "fastify";
import { overview } from "../services/platform.js";

export function view(req: FastifyRequest) {
  return overview(req.user.org);
}
