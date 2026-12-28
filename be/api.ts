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
export function buildApi() {
  const api = Fastify({ bodyLimit: 16384 });
  trackActivity(api);
  api.register(rateLimit, { global: false });
  api.setErrorHandler(
    (err: Error & { code?: string; statusCode?: number }, req, res) => {
      if (err instanceof z.ZodError)
        return res.code(400).send({ error: "invalid" });
      if (err.code === "23505")
        return res.code(409).send({ error: "duplicate" });
      if (err.statusCode && err.statusCode < 500)
        return res.code(err.statusCode).send({ error: "request" });
      console.error(req.id, err.code ?? err.name);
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
  return api;
}
