#!/usr/bin/env bash
# iconiq — nightly database backup (online, WAL-safe).
# Crontab example (03:17 nightly, 14-day retention):
#   17 3 * * * /srv/iconiq/deploy/backup.sh >> /var/log/iconiq-backup.log 2>&1
set -euo pipefail
cd "$(dirname "$0")"

DB="${IQ_DB_PATH:-../download/server/data/iconiq.db}"
DEST="${BACKUP_DIR:-./backups}"
mkdir -p "$DEST"

OUT="$DEST/iconiq-$(date +%F).db"
node backup.mjs "$DB" "$OUT"
ls -lh "$OUT"

find "$DEST" -name 'iconiq-*.db' -mtime +14 -delete
