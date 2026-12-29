import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { buildApi } from "../dist/api.js";
import { closeDatabase } from "../dist/lib/db.js";

// Called exclusively by the disposable PostgreSQL drill.
export async function exerciseApi(url) {
  assert.equal(new URL(url).hostname, "127.0.0.1");
  process.env.DATABASE_URL = url;
  const api = buildApi();
  try {
    const request = async (path, payload, token = "", expected = 200) => {
      const response = await api.inject({
        url: "/api/" + path,
        method: payload ? "POST" : "GET",
        payload,
        headers: { authorization: "Bearer " + token },
      });
      assert.equal(
        response.statusCode,
        expected,
        path + " returned " + response.statusCode,
      );
      return response.json();
    };
    const signup = {
      name: "Harbor",
      email: "owner@drill.example",
      password: randomBytes(16).toString("hex"),
    };
    const { token } = await request("signup", signup);
    await request("signup", signup, "", 409);
    const { id: propertyId } = await request(
      "properties",
      { name: "North" },
      token,
    );
    const { id: roomId } = await request(
      "rooms",
      { propertyId, number: "201", capacity: 1 },
      token,
    );
    const stay = { roomId, resident: "Test resident" };
    const attempts = await Promise.all(
      [1, 2].map(() =>
        api.inject({
          url: "/api/check-in",
          method: "POST",
          payload: stay,
          headers: { authorization: "Bearer " + token },
        }),
      ),
    );
    assert.deepEqual(attempts.map((r) => r.statusCode).sort(), [200, 409]);
    const inventory = await request("inventory", undefined, token);
    assert.equal(inventory.rooms[0].occupied, 1);
    console.log(
      "Drizzle PostgreSQL signup, rollback, and concurrent check-in passed",
    );
  } finally {
    await api.close();
    await closeDatabase();
  }
}
