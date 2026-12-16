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
INCLUDE_NOMINATION_DATA="${INCLUDE_NOMINATION_DATA:-false}"
MIN_FREE_GB="${MIN_FREE_GB:-2}"

log() { echo "[gctalent-db-export] $*"; }
fail() { log "ERROR: $*" >&2; exit 1; }

[[ -d "$OUTPUT_DIR" ]] || fail "OUTPUT_DIR $OUTPUT_DIR does not exist"

exclude_args=()
case "$INCLUDE_NOMINATION_DATA" in
  true) ;;
  # Tables keep their structure, only the rows are left out.
  false) exclude_args+=("--exclude-table-data=*nomination*") ;;
  *) fail "INCLUDE_NOMINATION_DATA must be true or false, got '$INCLUDE_NOMINATION_DATA'" ;;
esac

[[ "$MIN_FREE_GB" =~ ^[0-9]+$ ]] || fail "MIN_FREE_GB must be a whole number, got '$MIN_FREE_GB'"
free_kb=$(df -Pk "$OUTPUT_DIR" | awk 'NR == 2 { print $4 }')
free_gb=$((free_kb / 1024 / 1024))
((free_gb >= MIN_FREE_GB)) || fail "only ${free_gb}GB free in $OUTPUT_DIR, need at least ${MIN_FREE_GB}GB (MIN_FREE_GB)"

# Only one export at a time, even if run by hand while the timer fires.
exec 9> "$OUTPUT_DIR/.lock"
flock -n 9 || fail "another export is already running"

final_file="$OUTPUT_DIR/gctalent_db_$(date +%Y_%m_%d).dump"
partial_file="$final_file.partial"
trap 'rm -f "$partial_file"' EXIT

log "starting export of $DB_NAME to $final_file (include nomination data: $INCLUDE_NOMINATION_DATA)"

pg_dump \
  --format=custom \
  --no-owner \
  --no-privileges \
  "${exclude_args[@]}" \
  --file="$partial_file" \
  "$DB_NAME"

mv "$partial_file" "$final_file"
log "finished export, $(du -h "$final_file" | cut -f1)"

# IMTD deletes each file after it's transferred. As a fallback, clear out anything
# still here from earlier runs. Each export is a full snapshot, so only the newest matters.
find "$OUTPUT_DIR" -maxdepth 1 -name 'gctalent_db_*.dump*' ! -name "$(basename "$final_file")" -print -delete \
  | while read -r removed; do log "removed earlier export $removed"; done
