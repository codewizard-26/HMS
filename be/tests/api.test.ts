import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { buildApi } from "../api.js";
import { db } from "../lib/db.js";
import { readdir, readFile } from "node:fs/promises";

test("owner workspace", async (t) => {
  const postgres = await PGlite.create();
  process.env.DATABASE_URL = "postgres://localhost/unused";
  t.mock.method(db(), "query", postgres.query.bind(postgres));
  const api = buildApi();
  t.after(async () => {
    await api.close();
    await db().end();

    await postgres.close();
  });
  for (const file of (await readdir("migrations")).sort())
    await postgres.exec(await readFile("migrations/" + file, "utf8"));
  const post = (path: string, payload: Record<string, string>, token = "") =>
    api.inject({
      url: "/api/" + path,
      method: "POST",
      payload,
      headers: { authorization: "Bearer " + token },
    });
  const get = (path: string, token: string) =>
    api.inject({
      url: "/api/" + path,
      headers: { authorization: "Bearer " + token },
    });
  const owner = {
    name: "Maple",
    email: "owner@example.org",
    password: "a-test-password",
  };
  const signup = await post("signup", owner);
  assert.equal(signup.statusCode, 200);
  const token = signup.json().token;
  assert.equal((await get("me", token)).json().name, "Maple");
  assert.equal((await post("signup", owner)).statusCode, 409);
  assert.equal(
    (await postgres.query("SELECT id FROM organizations")).rows.length,
    1,
  );
  assert.equal(
    (await post("login", { ...owner, password: "incorrect-password" }))
      .statusCode,
    401,
  );
  assert.equal((await post("login", owner)).statusCode, 200);
  await post("logout", {}, token);
  assert.equal((await get("me", token)).statusCode, 401);
});
