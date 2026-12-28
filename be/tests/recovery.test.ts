import test from "node:test";
import assert from "node:assert/strict";
import { workspace } from "./workspace.js";
test("verification and resets require fresh email proof and invalidate sessions", async (t) => {
  const inbox: string[] = [];
  const { post, get, postgres } = await workspace(
    t,
    async (_email, _purpose, code) => {
      inbox.push(code);
    },
  );
  const email = "owner@example.org",
    password = "example-password";
  const registration = await post("signup", { name: "Oak", email, password });
  assert.deepEqual(registration.json(), { verificationRequired: true });
  assert.equal(
    (await post("login", { email, password })).json().verificationRequired,
    true,
  );
  const request = async (purpose: string) => {
    const n = inbox.length;
    assert.equal((await post("codes", { email, purpose })).statusCode, 202);
    for (let i = 0; i < 100 && n === inbox.length; i++)
      await new Promise((resolve) => setTimeout(resolve, 10));
    assert.ok(inbox[n]);
    return inbox[n];
  };
  const code = await request("verify");
  assert.equal(
    (await post("codes/confirm", { email, code, purpose: "reset", password }))
      .statusCode,
    400,
  );
  assert.equal(
    (await post("codes/confirm", { email, code, purpose: "verify" }))
      .statusCode,
    200,
  );
  assert.equal(
    (await post("codes/confirm", { email, code, purpose: "verify" }))
      .statusCode,
    400,
  );
  const token = (await post("login", { email, password })).json().token;
  assert.equal((await get("me", token)).statusCode, 200);
  const old = await request("reset");
  await postgres.exec(
    "UPDATE account_codes SET expires_at=now()-interval '1 minute',issued_at=now()-interval '25 minutes'",
  );
  const reset = { email, purpose: "reset", password: "updated-password" };
  assert.equal(
    (await post("codes/confirm", { ...reset, code: old })).statusCode,
    400,
  );
  const fresh = { ...reset, code: await request("reset") };
  assert.equal((await post("codes/confirm", fresh)).statusCode, 200);
  assert.equal((await post("codes/confirm", fresh)).statusCode, 400);
  assert.equal((await get("me", token)).statusCode, 401);
  assert.equal((await post("login", { email, password })).statusCode, 401);
  assert.ok((await post("login", reset)).json().token);
});
