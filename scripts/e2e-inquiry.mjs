// Inquiry form test with precise ID selectors.
import { createRequire } from "node:module";
const require = createRequire("/home/z/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");

const BASE = "http://localhost:3000";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errs = [];
page.on("pageerror", (e) => errs.push(e.message.slice(0, 150)));

try {
  await page.goto(BASE + "/inquiry", { waitUntil: "networkidle" });
  await page.locator("#inq-name").fill("Test Person");
  await page.locator("#inq-contact").fill("test@example.com");
  await page.locator("#inq-brief").fill("I need a poster design for a December launch event.");
  // pick one design type (required)
  await page.getByRole("checkbox", { name: /Posters/i }).check();
  await page.screenshot({ path: "/tmp/e2e/inquiry-filled.png" });
  await page.getByRole("button", { name: "Save my request" }).click();
  await page.waitForTimeout(2500);
  const body = await page.textContent("body");
  const ok = /thank|received|success|we.ll|get back|saved/i.test(body);
  console.log("inquiry submit:", ok ? "SUCCESS" : "NO CONFIRMATION TEXT");
  await page.screenshot({ path: "/tmp/e2e/inquiry-after.png" });
  console.log("RESULT:", ok ? "PASS" : "FAIL");
} catch (e) {
  console.log("RESULT: FAIL —", e.message.split("\n")[0]);
} finally {
  console.log("PAGE ERRORS:", errs.length ? errs : "none");
  await browser.close();
}
