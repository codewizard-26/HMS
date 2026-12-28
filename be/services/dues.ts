import { db } from "../lib/db.js";
import type { DueInput, ReceiptInput } from "../schemas/dues.js";

export async function createDue(org: string, input: DueInput) {
  const result = await db().query(
    `
   INSERT INTO dues(stay_id,request_id,description,due_on,amount)
   SELECT s.id,$3,$4,$5,$6
   FROM stays s JOIN rooms r ON s.room_id=r.id JOIN properties p ON r.property_id=p.id
   WHERE p.organization_id=$1 AND s.id=$2 AND s.departed IS NULL
   RETURNING id`,
    [
      org,
      input.stayId,
      input.requestId,
      input.description,
      input.dueOn,
      input.amount,
    ],
  );
  return result.rows[0];
}

export async function recordReceipt(org: string, input: ReceiptInput) {
  // Recheck the balance under the row lock. If the receipt insert fails,
  // PostgreSQL rolls back the balance update in the same statement.
  const result = await db().query(
    `
   WITH credited AS (
     UPDATE dues d SET paid=d.paid+$3
     FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
     WHERE p.organization_id=$1 AND d.stay_id=s.id AND d.id=$2 AND d.amount-d.paid >= $3
     RETURNING d.id
   )
   INSERT INTO receipts(due_id,amount,request_id,method,reference)
   SELECT id,$3,$4,$5,$6 FROM credited RETURNING id`,
    [
      org,
      input.dueId,
      input.amount,
      input.requestId,
      input.method,
      input.reference,
    ],
  );
  return result.rows[0];
}

export async function listDues(org: string, stayId: string | null = null) {
  const result = await db().query(
    `
   SELECT d.id,d.description,d.amount,d.paid,d.due_on::text AS "dueOn",
     s.resident,s.bed,s.departed,r.number,p.name AS property,
     COALESCE((
       SELECT json_agg(json_build_object('id',t.id,'amount',t.amount,
        'method',t.method,'reference',t.reference,'recordedAt',t.recorded_at)
        ORDER BY t.recorded_at DESC)
       FROM receipts t WHERE t.due_id=d.id
     ),'[]') AS receipts
   FROM dues d JOIN stays s ON s.id=d.stay_id
   JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
   WHERE p.organization_id=$1 AND ($2::uuid IS NULL OR s.id=$2)
   ORDER BY (d.amount=d.paid),d.due_on,d.created_at DESC`,
    [org, stayId],
  );
  return result.rows;
}
