import type { FastifyRequest, FastifyReply } from "fastify";
import { overview, changeAccess } from "../services/platform.js";
import { token } from "../middleware/auth.js";
import { directory, operation } from "../schemas/platform.js";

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
