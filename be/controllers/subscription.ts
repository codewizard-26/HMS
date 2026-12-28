import type { FastifyRequest } from "fastify";
import { preferences } from "../schemas/subscription.js";
import { summary, save } from "../services/subscription.js";
export const view = (req: FastifyRequest) =>
  summary(req.user.org, req.user.email);
export const update = (req: FastifyRequest) =>
  save(req.user.org, preferences.parse(req.body));
