import type { FastifyRequest, FastifyReply } from "fastify";
import { due, receipt } from "../schemas/dues.js";
import { createDue, recordReceipt, listDues } from "../services/dues.js";

export const list = (req: FastifyRequest) => listDues(req.owner.org);
export async function charge(req: FastifyRequest, res: FastifyReply) {
  const result = await createDue(req.owner.org, due.parse(req.body));
  return result ?? res.code(404).send({ error: "inactive" });
}
export async function collect(req: FastifyRequest, res: FastifyReply) {
  const result = await recordReceipt(req.owner.org, receipt.parse(req.body));
  return result ?? res.code(409).send({ error: "balance" });
}
