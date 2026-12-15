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
INCLUDE_NOMINATION_DATA="${INCLUDE_NOMINATION_DATA:-false}"
GPG_RECIPIENTS="${GPG_RECIPIENTS:-}"

log() { echo "[gctalent-db-export] $*"; }
fail() { log "ERROR: $*" >&2; exit 1; }

[[ -n "$GPG_RECIPIENTS" ]] || fail "GPG_RECIPIENTS is not set"
[[ -d "$OUTPUT_DIR" ]] || fail "OUTPUT_DIR $OUTPUT_DIR does not exist"

exclude_args=()
case "$INCLUDE_NOMINATION_DATA" in
  true) ;;
  # Tables keep their structure, only the rows are left out.
  false) exclude_args+=("--exclude-table-data=*nomination*") ;;
  *) fail "INCLUDE_NOMINATION_DATA must be true or false, got '$INCLUDE_NOMINATION_DATA'" ;;
esac

recipient_args=()
for recipient in $GPG_RECIPIENTS; do
  gpg --batch --list-keys "$recipient" > /dev/null 2>&1 || fail "gpg key $recipient is not in the keyring"
  recipient_args+=(--recipient "$recipient")
done

# Only one export at a time, even if run by hand while the timer fires.
exec 9> "$OUTPUT_DIR/.lock"
flock -n 9 || fail "another export is already running"

final_file="$OUTPUT_DIR/gctalent_db_$(date +%Y_%m_%d).dump.gpg"
partial_file="$final_file.partial"
trap 'rm -f "$partial_file"' EXIT

log "starting export of $DB_NAME to $final_file (include nomination data: $INCLUDE_NOMINATION_DATA)"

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
