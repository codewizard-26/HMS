import { db } from "../lib/db.js";
import type { TicketInput, UpdateInput } from "../schemas/tickets.js";

export async function createTicket(org: string, input: TicketInput) {
  const result = await db().query(
    `
 INSERT INTO tickets(room_id,stay_id,kind,title,details,priority)
 SELECT r.id,$3,$4,$5,$6,$7
 FROM rooms r JOIN properties p ON p.id=r.property_id
 WHERE p.organization_id=$1 AND r.id=$2
 AND ($3::uuid IS NULL OR EXISTS(
   SELECT 1 FROM stays WHERE id=$3 AND room_id=r.id AND departed IS NULL
 ))
 RETURNING id`,
    [
      org,
      input.roomId,
      input.stayId || null,
      input.kind,
      input.title,
      input.details,
      input.priority,
    ],
  );
  return result.rows[0];
}

export async function listTickets(org: string) {
  const result = await db().query(
    `
 SELECT t.id,t.kind,t.title,t.details,t.priority,t.created_at AS "createdAt",t.version,
   r.number,p.name AS property,s.resident,
   COALESCE((SELECT json_agg(json_build_object('status',u.status,'assignee',u.assignee,
     'note',u.note,'author',u.author,'recordedAt',u.recorded_at,'version',u.version)
     ORDER BY u.version DESC) FROM ticket_updates u WHERE u.ticket_id=t.id),'[]') AS updates
 FROM tickets t JOIN rooms r ON r.id=t.room_id
 JOIN properties p ON p.id=r.property_id
 LEFT JOIN stays s ON s.id=t.stay_id AND s.room_id=r.id
 WHERE p.organization_id=$1
 ORDER BY CASE t.priority WHEN 'Urgent' THEN 1 WHEN 'High' THEN 2 ELSE 3 END,t.created_at DESC`,
    [org],
  );
  return result.rows;
}

export async function updateTicket(
  org: string,
  author: string,
  input: UpdateInput,
) {
  // Increment only if the submitted version is still current.
  const result = await db().query(
    `
 WITH changed AS (
   UPDATE tickets t SET version=t.version+1
   FROM rooms r JOIN properties p ON p.id=r.property_id
   WHERE t.room_id=r.id AND p.organization_id=$1 AND t.id=$2 AND t.version=$3
   RETURNING t.id,t.version
 )
 INSERT INTO ticket_updates(ticket_id,version,status,assignee,note,author)
 SELECT id,version,$4,$5,$6,$7 FROM changed RETURNING version`,
    [
      org,
      input.id,
      input.version,
      input.status,
      input.assignee,
      input.note,
      author,
    ],
  );
  return result.rows[0];
}
