import { sql } from "drizzle-orm";
import { db } from "../lib/db.js";
import type { DueInput, ReceiptInput } from "../schemas/dues.js";

export async function createDue(org: string, input: DueInput) {
  const result = await db().execute(sql`
   INSERT INTO dues(stay_id,request_id,description,due_on,amount)
   SELECT s.id,${input.requestId},${input.description},${input.dueOn},${input.amount}
   FROM stays s JOIN rooms r ON s.room_id=r.id JOIN properties p ON r.property_id=p.id
   WHERE p.organization_id=${org} AND s.id=${input.stayId} AND s.departed IS NULL
   RETURNING id`);
  return result.rows[0];
}

export async function recordReceipt(org: string, input: ReceiptInput) {
  // Recheck the balance under the row lock. If the receipt insert fails,
  // PostgreSQL rolls back the balance update in the same statement.
  const result = await db().execute(sql`
   WITH credited AS (
     UPDATE dues d SET paid=d.paid+${input.amount}
     FROM stays s JOIN rooms r ON r.id=s.room_id JOIN properties p ON p.id=r.property_id
     WHERE p.organization_id=${org} AND d.stay_id=s.id AND d.id=${input.dueId} AND d.amount-d.paid >= ${input.amount}
     RETURNING d.id
   )
   INSERT INTO receipts(due_id,amount,request_id,method,reference)
   SELECT id,${input.amount},${input.requestId},${input.method},${input.reference} FROM credited RETURNING id`);
  return result.rows[0];
}

export async function listDues(org: string, stayId: string | null = null) {
  const result = await db().execute(sql`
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
   WHERE p.organization_id=${org} AND (${stayId}::uuid IS NULL OR s.id=${stayId})
   ORDER BY (d.amount=d.paid),d.due_on,d.created_at DESC`);
  return result.rows;
}
