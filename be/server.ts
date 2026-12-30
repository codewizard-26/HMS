import { sql } from "drizzle-orm";
import { smtpMailer } from "./lib/mail.js";
import { buildApi } from "./api.js";
import { db, closeDatabase } from "./lib/db.js";
if (process.argv.includes("--production")) process.env.NODE_ENV = "production";
if (!process.env.DATABASE_URL)
  throw Error("Set DATABASE_URL before starting the API");
const api = buildApi(smtpMailer());
api.addHook("onClose", async () => closeDatabase());
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.once(signal, () => {
    void api.close().catch(() => {
      process.exitCode = 1;
    });
  });
const address = await api.listen({
  port: Number(process.env.API_PORT || 4000),
  host: "127.0.0.1",
});
console.log("API listening at", address);

// Start the first TLS handshake before the initial sign-in, without blocking liveness.
void db()
  .execute(sql`select 1`)
  .catch(() => console.warn("Database warm-up failed. Check /health/ready."));
