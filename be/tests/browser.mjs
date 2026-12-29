import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../dist/db/schema.js";
import { chromium } from "playwright";
import { PGlite } from "@electric-sql/pglite";
import { readdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { buildApi } from "../dist/api.js";
import { useLocalDatabase, closeDatabase } from "../dist/lib/db.js";
import next from "next";
import assert from "node:assert/strict";
import { resolve } from "node:path";

process.env.DATABASE_URL = "postgres://localhost/unused";
process.env.NODE_ENV = "production";
const pg = await PGlite.create();
useLocalDatabase(drizzle(pg, { schema }));
for (const file of (await readdir("migrations")).sort())
  await pg.exec(await readFile("migrations/" + file, "utf8"));
const api = buildApi();
process.env.API_URL = await api.listen({ host: "127.0.0.1", port: 0 });
const server = createServer();
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const app = next({
  dev: false,
  dir: resolve("../fe"),
  hostname: "127.0.0.1",
  port: server.address().port,
});
await app.prepare();
server.on("request", app.getRequestHandler());
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(7000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const fill = (name, value) =>
    page.locator('input[name="' + name + '"]').fill(value);
  await page.goto("http://127.0.0.1:" + server.address().port + "/?signup=1");
  await fill("name", "Maple Group");
  await fill("email", "test@example.org");
  await fill("password", "example-password");
  await click("Create workspace");
  await page.getByRole("heading", { name: "Maple Group" }).waitFor();
  await fill("name", "Oak");
  await click("Add property");
  await fill("number", "101");
  await fill("capacity", "2");
  await click("Add room");
  await fill("resident", "Sample Resident");
  await click("Check in");
  await page.getByText("Sample Resident").waitFor();
  await page.setViewportSize({ width: 375, height: 800 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );

  await page.getByRole("link", { name: "Dues" }).click();
  await page.locator("select[name=stayId]").selectOption({ index: 1 });
  await fill("description", "January rent");
  await fill("amount", "3500.50");
  await click("Add charge");
  await page.getByText("Record payment").click();
  await page.getByLabel("Amount received", { exact: false }).fill("2500");
  await click("Save receipt");
  await page.getByText("₹1,000.50 left").waitFor();
  await page.getByRole("link", { name: "View receipt" }).click();
  await page.getByText("₹2,500.00").waitFor();
  await page.getByRole("link", { name: "Back to dues" }).click();

  await page.getByRole("link", { name: "Tickets" }).click();
  await page.locator("select[name=stayId]").selectOption({ index: 1 });
  await fill("title", "Fan needs repair");
  await click("Create ticket");
  await page.getByText("Update ticket").click();
  await page.locator("select[name=status]").selectOption("Resolved");
  await fill("assignee", "Electrician");
  await page.getByLabel("Update note").fill("Repaired fan");
  await click("Save update");
  await page.getByText("Resolved tickets (1)").click();
  await page.getByText("History (1)").click();
  await page.getByText("Repaired fan").waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.getByRole("link", { name: "Overview" }).click();

  await page.getByRole("link", { name: "Staff" }).click();
  await fill("email", "resident@example.org");
  await page.locator("select[name=role]").selectOption("resident");
  await page.locator("select[name=stayId]").selectOption({ index: 1 });
  await click("Create invite");
  const residentCode = await page.locator("code").innerText();
  const resident = await browser.newPage({
    viewport: { width: 375, height: 800 },
  });
  resident.setDefaultTimeout(8000);
  await resident.goto(new URL("/?join=1", page.url()).href);
  await resident.getByLabel("Invite code").fill(residentCode);
  await resident.getByLabel("Email address").fill("resident@example.org");
  await resident.locator("input[name=password]").fill("resident-password");
  await resident.getByRole("button", { name: "Join workspace" }).click();
  await resident.getByText("₹1,000.50 left").waitFor();
  await resident.getByLabel("Issue").fill("Window latch");
  await resident.getByRole("button", { name: "Submit complaint" }).click();
  await resident.getByText("Window latch").waitFor();
  const day = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Kolkata",
  });
  await resident.getByRole("link", { name: "Attendance" }).click();
  await resident.getByLabel("First day").fill(day);
  await resident.getByLabel("Last day").fill(day);
  await resident.getByLabel("Reason").fill("Family visit");
  await resident.getByRole("button", { name: "Request leave" }).click();
  await resident.getByText("Pending").waitFor();
  await page.getByRole("link", { name: "Attendance" }).click();
  await click("Approve");
  await page.getByText("Approved leave").waitFor();
  await click("Absent");
  await page.getByRole("button", { name: "Absent", disabled: true }).waitFor();
  await resident.reload();

  await resident.getByText("Approved leave").waitFor();
  await resident.getByRole("link", { name: "Visitors" }).click();
  await resident.getByLabel("Visitor name").fill("Alex");
  await resident.getByLabel("Purpose").fill("Family visit");
  await resident.getByRole("button", { name: "Request visit" }).click();
  await resident.getByText("Alex · Pending").waitFor();
  await page.getByRole("link", { name: "Visitors" }).click();
  await click("Approve visit");
  await click("Record arrival");
  await click("Record exit");

  await page.getByText("Alex · Left").waitFor();
  await page.getByRole("link", { name: "Mess", exact: true }).click();
  await page.getByLabel("Menu", { exact: true }).fill("Idli and sambar");
  await click("Publish menu");
  await page.getByText("Idli and sambar").waitFor();
  await resident.getByRole("link", { name: "Mess", exact: true }).click();
  await resident.getByRole("button", { name: "Count me in" }).click();
  await resident.getByText("Eating", { exact: true }).waitFor();
  await page.reload();
  await page.getByText("Serving register").click();
  await click("Mark served");
  await page.getByText(/1 served/).waitFor();

  await page.getByRole("link", { name: "Overview" }).click();
  await page.locator("summary").first().click();
  await click("Confirm checkout");
  await page.getByText("Past stays (1)").waitFor();
  await resident.reload();
  await resident.getByRole("heading", { name: "Welcome back" }).waitFor();
  await resident.close();

  await page.getByRole("link", { name: "Staff" }).click();
  await fill("email", "staff@example.org");
  await click("Create invite");
  const code = await page.locator("code").innerText();
  const staff = await browser.newPage();
  staff.setDefaultTimeout(7000);
  await staff.goto(new URL("/", page.url()).href);
  await staff.getByText("Join with an invite code").click();
  await staff.getByLabel("Invite code").fill(code);
  await staff.getByLabel("Email address").fill("staff@example.org");
  await staff.locator("input[name=password]").fill("new-staff-password");
  await staff.getByRole("button", { name: "Join workspace" }).click();
  await staff.getByRole("link", { name: "Tickets" }).waitFor();
  assert.equal(await staff.getByRole("link", { name: "Dues" }).count(), 0);
  await page.reload();
  await click("Disable access");
  await page.getByText("warden · Disabled").waitFor();
  await staff.reload();
  await staff.getByRole("heading", { name: "Welcome back" }).waitFor();
  await staff.close();

  await page.getByRole("link", { name: "Subscription" }).click();
  await page.getByRole("combobox", { name: "Cycle" }).selectOption("Annual");
  await click("Save preferences");
  await page.locator("dd").filter({ hasText: "Annual" }).waitFor();
  await page.locator("dd").filter({ hasText: "Disabled" }).waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.getByRole("link", { name: "Reports" }).click();
  await page.getByText("₹2,500.00 collected").waitFor();
  await page.getByText("Payment recorded", { exact: true }).waitFor();
  await page.getByRole("link", { name: "7 days", exact: true }).click();
  await page.getByText("Collected · 7 days").waitFor();
  await click("Sign out");
  await page.getByRole("heading", { name: "Welcome back" }).waitFor();

  const inbox = [];
  api.mailer = async (_email, _purpose, code) => {
    inbox.push(code);
  };
  const email = "test@example.org";
  const enterCode = async () => {
    await fill("email", email);
    await click("Send code");
    await page.getByLabel("One-time code").waitFor();
    for (let i = 0; !inbox.length && i < 100; i++)
      await new Promise((done) => setTimeout(done, 10));
    await fill("code", inbox.shift());
  };
  await fill("email", email);
  await fill("password", "example-password");
  await click("Sign in");
  await page.getByText("Verify your email", { exact: true }).first().waitFor();
  await enterCode();
  await click("Verify email");
  await page.getByText("Email verified. Sign in to continue.").waitFor();
  await page.getByText("Forgot password?").click();
  await enterCode();
  await fill("password", "updated-example-password");
  await click("Update password");
  await page
    .getByText("Password updated. Sign in with your new password.")
    .waitFor();
  await fill("email", email);
  await fill("password", "updated-example-password");
  await click("Sign in");
  await page.getByRole("heading", { name: "Maple Group" }).waitFor();
  console.log("Owner, resident, staff and account recovery workflows passed");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
  await app.close();
  await api.close();
  await pg.close();
}
