// Capture hero + footer states for inspection.
import { createRequire } from "node:module";
const require = createRequire("/home/z/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");

const BASE = "http://localhost:3000";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

// hero
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.screenshot({ path: "/tmp/bg-hero.png" });

// full page bottom (footer)
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.waitForTimeout(1200);
await page.screenshot({ path: "/tmp/bg-footer.png" });

// footer edge transition (scrim boundary)
await page.evaluate(() => {
  const f = document.querySelector("footer");
  if (f) {
    const y = f.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, y - 260);
  }
});
await page.waitForTimeout(1200);
await page.screenshot({ path: "/tmp/bg-footer-edge.png" });

// canvas info
const info = await page.evaluate(() => {
  const c = document.querySelector("footer canvas");
  if (!c) return "no canvas";
  const r = c.getBoundingClientRect();
  return JSON.stringify({
    w: Math.round(r.width), h: Math.round(r.height),
    cw: c.width, ch: c.height,
    display: getComputedStyle(c).display,
  });
});
console.log("canvas:", info);
await browser.close();
