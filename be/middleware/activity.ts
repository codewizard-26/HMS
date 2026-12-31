import { activity } from "../db/schema.js";
import type { FastifyInstance } from "fastify";
import { atomic, db } from "../lib/db.js";
import { z } from "zod";

// Capture the operation and record ID only. Never persist arbitrary form values.
const actions: Record<string, string> = {
  properties: "Property added",
  rooms: "Room added",
  "residents/invite": "Resident invited",
  "residents/access": "Resident access changed",
  "residents/cancel": "Resident invite cancelled",
  "check-in": "Resident checked in",
  "check-out": "Resident checked out",
  dues: "Charge added",
  receipts: "Payment recorded",
  tickets: "Ticket created",
  "tickets/update": "Ticket updated",
  "portal/complaints": "Complaint submitted",
  "staff/invite": "Invitation issued",
  "staff/cancel": "Invitation cancelled",
  "staff/access": "Member access changed",
  subscription: "Subscription preferences changed",
  leave: "Leave requested",
  "leave/review": "Leave reviewed",
  visitors: "Visit requested",
  "visitors/update": "Visit updated",
  mess: "Menu published",
  "mess/choice": "Meal response recorded",
  "mess/serve": "Meal served",
};
const visitEvents = new Map([
  ["Approved", "Visit approved"],
  ["Declined", "Visit declined"],
  ["Inside", "Visitor arrived"],
  ["Left", "Visitor exited"],
]);
export function trackActivity(api: FastifyInstance) {
  api.addHook("onRoute", (route) => {
    if (route.method !== "POST") return;
    const handler = route.handler;
    route.handler = async function (req, res) {
      if (!req.user) return handler.call(this, req, res);
      const user = req.user;
      return atomic(async () => {
        const result = await handler.call(this, req, res);
        if (res.statusCode < 400) {
          const body = req.body as Record<string, unknown>;
          const subject = z
            .uuid()
            .safeParse(
              (result as { id?: unknown })?.id ??
                body.id ??
                body.mealId ??
                body.stayId,
            );
          const path = route.url.replace(/^\/api\//, "");
          const visitEvent =
            path === "visitors/update"
              ? visitEvents.get((result as { state: string }).state)
              : undefined;
          const change =
            path === "platform/manage"
              ? (result as { organizationId: string; action: string })
              : null;
          await db()
            .insert(activity)
            .values({
              organizationId: change?.organizationId ?? user.org,
              actor: user.email,
              role: user.role,
              action: change
                ? "Platform " + change.action
                : (visitEvent ?? actions[path] ?? path),
              subject: subject.data ?? null,
            });
        }
        return result;
      });
    };
  });
}
