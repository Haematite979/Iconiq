#!/bin/bash
# Sweep every iconiq route: HTTP status, page errors, console errors, screenshot.
BASE="http://localhost:3000"
ROUTES=(
  "/"
  "/services"
  "/portfolio"
  "/courses"
  "/courses/design-fundamentals"
  "/courses/design-fundamentals/checkout"
  "/courses/design-fundamentals/learn"
  "/inquiry"
  "/login"
  "/signup"
  "/account"
  "/admin"
)
agent-browser open "$BASE/" >/dev/null 2>&1
agent-browser console --clear >/dev/null 2>&1
agent-browser errors --clear >/dev/null 2>&1
mkdir -p /tmp/sweep
for r in "${ROUTES[@]}"; do
  code=$(curl -s -o /dev/null -w "%{http_code}" "$BASE$r")
  agent-browser open "$BASE$r" >/dev/null 2>&1
  agent-browser wait --load networkidle >/dev/null 2>&1
  errs=$(agent-browser errors 2>/dev/null | head -c 400)
  cons=$(agent-browser console 2>/dev/null | rg -i "error|warn|failed" | head -c 400)
  shot="/tmp/sweep/$(echo "$r" | sed 's|/|_|g').png"
  agent-browser screenshot "$shot" >/dev/null 2>&1
  echo "=== $r [HTTP $code]"
  [ -n "$errs" ] && echo "  PAGE ERRORS: $errs"
  [ -n "$cons" ] && echo "  CONSOLE: $cons"
  [ -z "$errs" ] && [ -z "$cons" ] && echo "  clean"
done
agent-browser close >/dev/null 2>&1
echo "DONE"
