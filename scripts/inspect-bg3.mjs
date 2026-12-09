/* Inspect hero + footer background rendering state. */
import { createRequire } from "module";
const require = createRequire("/home/z/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const errors = [];
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") errors.push(`[${m.type()}] ${m.text()}`);
});
page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));

await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
await page.waitForTimeout(2500);

// Hero screenshot
await page.screenshot({ path: "/tmp/bg-hero.png", clip: { x: 0, y: 0, width: 1440, height: 900 } });

// Footer screenshot (scroll to bottom)
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.waitForTimeout(2500);
await page.screenshot({ path: "/tmp/bg-footer.png", clip: { x: 0, y: 0, width: 1440, height: 900 } });

// Diagnose canvas state
const diag = await page.evaluate(() => {
  const canvases = [...document.querySelectorAll("canvas")];
  return canvases.map((c, i) => {
    const rect = c.getBoundingClientRect();
    let nonBlank = "n/a";
    try {
      // For 2d canvases we can sample pixels; for tainted ones this throws
      const ctx2 = c.getContext("2d");
      if (ctx2) {
        const d = ctx2.getImageData(0, 0, c.width, c.height).data;
        let colored = 0;
        const total = c.width * c.height;
        for (let p = 0; p < d.length; p += 4) {
          const r = d[p], g = d[p + 1], b = d[p + 2];
          if (Math.abs(r - g) > 6 || Math.abs(g - b) > 6 || r + g + b > 60) colored++;
        }
        nonBlank = `${colored}/${total} (${((colored / total) * 100).toFixed(1)}%)`;
      }
    } catch (e) {
      nonBlank = "tainted:" + e.message.slice(0, 60);
    }
    return {
      idx: i,
      w: c.width,
      h: c.height,
      cssW: Math.round(rect.width),
      cssH: Math.round(rect.height),
      visible: rect.width > 0 && rect.height > 0,
      nonBlank,
      parentInfo: c.parentElement?.className?.slice?.(0, 80) ?? "",
    };
  });
});
console.log(JSON.stringify(diag, null, 2));
console.log("--- console/page errors ---");
console.log(errors.length ? errors.join("\n") : "(none)");
await browser.close();
