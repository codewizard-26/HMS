import type { FastifyRequest, FastifyReply } from "fastify";
import { requestCode, confirmation } from "../schemas/recovery.js";
import { issueCode, confirm } from "../services/recovery.js";

export async function send(req: FastifyRequest, res: FastifyReply) {
  const { email, purpose } = requestCode.parse(req.body);
  const mailer = req.server.mailer;
  if (!mailer) return res.code(503).send({ error: "mail_disabled" });
  // Respond identically regardless of registration or SMTP delivery time.
  void issueCode(email, purpose, mailer).catch(() =>
    console.error("Account code delivery failed", req.id),
  );
  return res.code(202).send({ ok: true });
}
export async function complete(req: FastifyRequest, res: FastifyReply) {
  if (!req.server.mailer) return res.code(503).send({ error: "mail_disabled" });
  const valid = await confirm(confirmation.parse(req.body));
  return valid ? { ok: true } : res.code(400).send({ error: "invalid" });
}
