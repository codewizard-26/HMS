import { residentRoom, workspace } from "./workspace.js";
import test from "node:test";
import assert from "node:assert/strict";
test("read and write authorization across roles", async (t) => {
  const { owner, resident, get, post } = await residentRoom(t);
  async function join(role: string) {
    const email = role + "@example.org";
    const { code } = (
      await post("staff/invite", { email, role }, owner)
    ).json();
    return (
      await post("join", { email, code, password: "test-password" })
    ).json().token as string;
  }
  const warden = await join("warden"),
    accountant = await join("accountant");
  const roles = { owner, warden, accountant, resident };
  const access: Record<string, string[]> = {
    owner: [
      "reports",
      "subscription",
      "staff",
      "inventory",
      "stays",
      "tickets",
      "attendance",
      "visitors",
      "mess",
      "dues",
    ],
    warden: ["inventory", "stays", "tickets", "attendance", "visitors", "mess"],
    resident: ["portal", "attendance", "visitors", "mess"],
    accountant: ["dues", "stays"],
  };
  for (const [role, token] of Object.entries(roles)) {
    for (const path of new Set([...Object.values(access).flat(), "platform"])) {
      const response = await get(path, token);
      assert.equal(
        response.statusCode,
        access[role].includes(path) ? 200 : 403,
        role + " GET " + path,
      );
    }
  }
  const writes: [string[], string[]][] = [
    [
      [
        "properties",
        "rooms",
        "staff/invite",
        "staff/access",
        "staff/cancel",
        "subscription",
      ],
      ["owner"],
    ],
    [
      ["receipts", "dues"],
      ["owner", "accountant"],
    ],
    [
      [
        "tickets",
        "tickets/update",
        "attendance",
        "check-in",
        "check-out",
        "leave/review",
        "visitors/update",
        "mess",
        "mess/serve",
      ],
      ["owner", "warden"],
    ],
    [["leave", "mess/choice", "portal/complaints"], ["resident"]],
    [["visitors"], ["owner", "warden", "resident"]],
  ];
  for (const [paths, allowed] of writes)
    for (const path of paths) {
      assert.equal((await post(path, {})).statusCode, 401, path);
      for (const [role, token] of Object.entries(roles))
        if (!allowed.includes(role)) {
          assert.equal(
            (await post(path, {}, token)).statusCode,
            403,
            role + " POST " + path,
          );
        }
    }
});

test("health checks distinguish an unavailable schema from a live API", async (t) => {
  const { api, postgres } = await workspace(t);
  assert.equal((await api.inject("/health/live")).statusCode, 200);
  assert.equal((await api.inject("/health/ready")).statusCode, 200);
  await postgres.exec(
    "ALTER TABLE organizations RENAME COLUMN is_demo TO unavailable",
  );
  assert.equal((await api.inject("/health/ready")).statusCode, 503);
  assert.equal((await api.inject("/health/live")).statusCode, 200);
});
