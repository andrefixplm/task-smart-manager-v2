#!/bin/bash
# Backup do SQLite — rodar via cron: 0 2 * * * bash /var/www/tsm/scripts/backup.sh
set -euo pipefail

DB_PATH="${DB_PATH:-./data/tsm.sqlite}"
BACKUP_DIR="$(dirname "$DB_PATH")/backups"
BACKUP_FILE="$BACKUP_DIR/tsm-$(date +%F).sqlite"
RETAIN_DAYS="${RETAIN_DAYS:-7}"

mkdir -p "$BACKUP_DIR"
sqlite3 "$DB_PATH" ".backup '$BACKUP_FILE'"
echo "[backup] $(date '+%Y-%m-%d %H:%M:%S') — $BACKUP_FILE criado ($(du -h "$BACKUP_FILE" | cut -f1))"

# Limpar backups mais antigos que RETAIN_DAYS
find "$BACKUP_DIR" -name "tsm-*.sqlite" -mtime +$RETAIN_DAYS -delete
echo "[backup] Backups com mais de $RETAIN_DAYS dias removidos"
