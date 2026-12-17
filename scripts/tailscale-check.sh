#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
port="${1:-${PORT:-}}"
if [[ -z "$port" ]]; then
  port="$(node --input-type=module -e '
    import { existsSync } from "node:fs";
    if (existsSync(".env")) process.loadEnvFile(".env");
    process.stdout.write(process.env.PORT || "4320");
  ')"
fi
if ! [[ "$port" =~ ^[1-9][0-9]{0,4}$ ]] || (( port > 65535 )); then
  echo "端口无效。" >&2
  exit 2
fi
target="http://127.0.0.1:$port"
if ! curl -fsS --max-time 4 "$target/api/health" | node -e '
  let raw = ""; process.stdin.on("data", chunk => raw += chunk);
  process.stdin.on("end", () => {
    try { const {ok, mode} = JSON.parse(raw); if (ok && mode === "simulation-ready") return; } catch {}
    process.exitCode = 1;
  });
'; then
  echo "端口 $port 的本地服务健康检查未通过。" >&2
  exit 1
fi
echo "本地服务通过健康检查：$target"
tailscale_bin="$(command -v tailscale || true)"
if [[ -z "$tailscale_bin" && -x /Applications/Tailscale.app/Contents/MacOS/Tailscale ]]; then
  tailscale_bin=/Applications/Tailscale.app/Contents/MacOS/Tailscale
fi
if [[ -z "$tailscale_bin" ]]; then
  echo "未找到 Tailscale CLI 或 /Applications/Tailscale.app。" >&2
  exit 1
fi
status="$("$tailscale_bin" status --json)"
serve="$("$tailscale_bin" serve status --json)"
address="$(printf '%s\n%s\n' "$status" "$serve" | python3 -c '
import json, sys
target = sys.argv[1]
decoder = json.JSONDecoder()
raw = sys.stdin.read()
status, end = decoder.raw_decode(raw)
serve = json.loads(raw[end:])
host = (status.get("Self", {}).get("DNSName") or "").rstrip(".")
if status.get("BackendState") == "Running" and host:
    for endpoint, config in (serve.get("Web") or {}).items():
        name, sep, port = endpoint.partition(":")
        if name != host or not sep or not port.isdecimal():
            continue
        if (serve.get("AllowFunnel") or {}).get(endpoint):
            continue
        if (config.get("Handlers") or {}).get("/", {}).get("Proxy", "").rstrip("/") == target:
            print("https://" + name + ("" if port == "443" else ":" + port))
            break
' "$target")"
if [[ -z "$address" ]]; then
  echo "未找到指向当前项目端口的私有 Tailscale Serve HTTPS 路由。" >&2
  exit 1
fi
if ! curl -fsS --max-time 8 "$address/api/health" >/dev/null; then
  echo "私有 HTTPS 路由的实际健康检查未通过。" >&2
  exit 1
fi
code="$(curl -sS --max-time 8 -o /dev/null -w '%{http_code}' -X POST \
  -H "Origin: $address" -H 'Content-Type: application/json' -d '{}' "$address/api/tutor")"
if [[ "$code" != 400 ]]; then
  echo "请确认 Mac 的 ALLOWED_ORIGINS 配置并重启项目。导师返回 HTTP $code。" >&2
  exit 1
fi
echo "已验证的私有 HTTPS 地址：$address"
