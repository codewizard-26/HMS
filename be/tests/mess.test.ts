import test from "node:test";
import assert from "node:assert/strict";
import { residentRoom } from "./workspace.js";
test("menus, resident privacy and one serving per stay", async (t) => {
  const { owner, other, resident, stayId, post, get } = await residentRoom(t);
  const propertyId = (await get("inventory", owner)).json().properties[0].id;
  const meal = {
    propertyId,
    day: new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" }),
    slot: "Lunch",
    menu: "Rice",
  };
  assert.equal((await post("mess", meal, other)).statusCode, 400);
  assert.equal((await post("mess", meal, resident)).statusCode, 403);
  const mealId = (await post("mess", meal, owner)).json().id;
  const elsewhere = (await post("properties", { name: "South" }, owner)).json()
    .id;
  const hidden = (
    await post("mess", { ...meal, propertyId: elsewhere }, owner)
  ).json().id;
  assert.equal((await get("mess", resident)).json().length, 1);
  const choice = { mealId, choice: "Eating" };
  assert.equal(
    (await post("mess/choice", { ...choice, mealId: hidden }, resident))
      .statusCode,
    409,
  );
  assert.equal((await post("mess/choice", choice, resident)).statusCode, 200);
  assert.equal(
    (await post("mess/serve", { stayId, mealId }, resident)).statusCode,
    403,
  );
  assert.equal(
    (await post("mess/serve", { stayId, mealId }, owner)).statusCode,
    200,
  );
  assert.equal(
    (await post("mess/serve", { stayId, mealId }, owner)).statusCode,
    409,
  );
  assert.equal((await post("mess/choice", choice, resident)).statusCode, 409);
  assert.equal(
    (await get("mess", resident)).json()[0].choices[0].choice,
    "Served",
  );
});
