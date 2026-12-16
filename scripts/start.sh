#!/usr/bin/env bash
# One-command start for AI Engineer Academy. No Docker, no database, no build.
set -euo pipefail
cd "$(dirname "$0")/.."
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 20.10+ is required." >&2
  exit 1
fi
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
NODE_MINOR=$(node -p 'process.versions.node.split(".")[1]')
if [ "$NODE_MAJOR" -lt 20 ] || { [ "$NODE_MAJOR" -eq 20 ] && [ "$NODE_MINOR" -lt 10 ]; }; then
  echo "Node.js 20.10+ is required; found $(node -v)" >&2
  exit 1
fi
PORT="${PORT:-4320}"
if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Port $PORT is already in use. Stop that process or run: PORT=4321 ./scripts/start.sh" >&2
  exit 1
fi
echo "Starting AI Engineer Academy on http://127.0.0.1:$PORT"
echo "Progress stays in this browser. Press Ctrl+C to stop."
exec node server/server.mjs
