import test from "node:test";
import assert from "node:assert/strict";
import { residentRoom } from "./workspace.js";
test("subscription counts rooms, including vacant inventory, without collecting", async (t) => {
  const { owner, other, resident, post, get } = await residentRoom(t);
  delete process.env.PREVIEW_MONTHLY_PAISE;
  const view = async () => (await get("subscription", owner)).json();
  assert.equal((await view()).rooms, 1);
  assert.equal((await view()).estimate, null);
  assert.equal((await get("subscription", resident)).statusCode, 403);
  const propertyId = (await post("properties", { name: "South" }, owner)).json()
    .id;
  await post("rooms", { propertyId, number: "101", capacity: "8" }, owner);
  const preference = {
    contact: "admin@example.org",
    cycle: "Annual",
    collectionEnabled: true,
    rate: 10,
  };
  assert.equal(
    (await post("subscription", preference, resident)).statusCode,
    403,
  );
  assert.equal((await post("subscription", preference, owner)).statusCode, 200);
  process.env.PREVIEW_ANNUAL_PAISE = "1234";
  const result = await view();
  assert.equal(result.rooms, 2);
  assert.equal(result.estimate, 2468);
  assert.equal(result.collectionEnabled, false);
  assert.equal(result.contact, preference.contact);
  const isolated = (await get("subscription", other)).json();
  assert.equal(isolated.rooms, 0);
  assert.equal(isolated.cycle, "Monthly");
});
