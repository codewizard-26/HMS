import { residentRoom } from "./workspace.js";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
test("owner reports separate live capacity, scoped activity and dated collections", async (t) => {
  const { post, get, owner, other, resident, stayId, postgres } =
    await residentRoom(t);
  assert.equal((await get("reports", resident)).statusCode, 403);
  const charge = {
    amount: "250",
    dueOn: "2027-02-01",
    description: "Private description",
    requestId: randomUUID(),
    stayId,
  };
  const dueId = (await post("dues", charge, owner)).json().id;
  await post(
    "receipts",
    { dueId, method: "Cash", amount: "25", requestId: randomUUID() },
    owner,
  );
  await postgres.exec(
    "UPDATE receipts SET recorded_at=now()-interval '15 days'",
  );
  const report = (await get("reports", owner)).json();
  assert.deepEqual(report.properties[0], {
    name: "North",
    rooms: 1,
    beds: 2,
    occupied: 1,
    outstanding: "22500",
    collected: "2500",
    unresolved: 0,
  });
  assert.equal(report.events[0].action, "Payment recorded");
  assert.equal(
    JSON.stringify(report.events).includes(charge.description),
    false,
  );
  const short = (
    await get("reports?days=7&before=" + report.events[0].id, owner)
  ).json();
  assert.equal(short.properties[0].collected, "0");
  assert.equal(short.events[0].action, "Charge added");
  const isolated = (await get("reports", other)).json();
  assert.deepEqual(isolated.properties, []);
  assert.equal(isolated.events.length, 1);
  await postgres.exec(
    "ALTER TABLE activity ADD CONSTRAINT reject_event CHECK (action <> 'Property added') NOT VALID",
  );
  assert.equal(
    (await post("properties", { name: "Rolled back" }, owner)).statusCode,
    500,
  );
  assert.equal((await get("inventory", owner)).json().properties.length, 1);
});
