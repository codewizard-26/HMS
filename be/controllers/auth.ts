import type { FastifyRequest, FastifyReply } from "fastify";
import { credentials, signup } from "../schemas/auth.js";
import {
  register,
  authenticate,
  startSession,
  endSession,
} from "../services/auth.js";
import { token } from "../middleware/auth.js";
export async function createAccount(req: FastifyRequest) {
  const { name, email, password } = signup.parse(req.body);
  return { token: await startSession(await register(name, email, password)) };
}
export async function login(req: FastifyRequest, res: FastifyReply) {
  const { email, password } = credentials.parse(req.body);
  const id = await authenticate(email, password);
  if (!id) return res.code(401).send({ error: "login" });
  return { token: await startSession(id) };
}
export async function logout(req: FastifyRequest) {
  await endSession(token(req));
  return { ok: true };
}
