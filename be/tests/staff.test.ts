import test from "node:test";
import assert from "node:assert/strict";
import { occupiedRoom } from "./workspace.js";

test("invite redemption, permission boundaries and session revocation", async (t) => {
  const { owner, other, post, get, roomId } = await occupiedRoom(t);
  const email = "warden@example.org";
  const password = "staff-password";
  const invite = { email, role: "warden" };
  assert.equal(
    (await post("staff/invite", { email, role: "owner" }, owner)).statusCode,
    400,
  );
  const first = (await post("staff/invite", invite, owner)).json().code;
  const code = (await post("staff/invite", invite, owner)).json().code;
  assert.equal(
    (await post("join", { email, password, code: first })).statusCode,
    400,
  );
  assert.equal(
    (await post("join", { email: "fake@example.org", password, code }))
      .statusCode,
    400,
  );
  const join = { email, password, code, role: "owner" };
  const warden = (await post("join", join)).json().token;
  assert.equal((await post("join", join)).statusCode, 400);
  assert.equal((await get("me", warden)).json().role, "warden");
  assert.equal((await get("staff", warden)).statusCode, 403);
  assert.equal((await post("staff/invite", invite, warden)).statusCode, 403);
  assert.equal((await get("dues", warden)).statusCode, 403);
  assert.equal(
    (await post("properties", { name: "Test" }, warden)).statusCode,
    403,
  );
  assert.equal(
    (await post("check-in", { roomId, resident: "Sam" }, warden)).statusCode,
    200,
  );
  assert.equal((await get("tickets", warden)).statusCode, 200);
  const id = (await get("staff", owner)).json().members[0].id;
  const disable = { id, enabled: "false" };
  assert.equal((await post("staff/access", disable, other)).statusCode, 404);
  assert.equal((await post("staff/access", disable, owner)).statusCode, 200);
  assert.equal((await get("me", warden)).statusCode, 401);
  assert.equal((await post("login", { email, password })).statusCode, 401);
  assert.equal(
    (await post("staff/access", { id, enabled: "true" }, owner)).statusCode,
    200,
  );
  assert.equal((await get("me", warden)).statusCode, 401);
  assert.equal((await post("login", { email, password })).statusCode, 200);

  const finance = { email: "finance@example.org", role: "accountant" };
  const issue = async () =>
    (await post("staff/invite", finance, owner)).json().code;
  const cancelled = await issue();
  const pending = (await get("staff", owner)).json().pending[0];
  assert.equal(
    (await post("staff/cancel", { id: pending.id }, other)).statusCode,
    404,
  );
  await post("staff/cancel", { id: pending.id }, owner);
  assert.equal(
    (await post("join", { ...finance, password, code: cancelled })).statusCode,
    400,
  );
  const accountant = (
    await post("join", { ...finance, password, code: await issue() })
  ).json().token;
  assert.equal((await get("dues", accountant)).statusCode, 200);
  assert.equal((await get("tickets", accountant)).statusCode, 403);
  assert.equal((await post("check-out", {}, accountant)).statusCode, 403);
});
