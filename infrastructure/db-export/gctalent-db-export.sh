#!/usr/bin/env bash
#
# Writes an encrypted dump of the gctalent database for the PSC data team.
# The dump is piped straight into gpg, so no unencrypted copy is written to disk.
# See README.md in this folder for setup.

set -euo pipefail
umask 027

ENV_FILE="${ENV_FILE:-/etc/gctalent-db-export.env}"
if [[ -f "$ENV_FILE" ]]; then
  # shellcheck source=/dev/null
  source "$ENV_FILE"
fi

DB_NAME="${DB_NAME:-gctalent}"
OUTPUT_DIR="${OUTPUT_DIR:-/var/lib/gctalent-export}"
RETENTION_DAYS="${RETENTION_DAYS:-28}"
EXCLUDE_TABLE_DATA="${EXCLUDE_TABLE_DATA:-*nomination*}"
GPG_RECIPIENTS="${GPG_RECIPIENTS:-}"

log() { echo "[gctalent-db-export] $*"; }
fail() { log "ERROR: $*" >&2; exit 1; }

[[ -n "$GPG_RECIPIENTS" ]] || fail "GPG_RECIPIENTS is not set"
[[ -d "$OUTPUT_DIR" ]] || fail "OUTPUT_DIR $OUTPUT_DIR does not exist"

recipient_args=()
for recipient in $GPG_RECIPIENTS; do
  gpg --batch --list-keys "$recipient" > /dev/null 2>&1 || fail "gpg key $recipient is not in the keyring"
  recipient_args+=(--recipient "$recipient")
done

exclude_args=()
# Patterns are quoted in the env file and must not be glob-expanded here.
set -f
for pattern in $EXCLUDE_TABLE_DATA; do
  exclude_args+=("--exclude-table-data=$pattern")
done
set +f

# Only one export at a time, even if run by hand while the timer fires.
exec 9> "$OUTPUT_DIR/.lock"
flock -n 9 || fail "another export is already running"

final_file="$OUTPUT_DIR/gctalent_db_$(date +%Y_%m_%d).dump.gpg"
partial_file="$final_file.partial"
trap 'rm -f "$partial_file"' EXIT

log "starting export of $DB_NAME to $final_file"

pg_dump \
  --format=custom \
  --no-owner \
  --no-privileges \
  "${exclude_args[@]}" \
  "$DB_NAME" \
  | gpg --batch --yes --trust-model always \
    --encrypt "${recipient_args[@]}" \
    --output "$partial_file"

mv "$partial_file" "$final_file"
log "finished export, $(du -h "$final_file" | cut -f1)"

find "$OUTPUT_DIR" -maxdepth 1 -name 'gctalent_db_*.dump.gpg' -mtime "+$RETENTION_DAYS" -print -delete \
  | while read -r removed; do log "removed old export $removed"; done
