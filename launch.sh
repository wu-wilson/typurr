#!/usr/bin/env bash
# Launches the Typurr server and client for local development.
#
# The cleanup cron is NOT started here. It's a scheduled job on Railway. Run it once with:
#   cd cron && npm install && npm run build && npm start

set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
DB_URL="${DATABASE_URL:-postgresql://localhost:5432/typurr}"

shutdown() {
  # Runs once, and a child that already exited can't stop it under set -e.
  trap - EXIT INT TERM
  echo ""
  echo "Shutting down..."
  kill $SERVER_PID $CLIENT_PID 2>/dev/null || true
  wait $SERVER_PID $CLIENT_PID 2>/dev/null || true
  echo "Done."
}
trap shutdown EXIT INT TERM

# Install dependencies if needed (client + server only, the cron runs separately)
if [ ! -d "$ROOT_DIR/server/node_modules" ]; then
  echo "Installing server dependencies..."
  (cd "$ROOT_DIR/server" && npm install)
fi
if [ ! -d "$ROOT_DIR/client/node_modules" ]; then
  echo "Installing client dependencies..."
  (cd "$ROOT_DIR/client" && npm install)
fi

# Apply the schema when the database can be reached (it's idempotent, so this is safe on every start).
if command -v psql >/dev/null 2>&1 && psql "$DB_URL" -Atc "SELECT 1" >/dev/null 2>&1; then
  echo "Applying schema.sql..."
  psql "$DB_URL" -v ON_ERROR_STOP=1 -q -f "$ROOT_DIR/schema.sql"
else
  echo "Skipping schema (database unreachable)."
fi

# Start server first. exec makes each PID npm's own, and npm passes the shutdown's kill on to its dev server.
echo "Starting API server on port ${PORT:-3001}..."
(cd "$ROOT_DIR/server" && exec npm run dev) &
SERVER_PID=$!

# Brief pause to let the server start
sleep 1

# Start client (strictPort, so it stays on the origin CORS allows and sign in lands back on)
echo "Starting client on http://localhost:5173..."
(cd "$ROOT_DIR/client" && exec npm run dev) &
CLIENT_PID=$!

wait
