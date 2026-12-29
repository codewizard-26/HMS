import { databaseCode, databaseFailure } from "./lib/db-errors.js";
import { healthRoutes } from "./routes/health.js";
import { platformRoutes } from "./routes/platform.js";
import type { Mailer } from "./lib/mail.js";
import { recoveryRoutes } from "./routes/recovery.js";
import { trackActivity } from "./middleware/activity.js";
import { reportsRoutes } from "./routes/reports.js";
import { subscriptionRoutes } from "./routes/subscription.js";
import { messRoutes } from "./routes/mess.js";
import { visitorsRoutes } from "./routes/visitors.js";
import { attendanceRoutes } from "./routes/attendance.js";
import { portalRoutes } from "./routes/portal.js";
import { staffRoutes } from "./routes/staff.js";
import { ticketRoutes } from "./routes/tickets.js";
import { duesRoutes } from "./routes/dues.js";
import { stayRoutes } from "./routes/stays.js";
import { inventoryRoutes } from "./routes/inventory.js";
import Fastify from "fastify";
import rateLimit from "@fastify/rate-limit";
import { z } from "zod";
import { authRoutes } from "./routes/auth.js";
export function buildApi(mailer: Mailer | null = null) {
  const api = Fastify({ bodyLimit: 16384 });
  api.decorate("mailer", mailer);
  api.addHook("onRequest", async (_req, res) => {
    res.header("Cache-Control", "no-store");
    res.header("X-Content-Type-Options", "nosniff");
  });
  api.register(healthRoutes);
  trackActivity(api);
  api.register(rateLimit, { global: false, hook: "preHandler" });
  api.setErrorHandler(
    (err: Error & { code?: string; statusCode?: number }, req, res) => {
      if (err instanceof z.ZodError)
        return res.code(400).send({ error: "invalid" });
      const failure = databaseFailure(err);
      if (failure) {
        if (failure.status === 503)
          console.error("Database unavailable", req.id, databaseCode(err));
        return res.code(failure.status).send({ error: failure.error });
      }
      if (err.statusCode && err.statusCode < 500)
        return res.code(err.statusCode).send({ error: "request" });
      console.error(req.id, databaseCode(err) ?? err.name);
      return res.code(500).send({ error: "server" });
    },
  );
  api.register(authRoutes, { prefix: "/api" });
  api.register(inventoryRoutes, { prefix: "/api" });
  api.register(stayRoutes, { prefix: "/api" });
  api.register(duesRoutes, { prefix: "/api" });
  api.register(ticketRoutes, { prefix: "/api" });
  api.register(staffRoutes, { prefix: "/api" });
  api.register(portalRoutes, { prefix: "/api" });
  api.register(attendanceRoutes, { prefix: "/api" });
  api.register(visitorsRoutes, { prefix: "/api" });
  api.register(messRoutes, { prefix: "/api" });
  api.register(subscriptionRoutes, { prefix: "/api" });
  api.register(reportsRoutes, { prefix: "/api" });
  api.register(recoveryRoutes, { prefix: "/api" });
  api.register(platformRoutes, { prefix: "/api" });
  return api;
}
