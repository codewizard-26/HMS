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
  const id = await register(name, email, password, !req.server.mailer);
  if (req.server.mailer) return { verificationRequired: true };
  return { token: await startSession(id) };
}
export async function login(req: FastifyRequest, res: FastifyReply) {
  const { email, password } = credentials.parse(req.body);
  const user = await authenticate(email, password);
  if (!user) return res.code(401).send({ error: "login" });
  if (!user.verified) {
    if (req.server.mailer) return { verificationRequired: true };
    if (!user.passwordOnly)
      return res.code(403).send({ error: "verification_unavailable" });
  }
  return { token: await startSession(user.id), role: user.role };
}
export async function logout(req: FastifyRequest) {
  await endSession(token(req));
  return { ok: true };
}
