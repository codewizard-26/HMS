import { access } from "../schemas/staff.js";
import { setAccess } from "../services/staff.js";
import type { FastifyRequest, FastifyReply } from "fastify";
import { arrival, departure, residentInvite } from "../schemas/stays.js";
import {
  checkIn,
  checkOut,
  listStays,
  inviteResident,
  cancelResident,
} from "../services/stays.js";
export const list = (req: FastifyRequest) =>
  listStays(req.user.org, req.user.role === "accountant");
export async function arrive(req: FastifyRequest, res: FastifyReply) {
  const { roomId, resident, email } = arrival.parse(req.body);
  if (email && req.user.role !== "owner")
    return res.code(403).send({ error: "forbidden" });
  const stay = await checkIn(req.user.org, roomId, resident);
  if (!stay) return res.code(409).send({ error: "unavailable" });
  return email
    ? { ...stay, ...(await inviteResident(req.user.org, stay.id, email)) }
    : stay;
}
export async function issueResident(req: FastifyRequest) {
  const { stayId, email } = residentInvite.parse(req.body);
  return inviteResident(req.user.org, stayId, email);
}
export async function revokeResident(req: FastifyRequest, res: FastifyReply) {
  return (
    (await cancelResident(req.user.org, departure.parse(req.body).id)) ??
    res.code(404).send({ error: "missing" })
  );
}
export async function residentAccess(req: FastifyRequest, res: FastifyReply) {
  const { id, enabled } = access.parse(req.body);
  return (
    (await setAccess(req.user.org, id, enabled, true)) ??
    res.code(404).send({ error: "missing" })
  );
}
export async function depart(req: FastifyRequest, res: FastifyReply) {
  const { id } = departure.parse(req.body);
  return (
    (await checkOut(req.user.org, id)) ??
    res.code(404).send({ error: "missing" })
  );
}
