/* Verify portfolio page: item count, filters, image loading + footer base blur state. */
import { createRequire } from "module";
const require = createRequire("/home/z/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(`[console] ${m.text()}`); });

await page.goto("http://localhost:3000/portfolio", { waitUntil: "networkidle" });
await page.waitForTimeout(2000);

const count = await page.locator("[role='group'] ~ div button").count();
const chips = await page.locator("[role='group'] button").allTextContents();
const imgs = await page.evaluate(() =>
  [...document.querySelectorAll("img")].map((i) => ({
    src: i.getAttribute("src")?.slice(0, 60),
    loaded: i.complete && i.naturalWidth > 0,
  }))
);
console.log("cards:", count);
console.log("filter chips:", JSON.stringify(chips));
console.log("broken imgs:", imgs.filter((i) => !i.loaded).length, "of", imgs.length);

await page.screenshot({ path: "/tmp/portfolio-top.png", clip: { x: 0, y: 0, width: 1440, height: 900 } });
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.waitForTimeout(1500);
await page.screenshot({ path: "/tmp/portfolio-bottom-footer.png" });

console.log("errors:", errors.length ? errors.join(" | ") : "(none)");
await browser.close();
