import type { FastifyInstance } from "fastify";
import { complete, send } from "../controllers/recovery.js";
export async function recoveryRoutes(api: FastifyInstance) {
  const config = {
    rateLimit: {
      max: 6,
      timeWindow: "10 minutes",
      keyGenerator: (req: import("fastify").FastifyRequest) => {
        const email = (req.body as { email?: unknown } | null)?.email;
        return typeof email === "string"
          ? email.trim().toLowerCase().slice(0, 254)
          : req.ip;
      },
    },
  };
  api.post("/codes", { config }, send);
  api.post("/codes/confirm", { config }, complete);
}
