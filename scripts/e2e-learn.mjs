// Focused learn page test: wait for final lesson URL, check content + progress toggle.
import { createRequire } from "node:module";
const require = createRequire("/home/z/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");

const BASE = "http://localhost:3000";
const errs = [];
const consoleErrs = [];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
page.on("console", (m) => {
  if (m.type() === "error") consoleErrs.push(m.text().slice(0, 200));
});

try {
  await page.goto(BASE + "/login", { waitUntil: "networkidle" });
  await page.getByLabel("Email").fill("student@iconiq.design");
  await page.getByLabel("Password").fill("student123");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/account", { timeout: 15000 });

  await page.goto(BASE + "/courses/design-fundamentals/learn", { waitUntil: "networkidle" });
  // wait until URL is the lesson route (past the redirect)
  await page.waitForURL(/\/learn\/.+/, { timeout: 15000 });
  await page.waitForLoadState("networkidle");
  console.log("final url:", page.url());

  const h1 = await page.getByRole("heading", { level: 1 }).first().textContent();
  console.log("h1:", h1?.trim().slice(0, 60));

  const mark = page.getByRole("button", { name: /Mark complete/i });
  console.log("mark-complete button count:", await mark.count());
  await mark.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "/tmp/e2e/learn-final.png", fullPage: false });

  await mark.click();
  await page.waitForTimeout(1200);
  const undone = await page.getByRole("button", { name: /Completed — undo/i }).count();
  console.log("after click, completed state:", undone === 1 ? "SAVED" : "NOT SAVED");
  await page.screenshot({ path: "/tmp/e2e/learn-completed.png" });

  // undo to restore clean state
  await page.getByRole("button", { name: /Completed — undo/i }).click();
  await page.waitForTimeout(1200);
  console.log("undone:", (await page.getByRole("button", { name: /Mark complete/i }).count()) === 1);

  console.log("\nRESULT: PASS");
} catch (e) {
  await page.screenshot({ path: "/tmp/e2e/learn-FAIL.png" }).catch(() => {});
  console.log("\nRESULT: FAIL —", e.message.split("\n")[0]);
  console.log("url:", page.url());
} finally {
  console.log("PAGE ERRORS:", errs.length ? errs : "none");
  console.log("CONSOLE ERRORS:", consoleErrs.length ? consoleErrs : "none");
  await browser.close();
}
