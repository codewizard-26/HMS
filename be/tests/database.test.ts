import assert from "node:assert/strict";
import test from "node:test";
import { getTableColumns, getTableName, is, Table } from "drizzle-orm";
import * as schema from "../db/schema.js";
import { databaseFailure } from "../lib/db-errors.js";
import { workspace } from "./workspace.js";

test("Drizzle column names, types and nullability match the SQL migrations", async (t) => {
  const { postgres } = await workspace(t);
  const { rows } = await postgres.query<{ signature: string }>(`
    SELECT table_name || '.' || column_name || ' ' || data_type || ' ' || is_nullable AS signature
    FROM information_schema.columns WHERE table_schema = 'public'
  `);
  const mapped = Object.values(schema).flatMap((table) => {
    if (!is(table, Table)) return [];
    return Object.values(getTableColumns(table)).map(
      (column) =>
        `${getTableName(table)}.${column.name} ${column.getSQLType()} ${column.notNull ? "NO" : "YES"}`,
    );
  });
  assert.deepEqual(mapped.sort(), rows.map((row) => row.signature).sort());
});

test("wrapped PostgreSQL errors expose only safe responses", () => {
  const wrapped = (code: string) =>
    new Error("sensitive query", { cause: { code } });
  assert.deepEqual(databaseFailure(wrapped("23505")), {
    status: 409,
    error: "duplicate",
  });
  assert.deepEqual(databaseFailure(wrapped("ENOTFOUND")), {
    status: 503,
    error: "unavailable",
  });
  assert.equal(databaseFailure(wrapped("42601")), undefined);
});
