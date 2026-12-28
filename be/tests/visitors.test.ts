import test from "node:test";
import assert from "node:assert/strict";
import { residentRoom } from "./workspace.js";
test("visitor approval and gate transitions", async (t) => {
  const { owner, other, resident, stayId, get, post } = await residentRoom(t);
  const data = {
    stayId,
    guest: "Alex",
    purpose: "Visit",
    expected: new Date().toLocaleDateString("sv-SE", {
      timeZone: "Asia/Kolkata",
    }),
  };
  assert.equal((await post("visitors", data, other)).statusCode, 400);
  const { id } = (await post("visitors", data, resident)).json();
  const move = async (state: string, token = owner) =>
    (await post("visitors/update", { id, state }, token)).statusCode;
  assert.equal(await move("Inside"), 409);
  assert.equal(await move("Approved", resident), 403);
  assert.equal(await move("Approved", other), 409);
  assert.equal(await move("Approved"), 200);
  assert.equal(await move("Inside"), 200);
  assert.equal(await move("Inside"), 409);
  assert.ok((await get("visitors", resident)).json()[0].enteredAt);
  assert.deepEqual((await get("visitors", other)).json(), []);
  await post("check-out", { id: stayId }, owner);
  assert.equal(await move("Left"), 200);
  assert.equal(await move("Left"), 409);
  assert.ok((await get("visitors", owner)).json()[0].exitedAt);
});
