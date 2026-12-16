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
        issues.append("key_location must be server_env or browser")
    if not 1 <= max_tokens <= 2000:
        issues.append("max_tokens must be between 1 and 2000")
    if not 0 <= temperature <= 1:
        issues.append("temperature must be between 0 and 1")
    if not system_prompt:
        issues.append("system_prompt is required")
    if not user_message:
        issues.append("user_message is required")
    request = {
        "model": "academy-demo-model (simulated)",
        "max_tokens": max_tokens,
        "temperature": temperature,
        "system": system_prompt,
        "messages": [{"role": "user", "content": user_message}],
    }
    ok = not issues and key_location == "server_env"
    if key_location == "browser":
        issues.append("api_key_visible_to_client: browser JavaScript is readable by users")
    result = {
        "lab": "ch00",
        "simulated": True,
        "ok": ok,
        "key_location": key_location,
        "request_preview": request,
        "approximate_input_tokens": approximate_tokens(system_prompt + " " + user_message),
        "issues": issues,
        "notes": [
            "approximate_input_tokens is an illustrative segmentation, not a real tokenizer.",
            "No model API was called. This is the output of a local Python simulation.",
        ],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
