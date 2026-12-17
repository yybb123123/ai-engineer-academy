#!/usr/bin/env python3
"""Lab 08 local simulation: product lifecycle readiness."""
import json
import sys


def main():
    payload = json.load(sys.stdin)
    params = payload.get("params") or {}
    gates = {
        "acceptance_criteria": bool(params.get("acceptance_criteria", True)),
        "human_approval": bool(params.get("human_approval", True)),
        "monitoring": bool(params.get("monitoring", True)),
        "pilot": bool(params.get("pilot", True)),
        "data_minimization": bool(params.get("data_minimization", True)),
    }
    gaps = [name for name, passed in gates.items() if not passed]
    score = round(100.0 * sum(1 for value in gates.values() if value) / len(gates), 1)
    ok = not gaps
    result = {
        "lab": "ch08",
        "simulated": True,
        "ok": ok,
        "score": score,
        "gates": gates,
        "gaps": gaps,
        "recommendation": "ready_for_limited_pilot" if ok else "not_ready：试点前请补齐所列缺口",
        "notes": [
            "上线准备情况评分标准是虚构的教学检查清单，并非 Anthropic 的官方评分。",
            "没有实际部署任何产品、用户或线上系统。",
        ],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
