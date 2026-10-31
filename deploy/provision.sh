#!/usr/bin/env bash
# iconiq — production provisioning. Run from anywhere on the VPS (repo checkout required).
# Generates a fresh server key (never reuse the one committed to the repo) and
# seals the lesson materials with it. Idempotent: an existing key is kept.
#   FRESH_KEY=1 ./deploy/provision.sh   — rotate the key (old certificates stop verifying)
set -euo pipefail
cd "$(dirname "$0")/.."

DATA=download/server/data

if [ "${FRESH_KEY:-0}" = "1" ] && [ -f "$DATA/secret.key" ]; then
  echo "!! rotating server key — certificates issued before now will stop verifying"
  rm -f "$DATA/secret.key"
fi

# make_server_vault.mjs generates a fresh 32-byte key (0600) if none exists,
# then seals all course materials with it.
node scripts/make_server_vault.mjs

chmod 600 "$DATA/secret.key" 2>/dev/null || true

echo
echo "provisioned:"
ls -l "$DATA/secret.key" "$DATA/materials.enc.json"
echo
echo "next: cd deploy && docker compose up -d --build"
