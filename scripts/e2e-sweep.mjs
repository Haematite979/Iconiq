// Full site sweep with Playwright: screenshots + console/page error collection
// for every public page, plus inquiry form submission test.
import { createRequire } from "node:module";
const require = createRequire("/home/z/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");

const BASE = "http://localhost:3000";
const ROUTES = ["/", "/services", "/portfolio", "/courses", "/courses/design-fundamentals", "/inquiry", "/login", "/signup"];
const consoleErrs = [];
const pageErrs = [];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on("pageerror", (e) => pageErrs.push(e.message.slice(0, 150)));
page.on("console", (m) => {
  if (m.type() === "error") consoleErrs.push(`[${page.url().replace(BASE, "")}] ${m.text().slice(0, 150)}`);
});

for (const r of ROUTES) {
  await page.goto(BASE + r, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  const name = r === "/" ? "home" : r.replaceAll("/", "_").slice(1);
  await page.screenshot({ path: `/tmp/e2e/pg-${name}.png` });
  console.log("shot", r);
}

// inquiry form flow
try {
  await page.goto(BASE + "/inquiry", { waitUntil: "networkidle" });
  await page.getByLabel("Name").fill("Test Person");
  await page.getByLabel("Email").fill("test@example.com");
  const msg = page.getByLabel(/Message|Brief|Details/i).first();
  await msg.fill("I need a poster design for a launch event in December.");
  await page.screenshot({ path: "/tmp/e2e/pg-inquiry-filled.png" });
  await page.getByRole("button", { name: /Send|Submit/i }).click();
  await page.waitForTimeout(2500);
  const body = await page.textContent("body");
  const ok = /thank|received|success|we.ll|get back/i.test(body);
  console.log("inquiry submit:", ok ? "SUCCESS" : "NO SUCCESS TEXT");
  await page.screenshot({ path: "/tmp/e2e/pg-inquiry-after.png" });
} catch (e) {
  console.log("inquiry submit: FAIL —", e.message.split("\n")[0]);
}

console.log("\nPAGE ERRORS:", pageErrs.length ? pageErrs : "none");
console.log("CONSOLE ERRORS:", consoleErrs.length ? consoleErrs : "none");
await browser.close();
