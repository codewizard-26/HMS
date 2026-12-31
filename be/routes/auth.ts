import { join } from "../controllers/staff.js";
import type { FastifyInstance } from "fastify";
import { createAccount, login, logout } from "../controllers/auth.js";
import { signedIn } from "../middleware/auth.js";
export async function authRoutes(router: FastifyInstance) {
  const config = {
    rateLimit: {
      max: 15,
      timeWindow: "5 minutes",
      keyGenerator: (req: import("fastify").FastifyRequest) => {
        const email = (req.body as { email?: unknown } | null)?.email;
        return typeof email === "string"
          ? email.trim().toLowerCase().slice(0, 254)
          : req.ip;
      },
    },
  };
  router.get("/auth/options", async () => ({
    emailRecovery: Boolean(router.mailer),
  }));
  router.post("/signup", { config }, createAccount);
  router.post("/join", { config }, join);
  router.post("/login", { config }, login);
  router.post("/logout", logout);
  router.get("/me", { preHandler: signedIn }, async (req) => req.user);
}
