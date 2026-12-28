import { smtpMailer } from "./lib/mail.js";
import { buildApi } from "./api.js";
if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL in .env.local");
await buildApi(smtpMailer()).listen({
  port: Number(process.env.API_PORT || 4000),
  host: "127.0.0.1",
});
