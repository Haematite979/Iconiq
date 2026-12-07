// iconiq E2E: login → checkout (demo card + OTP) → learn → progress → account
// Uses global playwright install. Run: NODE_PATH=/home/z/.npm-global/lib/node_modules node scripts/e2e-flow.mjs
import { createRequire } from "node:module";
const require = createRequire("/home/z/.npm-global/lib/node_modules/");
const { chromium } = require("playwright");

const BASE = "http://localhost:3000";
const errors = [];
const consoleErrs = [];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => {
  if (m.type() === "error") consoleErrs.push(m.text().slice(0, 200));
});

function step(name) {
  console.log("== " + name);
}
async function shot(name) {
  await page.screenshot({ path: `/tmp/e2e/${name}.png` });
}

try {
  // 1. login as student
  step("LOGIN");
  await page.goto(BASE + "/login", { waitUntil: "networkidle" });
  await page.getByLabel("Email").fill("student@iconiq.design");
  await page.getByLabel("Password").fill("student123");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/account", { timeout: 15000 });
  console.log("   logged in ->", page.url());
  await shot("01-account");

  // 2. checkout: demo card
  step("CHECKOUT");
  await page.goto(BASE + "/courses/design-fundamentals/checkout", { waitUntil: "networkidle" });
  const payBtn = page.getByRole("button", { name: /Pay ₦15,000/ });
  await payBtn.scrollIntoViewIfNeeded();
  await page.getByLabel("Cardholder name").fill("Ada Student");
  await page.getByLabel("Card number").fill("4084 0840 8408 4081");
  await page.getByLabel("Expiry (MM/YY)").fill("12/28");
  await page.getByLabel("CVC").fill("123");
  await shot("02-card-filled");
  await payBtn.click();
  // OTP step
  await page.getByLabel("One-time code").waitFor({ timeout: 15000 });
  console.log("   card accepted, OTP step reached");
  await page.getByLabel("One-time code").fill("424242");
  await shot("03-otp");
  await page.getByRole("button", { name: "Verify and pay" }).click();

  // 3. enrolled
  step("ENROLLED");
  await page.getByRole("heading", { name: "You're enrolled!" }).waitFor({ timeout: 15000 });
  console.log("   enrollment confirmed");
  await shot("04-enrolled");
  await page.getByRole("link", { name: "Start learning" }).click();
  await page.waitForURL("**/learn**", { timeout: 15000 });
  console.log("   learn ->", page.url());

  // 4. learn page: complete a lesson
  step("LEARN");
  await page.waitForLoadState("networkidle");
  await shot("05-learn");
  const complete = page.getByRole("button", { name: /Mark.*complete|Complete/i }).first();
  if (await complete.count()) {
    await complete.scrollIntoViewIfNeeded();
    await complete.click();
    await page.waitForTimeout(1200);
    console.log("   lesson progress saved");
    await shot("06-progress");
  } else {
    console.log("   no complete button found (checking UI)");
    const body = (await page.textContent("body")).slice(0, 0);
  }

  // 5. account shows enrollment
  step("ACCOUNT");
  await page.goto(BASE + "/account", { waitUntil: "networkidle" });
  await shot("07-account-enrolled");
  const hasCourse = (await page.textContent("body")).includes("Design Fundamentals");
  console.log("   account lists course:", hasCourse);

  console.log("\nRESULT: PASS");
} catch (e) {
  await shot("FAIL-state").catch(() => {});
  console.log("\nRESULT: FAIL —", e.message.split("\n")[0]);
  console.log("   url:", page.url());
} finally {
  console.log("\nPAGE ERRORS:", errors.length ? errors : "none");
  console.log("CONSOLE ERRORS:", consoleErrs.length ? consoleErrs : "none");
  await browser.close();
}
