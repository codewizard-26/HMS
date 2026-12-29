import type { FastifyRequest } from "fastify";
import { overview } from "../services/platform.js";
export const view = (req: FastifyRequest) => overview(req.user.org);
