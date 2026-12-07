// Thin all borders site-wide: replace every 2px Tailwind border/divide
// utility with its 1px equivalent. Focus outlines are untouched (a11y).
import { readdirSync, statSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = "/home/z/my-project/src";
const EXT = /\.(tsx?|css)$/;

// Longest-first so directional variants are rewritten before the bare class.
const RULES = [
  [/border-(t|b|l|r|x|y)-2\b/g, "border-$1"],
  [/divide-(x|y)-2\b/g, "divide-$1"],
  [/border-2\b/g, "border"],
  // prose cleanup: stale "2px border" mentions in comments
  [/gains a 2px border on hover/g, "gains a 1px border on hover"],
];

let fileCount = 0;
let hitCount = 0;
const changed = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (EXT.test(name)) {
      const before = readFileSync(p, "utf8");
      let after = before;
      for (const [re, to] of RULES) after = after.replace(re, to);
      if (after !== before) {
        writeFileSync(p, after);
        fileCount++;
        const hits = [...before.matchAll(/border-(t|b|l|r|x|y)?-?2\b|divide-(x|y)-2\b/g)].length;
        hitCount += hits;
        changed.push(p.replace(ROOT + "/", ""));
      }
    }
  }
}

walk(ROOT);
console.log(`files changed: ${fileCount}, utilities thinned: ${hitCount}`);
for (const f of changed) console.log("  -", f);
