import type { FastifyRequest, FastifyReply } from "fastify";
import {
  access,
  identifier,
  invitation,
  redemption,
} from "../schemas/staff.js";
import {
  roster,
  invite,
  cancel,
  redeem,
  setAccess,
} from "../services/staff.js";
import { startSession } from "../services/auth.js";

export const list = (req: FastifyRequest) => roster(req.user.org);
export async function issue(req: FastifyRequest, res: FastifyReply) {
  const { email, role, stayId } = invitation.parse(req.body);
  res.header("Cache-Control", "no-store");
  return (
    (await invite(req.user.org, email, role, stayId)) ??
    res.code(409).send({ error: "unavailable" })
  );
}
export async function revoke(req: FastifyRequest, res: FastifyReply) {
  return (
    (await cancel(req.user.org, identifier.parse(req.body).id)) ??
    res.code(404).send({ error: "missing" })
  );
}
export async function join(req: FastifyRequest, res: FastifyReply) {
  const { email, code, password } = redemption.parse(req.body);
  const member = await redeem(email, code, password, !req.server.mailer);
  if (!member) return res.code(400).send({ error: "invalid" });
  if (req.server.mailer) return { verificationRequired: true };
  return { token: await startSession(member.id) };
}
export async function change(req: FastifyRequest, res: FastifyReply) {
  const { id, enabled } = access.parse(req.body);
  return (
    (await setAccess(req.user.org, id, enabled)) ??
    res.code(404).send({ error: "missing" })
  );
}
