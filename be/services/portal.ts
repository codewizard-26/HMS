import { db } from "../lib/db.js";
import { listDues } from "./dues.js";

export async function portal(org: string, stayId: string) {
  const {
    rows: [stay],
  } = await db().query(
    `
 SELECT s.resident,s.bed,s.arrived,r.number,p.name AS property
 FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=$1 AND s.id=$2 AND s.departed IS NULL`,
    [org, stayId],
  );
  if (!stay) return null;
  const dues = await listDues(org, stayId);
  const tickets = await db().query(
    `
 SELECT t.id,t.title,COALESCE(u.status,'Open') AS status FROM tickets t
 LEFT JOIN ticket_updates u ON u.ticket_id=t.id AND t.version=u.version
 WHERE t.stay_id=$1 ORDER BY t.created_at DESC`,
    [stayId],
  );
  return { stay, dues, tickets: tickets.rows };
}
export async function complain(
  org: string,
  stayId: string,
  title: string,
  details: string,
) {
  const { rows } = await db().query(
    `
 INSERT INTO tickets(room_id,stay_id,kind,title,details,priority)
 SELECT s.room_id,s.id,'Complaint',$3,$4,'Normal'
 FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=$1 AND s.id=$2 AND s.departed IS NULL RETURNING id`,
    [org, stayId, title, details],
  );
  return rows[0];
}
