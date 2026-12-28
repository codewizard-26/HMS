import type { FastifyInstance } from "fastify";
import { requireOwner } from "../middleware/auth.js";
import {
  listInventory,
  createProperty,
  createRoom,
} from "../controllers/inventory.js";
export async function inventoryRoutes(router: FastifyInstance) {
  router.addHook("preHandler", requireOwner);
  router.get("/inventory", listInventory);
  router.post("/properties", createProperty);
  router.post("/rooms", createRoom);
}
