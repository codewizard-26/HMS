import test from "node:test";
import assert from "node:assert/strict";
import { residentRoom } from "./workspace.js";
test("daily roll and leave approvals respect stay and organization", async (t) => {
  const { owner, other, resident, stayId, post, get } = await residentRoom(t);
  const mark = { stayId, status: "Present" };
  assert.equal((await post("attendance", mark, resident)).statusCode, 403);
  assert.equal((await post("attendance", mark, other)).statusCode, 404);
  await post("attendance", mark, owner);
  await post("attendance", { ...mark, status: "Absent" }, owner);
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Kolkata",
  });
  const request = { starts: today, ends: today, reason: "Family" };
  const id = (await post("leave", request, resident)).json().id;
  assert.ok(id);
  assert.equal((await post("leave", request, resident)).statusCode, 409);
  const review = { id, decision: "Approved" };
  assert.equal((await post("leave/review", review, resident)).statusCode, 403);
  assert.equal((await post("leave/review", review, other)).statusCode, 409);
  assert.equal((await post("leave/review", review, owner)).statusCode, 200);
  assert.equal((await post("leave/review", review, owner)).statusCode, 409);
  const { roll, leave } = (await get("attendance", resident)).json();
  assert.equal(roll.length, 1);
  assert.equal(roll[0].status, "Absent");
  assert.equal(roll[0].onLeave, true);
  assert.equal(leave[0].decision, "Approved");
});
