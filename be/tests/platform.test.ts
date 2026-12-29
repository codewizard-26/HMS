import test from "node:test";
import assert from "node:assert/strict";
import { occupiedRoom } from "./workspace.js";
import { hashPassword } from "../services/auth.js";
test("demo preview is limited to marked organizations and cannot be assigned by staff", async (t) => {
  const { owner, other, post, get, postgres } = await occupiedRoom(t);
  const email = "platform@example.org",
    password = "a-test-password";
  assert.equal(
    (await post("staff/invite", { email, role: "super_admin" }, owner))
      .statusCode,
    400,
  );
  assert.equal((await get("platform", owner)).statusCode, 403);
  assert.equal((await get("platform", other)).statusCode, 403);
  const account = await postgres.query<{ id: string }>(
    `
 INSERT INTO accounts(email,password_hash,role,organization_id)
 SELECT $1,$2,'super_admin',id FROM organizations WHERE name='Oak' RETURNING id`,
    [email, await hashPassword(password)],
  );
  const token = (await post("login", { email, password })).json().token;
  assert.deepEqual((await get("platform", token)).json(), []);
  await postgres.exec("UPDATE organizations SET is_demo=true WHERE name='Oak'");
  const list = (await get("platform", token)).json();
  assert.equal(list.length, 1);
  assert.equal(list[0].name, "Oak");
  assert.equal(list[0].residents, 1);
  assert.equal((await get("dues", token)).statusCode, 403);
  assert.equal(
    (
      await post(
        "staff/access",
        { id: account.rows[0].id, enabled: "false" },
        owner,
      )
    ).statusCode,
    404,
  );
});
