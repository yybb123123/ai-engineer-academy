#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
root="$PWD"
label="local.ai-engineer-academy"
domain="gui/$(id -u)"
plist="$HOME/Library/LaunchAgents/$label.plist"

case "${1:-}" in
  uninstall)
    if launchctl print "$domain/$label" >/dev/null 2>&1; then
      launchctl bootout "$domain/$label"
    fi
    rm -f "$plist"
    echo "已卸载 AI Engineer Academy LaunchAgent。"
    ;;
  install)
    node_bin="$(command -v node)"
    "$node_bin" -e 'const [major, minor] = process.versions.node.split(".").map(Number); if (major < 20 || (major === 20 && minor < 10)) process.exit(1);'
    mkdir -p "$HOME/Library/LaunchAgents" "$root/data/logs"
    umask 077
    temp="$(mktemp "$HOME/Library/LaunchAgents/.$label.XXXXXX")"
    trap 'rm -f "$temp"' EXIT
    python3 - "$temp" "$label" "$root" "$node_bin" <<'PY'
import os
import plistlib
import sys

path, label, root, node = sys.argv[1:]
with open(path, "wb") as file:
    plistlib.dump({
        "Label": label,
        "ProgramArguments": [node, f"{root}/server/server.mjs"],
        "WorkingDirectory": root,
        "RunAtLoad": True,
        "KeepAlive": True,
        "ThrottleInterval": 15,
        "EnvironmentVariables": {"PATH": f"{os.path.dirname(node)}:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"},
        "StandardOutPath": f"{root}/data/logs/launch-agent.out.log",
        "StandardErrorPath": f"{root}/data/logs/launch-agent.err.log",
        "Umask": 0o077,
    }, file)
PY
    plutil -lint "$temp"
    if launchctl print "$domain/$label" >/dev/null 2>&1; then
      launchctl bootout "$domain/$label"
    fi
    mv -f "$temp" "$plist"
    launchctl bootstrap "$domain" "$plist"
    echo "已安装 LaunchAgent。服务日志位于 $root/data/logs。"
    ;;
  *)
    echo "用法：bash scripts/launch-agent.sh install | uninstall" >&2
    exit 2
    ;;
esac
