// Mobile + desktop checks of hero/footer backgrounds.
import { createRequire } from "node:module";
const require = createRequire("/home/z/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");

const BASE = "http://localhost:3000";
const browser = await chromium.launch();

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mobile.goto(BASE + "/", { waitUntil: "networkidle" });
await mobile.waitForTimeout(1200);
await mobile.screenshot({ path: "/tmp/m-hero.png" });
await mobile.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await mobile.waitForTimeout(1000);
await mobile.screenshot({ path: "/tmp/m-footer.png" });

const desk = await browser.newPage({ viewport: { width: 1512, height: 982 } });
await desk.goto(BASE + "/", { waitUntil: "networkidle" });
await desk.waitForTimeout(1200);
await desk.screenshot({ path: "/tmp/d-hero.png" });

await browser.close();
console.log("done");
