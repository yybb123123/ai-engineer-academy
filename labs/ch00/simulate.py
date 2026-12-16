#!/usr/bin/env python3
"""Lab 00 local simulation: request anatomy. No network, no API key, no model call."""
import json
import re
import sys


def approximate_tokens(text):
    # Illustrative teaching tokenizer only. Not a real model tokenizer.
    return max(1, len(re.findall(r"[A-Za-z0-9_]+|[^\sA-Za-z0-9_]", text)))


def main():
    payload = json.load(sys.stdin)
    params = payload.get("params") or {}
    key_location = params.get("key_location", "server_env")
    max_tokens = int(params.get("max_tokens", 200))
    temperature = float(params.get("temperature", 0.3))
    system_prompt = str(params.get("system_prompt", "")).strip()
    user_message = str(params.get("user_message", "")).strip()
    issues = []
    if key_location not in ("server_env", "browser"):
        issues.append("key_location 必须是 server_env 或 browser")
    if not 1 <= max_tokens <= 2000:
        issues.append("max_tokens 必须介于 1 和 2000 之间")
    if not 0 <= temperature <= 1:
        issues.append("temperature 必须介于 0 和 1 之间")
    if not system_prompt:
        issues.append("system_prompt 为必填项")
    if not user_message:
        issues.append("user_message 为必填项")
    request = {
        "model": "academy-demo-model（模拟）",
        "max_tokens": max_tokens,
        "temperature": temperature,
        "system": system_prompt,
        "messages": [{"role": "user", "content": user_message}],
    }
    ok = not issues and key_location == "server_env"
    if key_location == "browser":
        issues.append("api_key_visible_to_client：浏览器端 JavaScript 可被用户读取")
    result = {
        "lab": "ch00",
        "simulated": True,
        "ok": ok,
        "key_location": key_location,
        "request_preview": request,
        "approximate_input_tokens": approximate_tokens(system_prompt + " " + user_message),
        "issues": issues,
        "notes": [
            "approximate_input_tokens 仅为示意性切分结果，并非真实分词器。",
            "未调用任何模型 API。这是本地 Python 模拟的输出。",
        ],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
