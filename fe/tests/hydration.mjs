import { chromium } from "playwright";
import assert from "node:assert/strict";

const origin = process.env.TEST_ORIGIN || "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const injected of [false, true]) {
    const page = await browser.newPage();
    const warnings = [];
    page.on("console", (message) => {
      if (/hydrat|didn't match|server rendered html/i.test(message.text()))
        warnings.push(message.type());
    });
    page.on("pageerror", () => warnings.push("page error"));
    if (injected)
      await page.addInitScript(() => {
        const observer = new MutationObserver(() => {
          for (const control of document.querySelectorAll(
            "form input:not([type=hidden]),form button",
          )) {
            if (!control.hasAttribute("fdprocessedid"))
              control.setAttribute("fdprocessedid", "extension");
          }
        });
        observer.observe(document, { childList: true, subtree: true });
      });
    for (const path of ["/", "/?signup=1", "/?join=1", "/account"]) {
      await page.goto(origin + path);
      await page.locator("form input[type=email]").waitFor();
      await page.waitForFunction(() =>
        Object.keys(document.querySelector("input[type=email]")).some((k) =>
          k.startsWith("__reactProps"),
        ),
      );
      await page.waitForTimeout(250);
      assert.equal(
        (await page.locator("[fdprocessedid]").count()) > 0,
        injected,
      );
      assert.deepEqual(warnings, [], path + " hydration");
    }
    await page.close();
    console.log(injected ? "Injected attributes passed" : "Clean forms passed");
  }
} finally {
  await browser.close();
}
