import type { FastifyRequest, FastifyReply } from "fastify";
import { overview, changeAccess, inviteOwner } from "../services/platform.js";
import { token } from "../middleware/auth.js";
import { directory, operation, onboarding } from "../schemas/platform.js";

export async function view(req: FastifyRequest, res: FastifyReply) {
  const session = token(req);
  if (!session) return res.code(401).send({ error: "session" });
  return (
    (await overview(
      session,
      Boolean(req.server.mailer),
      directory.parse(req.query),
    )) ?? res.code(403).send({ error: "forbidden" })
  );
}

export async function manage(req: FastifyRequest, res: FastifyReply) {
  if (!req.user.platform) return res.code(403).send({ error: "forbidden" });
  const input = operation.parse(req.body);
  const result = await changeAccess(input);
  if (!result) return res.code(409).send({ error: "conflict" });
  return { id: result.id, organizationId: input.org, action: input.action };
}

export async function provision(req: FastifyRequest, res: FastifyReply) {
  if (!req.user.platform) return res.code(403).send({ error: "forbidden" });
  const result = await inviteOwner(onboarding.parse(req.body), req.user.email);
  return result ?? res.code(409).send({ error: "conflict" });
}
