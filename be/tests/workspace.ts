import type { Mailer } from "../lib/mail.js";
import type { TestContext } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { readdir, readFile } from "node:fs/promises";
import { buildApi } from "../api.js";
import { pool } from "../lib/db.js";

export async function workspace(t: TestContext, mailer: Mailer | null = null) {
  const pg = await PGlite.create();
  process.env.DATABASE_URL = "postgres://localhost/unused";
  t.mock.method(pool(), "query", pg.query.bind(pg));
  t.mock.method(pool(), "connect", async () => ({
    query: pg.query.bind(pg),
    release() {},
  }));
  const api = buildApi(mailer);
  t.after(async () => {
    await api.close();
    await pool().end();
    await pg.close();
  });
  for (const file of (await readdir("migrations")).sort())
    await pg.exec(await readFile("migrations/" + file, "utf8"));
  const post = (path: string, payload: object, token = "") =>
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
  return { postgres: pg, post, get };
}

export async function occupiedRoom(t: TestContext) {
  const { post, get, postgres } = await workspace(t);
  const account = async (name: string) =>
    (
      await post("signup", {
        name,
        email: name + "@example.org",
        password: "a-test-password",
      })
    ).json().token as string;
  const owner = await account("Oak");
  const other = await account("Maple");
  const propertyId = (await post("properties", { name: "North" }, owner)).json()
    .id;
  const roomId = (
    await post("rooms", { propertyId, number: "201", capacity: "2" }, owner)
  ).json().id;
  const stayId = (
    await post("check-in", { roomId, resident: "Test Resident" }, owner)
  ).json().id;
  return { postgres, owner, other, roomId, stayId, get, post };
}

export async function residentRoom(t: TestContext) {
  const room = await occupiedRoom(t);
  const email = "resident@example.org";
  const code = (
    await room.post(
      "staff/invite",
      { role: "resident", email, stayId: room.stayId },
      room.owner,
    )
  ).json().code;
  const resident = (
    await room.post("join", { email, code, password: "a-test-password" })
  ).json().token as string;
  return { ...room, resident };
}
