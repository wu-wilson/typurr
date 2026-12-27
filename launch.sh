#!/usr/bin/env bash

set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

server_env() {
  (cd "$ROOT_DIR/server" && node -p "require('dotenv').config({ quiet: true }); process.env.$1?.trim() || '$2'")
}

exec_dev_server() {
  cd "$ROOT_DIR/$1" && exec npm run dev
}

shutdown_once_and_exit() {
  trap - EXIT INT TERM
  echo ""
  echo "Shutting down..."
  kill $SERVER_NPM_PID $CLIENT_NPM_PID 2>/dev/null || true
  wait $SERVER_NPM_PID $CLIENT_NPM_PID 2>/dev/null || true
  echo "Done."
  exit
}
trap shutdown_once_and_exit EXIT INT TERM

if [ ! -d "$ROOT_DIR/server/node_modules" ]; then
  echo "Installing server dependencies..."
  (cd "$ROOT_DIR/server" && npm install)
fi
if [ ! -d "$ROOT_DIR/client/node_modules" ]; then
  echo "Installing client dependencies..."
  (cd "$ROOT_DIR/client" && npm install)
fi

DB_URL=$(server_env DATABASE_URL postgresql://localhost:5432/typurr)
if ! command -v psql >/dev/null 2>&1; then
  echo "Skipping schema (psql isn't on the PATH)."
elif psql "$DB_URL" -Atc "SELECT 1" >/dev/null 2>&1; then
  echo "Applying schema.sql..."
  psql "$DB_URL" -v ON_ERROR_STOP=1 -q -f "$ROOT_DIR/schema.sql"
else
  echo "Skipping schema (database unreachable)."
fi

echo "Starting API server on port $(server_env PORT 3001)..."
exec_dev_server server &
SERVER_NPM_PID=$!

sleep 1

echo "Starting client on http://localhost:5173..."
exec_dev_server client &
CLIENT_NPM_PID=$!

wait
