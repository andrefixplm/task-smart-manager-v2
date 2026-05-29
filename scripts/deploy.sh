#!/bin/bash
# Task Smart Manager V2 — Deploy em VPS Linux
# Uso: bash scripts/deploy.sh
set -euo pipefail

DEPLOY_DIR="/var/www/tsm"
DIST_DIR="$DEPLOY_DIR/dist"

echo "[deploy] $(date '+%Y-%m-%d %H:%M:%S') — Iniciando deploy"

# 1. Atualizar código
cd "$DEPLOY_DIR"
git pull --ff-only

# 2. Instalar dependências
npm ci --omit=dev --no-audit --no-fund

# 3. Build frontend
npm run build

# 4. Recarregar API sem downtime
pm2 reload deploy/ecosystem.config.cjs --update-env 2>/dev/null || \
  pm2 start deploy/ecosystem.config.cjs

echo "[deploy] Verificando saúde…"
sleep 2
curl -s --fail http://127.0.0.1:3333/api/health | grep -q '"ok":true' \
  && echo "[deploy] API saudável ✓" \
  || (echo "[deploy] ERRO: API não respondeu"; exit 1)

echo "[deploy] Deploy concluído ✓"
