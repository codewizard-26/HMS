import type { FastifyRequest, FastifyReply } from "fastify";
import { due, receipt } from "../schemas/dues.js";
import { createDue, recordReceipt, listDues } from "../services/dues.js";

export const list = (req: FastifyRequest) => listDues(req.user.org);
export async function charge(req: FastifyRequest, res: FastifyReply) {
  const result = await createDue(req.user.org, due.parse(req.body));
  return result ?? res.code(404).send({ error: "inactive" });
}
export async function collect(req: FastifyRequest, res: FastifyReply) {
  const result = await recordReceipt(req.user.org, receipt.parse(req.body));
  return result ?? res.code(409).send({ error: "balance" });
}
