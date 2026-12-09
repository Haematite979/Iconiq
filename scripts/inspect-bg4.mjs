/* Test hero+footer backgrounds under different conditions:
   desktop / mobile / reduced-motion. Reports canvas pixel coverage. */
import { createRequire } from "module";
const require = createRequire("/home/z/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");

const scenarios = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, reducedMotion: null },
  { name: "mobile", viewport: { width: 390, height: 844 }, reducedMotion: null, isMobile: true },
  { name: "reduced-motion", viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" },
];

const browser = await chromium.launch();
for (const sc of scenarios) {
  const ctx = await browser.newContext({
    viewport: sc.viewport,
    isMobile: !!sc.isMobile,
    hasTouch: !!sc.isMobile,
    reducedMotion: sc.reducedMotion ?? "no-preference",
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`[console] ${m.text()}`); });

  await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `/tmp/bg-${sc.name}-hero.png`, clip: { x: 0, y: 0, width: sc.viewport.width, height: Math.min(sc.viewport.height, 900) } });

  const heroDiag = await page.evaluate(() => {
    const c = document.querySelector("section canvas");
    if (!c) return { found: false };
    const rect = c.getBoundingClientRect();
    let pct = "n/a";
    try {
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let colored = 0;
      for (let p = 0; p < d.length; p += 4) {
        if (d[p] + d[p + 1] + d[p + 2] > 60 || Math.abs(d[p] - d[p + 2]) > 6) colored++;
      }
      pct = ((colored / (c.width * c.height)) * 100).toFixed(1) + "%";
    } catch (e) { pct = "err " + e.message.slice(0, 40); }
    return { found: true, w: c.width, h: c.height, cssW: Math.round(rect.width), cssH: Math.round(rect.height), painted: pct };
  });

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `/tmp/bg-${sc.name}-footer.png`, clip: { x: 0, y: 0, width: sc.viewport.width, height: Math.min(sc.viewport.height, 900) } });

  const footerDiag = await page.evaluate(() => {
    const cs = [...document.querySelectorAll("footer canvas")];
    if (!cs.length) return { found: false };
    const c = cs[0];
    const rect = c.getBoundingClientRect();
    let pct = "n/a";
    try {
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let colored = 0;
      for (let p = 0; p < d.length; p += 4) {
        if (d[p] + d[p + 1] + d[p + 2] > 60 || Math.abs(d[p] - d[p + 2]) > 6) colored++;
      }
      pct = ((colored / (c.width * c.height)) * 100).toFixed(1) + "%";
    } catch (e) { pct = "err " + e.message.slice(0, 40); }
    return { found: true, w: c.width, h: c.height, cssW: Math.round(rect.width), cssH: Math.round(rect.height), painted: pct };
  });

  console.log(`=== ${sc.name} ===`);
  console.log("hero canvas:", JSON.stringify(heroDiag));
  console.log("footer canvas:", JSON.stringify(footerDiag));
  console.log("errors:", errors.length ? errors.join(" | ") : "(none)");
  await ctx.close();
}
await browser.close();
