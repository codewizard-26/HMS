import test from "node:test";
import assert from "node:assert/strict";
import { occupiedRoom } from "./workspace.js";

test("ticket location, history, stale edits and cross-tenant access", async (t) => {
  const { owner, other, roomId, stayId, get, post } = await occupiedRoom(t);
  const input = {
    kind: "Complaint",
    roomId,
    stayId,
    title: "Fan not working",
    priority: "High",
  };
  assert.equal((await get("tickets", "")).statusCode, 401);
  assert.equal((await post("tickets", input, other)).statusCode, 404);
  const propertyId = (await get("inventory", owner)).json().properties[0].id;
  const vacant = (
    await post("rooms", { propertyId, number: "202", capacity: 1 }, owner)
  ).json().id;
  assert.equal(
    (await post("tickets", { ...input, roomId: vacant }, owner)).statusCode,
    404,
  );
  const id = (await post("tickets", input, owner)).json().id;
  assert.ok(id);
  await post("check-out", { id: stayId }, owner);
  assert.equal((await post("tickets", input, owner)).statusCode, 404);
  assert.equal(
    (
      await post(
        "tickets",
        { ...input, kind: "Maintenance", stayId: "" },
        owner,
      )
    ).statusCode,
    200,
  );
  const edit = {
    id,
    status: "In progress",
    assignee: "Maintenance team",
    note: "Inspect fan",
    version: 0,
  };
  assert.equal((await post("tickets/update", edit, other)).statusCode, 409);
  assert.equal((await post("tickets/update", edit, owner)).statusCode, 200);
  assert.equal((await post("tickets/update", edit, owner)).statusCode, 409);
  assert.equal(
    (
      await post(
        "tickets/update",
        { ...edit, status: "Resolved", version: 1, note: " " },
        owner,
      )
    ).statusCode,
    400,
  );
  await post(
    "tickets/update",
    { ...edit, status: "Resolved", version: 1, note: "Replaced fan" },
    owner,
  );
  await post(
    "tickets/update",
    { ...edit, status: "Open", version: 2, note: "Follow up" },
    owner,
  );
  assert.deepEqual((await get("tickets", other)).json(), []);
  const item = (await get("tickets", owner))
    .json()
    .find((ticket: { id: string }) => ticket.id === id);
  assert.equal(item.resident, "Test Resident");
  assert.deepEqual(
    item.updates.map((u: { status: string }) => u.status),
    ["Open", "Resolved", "In progress"],
  );
  assert.equal(item.updates[0].author, "Oak@example.org".toLowerCase());
});
