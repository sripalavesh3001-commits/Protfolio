#!/usr/bin/env bash
# Creates a compressed PostgreSQL backup (custom format). Run BEFORE every production migration.
#   DATABASE_URL='postgresql://user:pass@host:5432/dbname' ./scripts/db-backup.sh [output-dir]
# Needs `pg_dump` (installed with PostgreSQL / `postgresql-client`). On Windows use Git Bash/WSL or pgAdmin → right-click DB → Backup.
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL to the database you want to back up}"
command -v pg_dump >/dev/null || { echo "pg_dump not found. Install PostgreSQL client tools." >&2; exit 1; }
DIR="${1:-backups}"; mkdir -p "$DIR"
URL="${DATABASE_URL%%\?*}"   # libpq does not understand Prisma's ?schema=… suffix
FILE="$DIR/portfolio-$(date +%Y%m%d-%H%M%S).dump"
pg_dump --format=custom --no-owner --no-privileges --file "$FILE" "$URL"
echo "Backup written: $FILE ($(du -h "$FILE" | cut -f1))"
echo "Verify it lists tables:  pg_restore --list \"$FILE\" | grep 'TABLE DATA' | head"
