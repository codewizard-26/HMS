import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const accounts = [
  ["admin", "Platform"],
  ["owner", "Maple Grove Hostels"],
  ["warden", "Maple Grove Hostels"],
  ["accountant", "Dues"],
  ["resident", "My stay"],
];
const logins = await readFile("../DEMO.local.md", "utf8");
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [user, title] of accounts) {
    const email = user + "@haven.example.com";
    const password = logins.split("| " + email + " | ")[1]?.split(" |")[0];
    assert.ok(password);
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(10000);
    await page.goto("http://127.0.0.1:4310");
    await page.getByLabel("Email address").fill(email);
    await page.locator("input[name=password]").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByRole("heading", { name: title, exact: true }).waitFor();
    if (user === "owner")
      await page.getByRole("link", { name: "Staff", exact: true }).waitFor();
    if (user === "warden")
      assert.equal(
        await page.getByRole("link", { name: "Staff", exact: true }).count(),
        0,
      );
    if (user === "admin")
      await page.getByText(/^super admin$/i).waitFor();
    if (user === "resident") await page.getByText("₹3,500.00 left").waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByRole("heading", { name: "Welcome back" }).waitFor();
    console.log(user, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
