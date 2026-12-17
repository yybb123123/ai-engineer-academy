#!/usr/bin/env bash
# One-command start for AI Engineer Academy. No Docker, no database, no build.
set -euo pipefail
cd "$(dirname "$0")/.."
if ! command -v node >/dev/null 2>&1; then
  echo "需要 Node.js 20.10+。" >&2
  exit 1
fi
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
NODE_MINOR=$(node -p 'process.versions.node.split(".")[1]')
if [ "$NODE_MAJOR" -lt 20 ] || { [ "$NODE_MAJOR" -eq 20 ] && [ "$NODE_MINOR" -lt 10 ]; }; then
  echo "需要 Node.js 20.10+；当前版本：$(node -v)" >&2
  exit 1
fi
# The server loads .env, checks the port and reports the bound address.
exec node server/server.mjs
