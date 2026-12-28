import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { occupiedRoom } from "./workspace.js";

test("dues and receipts remain scoped, exact and available after checkout", async (t) => {
  const { owner, other, stayId, get, post } = await occupiedRoom(t);
  const charge = {
    requestId: randomUUID(),
    stayId,
    amount: "900.50",
    dueOn: "2027-02-01",
    description: "January rent",
  };
  assert.equal((await get("dues", "")).statusCode, 401);
  assert.equal((await post("dues", charge, other)).statusCode, 404);
  for (const amount of ["0", "0.001", "-1", "1e2", "10000000"])
    assert.equal(
      (await post("dues", { ...charge, amount }, owner)).statusCode,
      400,
    );
  const dueId = (await post("dues", charge, owner)).json().id;
  assert.ok(dueId);
  assert.equal((await post("dues", charge, owner)).statusCode, 409);
  const payment = {
    dueId,
    amount: "300.25",
    method: "Cash",
    requestId: randomUUID(),
  };
  assert.equal((await post("receipts", payment, other)).statusCode, 409);
  assert.equal((await post("receipts", payment, owner)).statusCode, 200);
  assert.equal((await post("receipts", payment, owner)).statusCode, 409);
  const ledger = async () => (await get("dues", owner)).json()[0];
  assert.equal((await ledger()).paid, 30025);
  assert.deepEqual((await get("dues", other)).json(), []);
  await post("check-out", { id: stayId }, owner);
  assert.equal(
    (await post("dues", { ...charge, requestId: randomUUID() }, owner))
      .statusCode,
    404,
  );
  const final = { ...payment, requestId: randomUUID(), method: "UPI" };
  assert.equal(
    (await post("receipts", { ...final, amount: "600.26" }, owner)).statusCode,
    409,
  );
  assert.equal(
    (await post("receipts", { ...final, amount: "600.25" }, owner)).statusCode,
    200,
  );
  const settled = await ledger();
  assert.equal(settled.paid, 90050);
  assert.equal(settled.receipts.length, 2);
  assert.equal(settled.receipts[0].method, "UPI");
});
