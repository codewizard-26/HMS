import type { FastifyInstance } from "fastify";
import { eq } from "drizzle-orm";
import { db } from "../lib/db.js";
import { accounts, organizations } from "../db/schema.js";
export async function healthRoutes(api: FastifyInstance) {
  api.get("/health/live", async () => ({ ok: true }));
  api.get("/health/ready", async (_req, res) => {
    try {
      await db()
        .select({
          passwordOnly: accounts.passwordOnly,
          verified: accounts.verifiedAt,
          demo: organizations.isDemo,
          suspended: organizations.suspendedAt,
        })
        .from(accounts)
        .innerJoin(organizations, eq(organizations.id, accounts.organizationId))
        .limit(0);
      return { ok: true };
    } catch {
      return res.code(503).send({ ok: false });
    }
  });
}
