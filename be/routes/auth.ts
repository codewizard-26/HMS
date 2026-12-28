import { join } from "../controllers/staff.js";
import type { FastifyInstance } from "fastify";
import { createAccount, login, logout } from "../controllers/auth.js";
import { signedIn } from "../middleware/auth.js";
export async function authRoutes(router: FastifyInstance) {
  const config = { rateLimit: { max: 30, timeWindow: "1 minute" } };
  router.post("/signup", { config }, createAccount);
  router.post("/join", { config }, join);
  router.post("/login", { config }, login);
  router.post("/logout", logout);
  router.get("/me", { preHandler: signedIn }, async (req) => req.user);
}
