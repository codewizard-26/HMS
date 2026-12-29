import { createServer } from "node:http";
import next from "next";
process.env.API_URL = "http://127.0.0.1:4311";
process.env.NODE_ENV = "production";
const server = createServer();
const app = next({
  dev: false,
  dir: process.cwd(),
  hostname: "127.0.0.1",
  port: 4310,
});
await app.prepare();
server.on("request", app.getRequestHandler());
server.listen(4310, "127.0.0.1");
