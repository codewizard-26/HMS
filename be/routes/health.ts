import type { FastifyInstance } from "fastify";
import { db } from "../lib/db.js";
export async function healthRoutes(api: FastifyInstance) {
  api.get("/health/live", async () => ({ ok: true }));
  api.get("/health/ready", async (_req, res) => {
    try {
      await db().query(
        "SELECT a.verified_at, o.is_demo FROM accounts a JOIN organizations o ON a.organization_id=o.id LIMIT 0",
      );
      return { ok: true };
    } catch {
      return res.code(503).send({ ok: false });
    }
  });
}
