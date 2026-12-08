#!/usr/bin/env bash
# Restores a backup made by db-backup.sh.
#   TARGET_DATABASE_URL='postgresql://user:pass@host:5432/dbname' ./scripts/db-restore.sh backups/portfolio-XXXX.dump
# SAFEST: restore into a NEW empty database first, check it, then point DATABASE_URL at it.
# Restoring into the live database replaces its tables (--clean) and asks for confirmation.
set -euo pipefail
FILE="${1:?Usage: db-restore.sh <backup.dump>}"; : "${TARGET_DATABASE_URL:?Set TARGET_DATABASE_URL to the database to restore INTO}"
command -v pg_restore >/dev/null || { echo "pg_restore not found. Install PostgreSQL client tools." >&2; exit 1; }
URL="${TARGET_DATABASE_URL%%\?*}"
echo "About to restore '$FILE' INTO: ${URL##*@}"; echo "Existing tables in that database will be dropped and replaced."
if [ "${ASSUME_YES:-}" != "1" ]; then read -r -p "Type RESTORE to continue: " ok; [ "$ok" = "RESTORE" ] || { echo "Cancelled."; exit 1; }; fi
pg_restore --clean --if-exists --no-owner --no-privileges --exit-on-error --dbname "$URL" "$FILE"
echo "Restore finished. Check content in the dashboard (or: psql \"$URL\" -c 'select count(*) from \"Project\"')."
