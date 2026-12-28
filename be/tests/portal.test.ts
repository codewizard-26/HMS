import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { residentRoom } from "./workspace.js";
test("resident scope follows the stay, never the room", async (t) => {
  const { owner, other, post, get, resident, stayId, roomId } =
    await residentRoom(t);
  const second = (
    await post("check-in", { roomId, resident: "Other" }, owner)
  ).json().id;
  const invite = { stayId: second, role: "resident", email: "new@example.org" };
  assert.equal((await post("staff/invite", invite, other)).statusCode, 409);
  for (const id of [stayId, second])
    await post(
      "dues",
      {
        stayId: id,
        amount: "10",
        dueOn: "2027-01-01",
        description: "Fee",
        requestId: randomUUID(),
      },
      owner,
    );
  for (const path of ["stays", "inventory", "dues", "tickets", "staff"])
    assert.equal((await get(path, resident)).statusCode, 403);
  assert.equal(
    (
      await post(
        "portal/complaints",
        { title: "Lamp", stayId: second },
        resident,
      )
    ).statusCode,
    200,
  );
  const data = (await get("portal", resident)).json();
  assert.equal(data.stay.resident, "Test Resident");
  assert.equal(data.dues.length, 1);
  assert.equal(data.tickets[0].title, "Lamp");
  const code = (await post("staff/invite", invite, owner)).json().code;
  await post("check-out", { id: second }, owner);
  assert.equal(
    (
      await post("join", {
        email: invite.email,
        code,
        password: "a-test-password",
      })
    ).statusCode,
    400,
  );
  await post("check-out", { id: stayId }, owner);
  assert.equal((await get("portal", resident)).statusCode, 401);
});
