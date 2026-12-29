#!/usr/bin/env bash
#
# Writes a dump of the gctalent database for the PSC data team.
# See README.md in this folder for setup.

set -euo pipefail
umask 027

ENV_FILE="${ENV_FILE:-/etc/gctalent-db-export.env}"
if [[ -f "$ENV_FILE" ]]; then
  # shellcheck source=/dev/null
  source "$ENV_FILE"
fi

DB_NAME="${DB_NAME:-gctalent}"
OUTPUT_DIR="${OUTPUT_DIR:-/backups/gctalent-export}"
MIN_FREE_GB="${MIN_FREE_GB:-2}"

log() { echo "[gctalent-db-export] $*"; }
fail() { log "ERROR: $*" >&2; exit 1; }

[[ -d "$OUTPUT_DIR" ]] || fail "OUTPUT_DIR $OUTPUT_DIR does not exist"

[[ "$MIN_FREE_GB" =~ ^[0-9]+$ ]] || fail "MIN_FREE_GB must be a whole number, got '$MIN_FREE_GB'"

# The new file is written while the previous export is still here, so the new one
# needs about as much room as the last one, plus MIN_FREE_GB to spare.
prev_kb=$(find "$OUTPUT_DIR" -maxdepth 1 -name 'gctalent_db_*.dump' -exec du -k {} + | awk '$1 > max { max = $1 } END { print max + 0 }')
need_kb=$((prev_kb + MIN_FREE_GB * 1024 * 1024))
free_kb=$(df -Pk "$OUTPUT_DIR" | awk 'NR == 2 { print $4 }')
((free_kb >= need_kb)) || fail "only $((free_kb / 1024 / 1024))GB free in $OUTPUT_DIR, need $((need_kb / 1024 / 1024))GB (last export + MIN_FREE_GB)"

# On boot, a missed run (Persistent=true) can start before the database accepts connections.
for _ in $(seq 30); do
  pg_isready -q -d "$DB_NAME" && break
  sleep 10
done
pg_isready -q -d "$DB_NAME" || fail "database $DB_NAME isn't accepting connections after 5 minutes"

final_file="$OUTPUT_DIR/gctalent_db_$(date +%Y_%m_%d).dump"
partial_file="$final_file.partial"
trap 'rm -f "$partial_file"' EXIT

log "starting export of $DB_NAME to $final_file"

pg_dump \
  --format=custom \
  --no-owner \
  --no-privileges \
  --file="$partial_file" \
  "$DB_NAME"

mv "$partial_file" "$final_file"
log "finished export, $(du -h "$final_file" | cut -f1)"

# IMTD deletes each file after it's transferred. As a fallback, clear out anything
# still here from earlier runs. Each export is a full snapshot, so only the newest matters.
find "$OUTPUT_DIR" -maxdepth 1 -name 'gctalent_db_*.dump*' ! -name "$(basename "$final_file")" -print -delete \
  | while read -r removed; do log "removed earlier export $removed"; done
