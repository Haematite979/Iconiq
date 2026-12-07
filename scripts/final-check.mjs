// Final check: console errors on home + mobile hero/footer shots.
import { createRequire } from "node:module";
const require = createRequire("/home/z/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");

const BASE = "http://localhost:3000";
const browser = await chromium.launch();
const errs = [];
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on("pageerror", (e) => errs.push("pageerror: " + e.message.slice(0, 150)));
page.on("console", (m) => {
  if (m.type() === "error") errs.push("console: " + m.text().slice(0, 150));
});

await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.screenshot({ path: "/tmp/final-m-hero.png" });
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.waitForTimeout(1200);
await page.screenshot({ path: "/tmp/final-m-footer.png" });

console.log("ERRORS:", errs.length ? errs : "none");
await browser.close();
