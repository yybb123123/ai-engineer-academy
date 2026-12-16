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
PORT="${PORT:-4320}"
if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "端口 $PORT 已被占用。请停止该进程，或运行：PORT=4321 ./scripts/start.sh" >&2
  exit 1
fi
echo "正在启动 AI Engineer Academy：http://127.0.0.1:$PORT"
echo "学习进度保存在当前浏览器中。按 Ctrl+C 停止。"
exec node server/server.mjs
