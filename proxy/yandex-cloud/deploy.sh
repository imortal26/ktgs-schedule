#!/usr/bin/env bash
set -euo pipefail

# Деплой прокси-функции в Yandex Cloud через CLI (yc).
# Предварительно выполните: yc init

FUNCTION_NAME="${1:-ktgs-schedule-proxy}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "1. Создаём функцию $FUNCTION_NAME (если ещё не создана)..."
yc serverless function create --name "$FUNCTION_NAME" 2>/dev/null || true

echo "2. Загружаем новую версию (Node.js 22, без платных логов)..."
yc serverless function version create \
  --function-name="$FUNCTION_NAME" \
  --runtime=nodejs22 \
  --entrypoint=index.handler \
  --memory=128m \
  --execution-timeout=10s \
  --source-path="$SCRIPT_DIR/index.js"

echo "3. Делаем функцию публичной..."
yc serverless function allow-unauthenticated-invoke "$FUNCTION_NAME"

echo "4. Готовый URL для Mini App и VITE_YANDEX_PROXY_URL:"
yc serverless function get "$FUNCTION_NAME" --format json | node -e "
  const fs = require('fs');
  const data = JSON.parse(fs.readFileSync(0, 'utf8'));
  console.log(data.http_invoke_url);
"
