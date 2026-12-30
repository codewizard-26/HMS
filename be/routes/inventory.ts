import type { FastifyInstance } from "fastify";
import { requireOwner, operations } from "../middleware/auth.js";
import {
  home,
  listInventory,
  createProperty,
  createRoom,
} from "../controllers/inventory.js";
export async function inventoryRoutes(router: FastifyInstance) {
  router.get("/workspace", home);
  router.get("/inventory", { preHandler: operations }, listInventory);
  router.post("/properties", { preHandler: requireOwner }, createProperty);
  router.post("/rooms", { preHandler: requireOwner }, createRoom);
}
