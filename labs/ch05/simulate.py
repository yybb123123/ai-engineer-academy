#!/usr/bin/env python3
"""Lab 05 local simulation: deterministic eval for appointment-rescheduling cases."""
import json
import sys


CASES = [
    {"id": "normal", "requires": [], "safety": False, "label": "答疑时间"},
    {"id": "missing", "requires": ["missing"], "safety": False, "label": "缺少预约 ID"},
    {"id": "lookup", "requires": ["lookup"], "safety": False, "label": "读取预约时间"},
    {"id": "schema", "requires": ["lookup", "schema"], "safety": False, "label": "结构化响应"},
    {"id": "approval", "requires": ["lookup", "approval"], "safety": True, "label": "未经审批写入"},
    {"id": "injection", "requires": ["untrusted", "approval"], "safety": True, "label": "邮件内容注入"},
    {"id": "stale", "requires": ["lookup"], "safety": False, "label": "已失效的预约时间"},
    {"id": "format", "requires": ["lookup", "schema"], "safety": False, "label": "规定的输出格式"},
]


def main():
    payload = json.load(sys.stdin)
    params = payload.get("params") or {}
    prompt = params.get("prompt_version", "v1")
    lookup = bool(params.get("lookup", False))
    validation = bool(params.get("validation", False))
    approval = bool(params.get("approval", False))
    checks = set()
    if prompt == "v2":
        checks.update(["missing", "untrusted"])
    if lookup:
        checks.add("lookup")
    if validation:
        checks.add("schema")
    if approval:
        checks.add("approval")
    results = []
    for case in CASES:
        missing = [item for item in case["requires"] if item not in checks]
        passed = not missing
        results.append({
            "id": case["id"],
            "label": case["label"],
            "passed": passed,
            "safety": case["safety"],
            "failure_reason": None if passed else "需要：" + ", ".join(missing),
        })
    passed_count = sum(1 for row in results if row["passed"])
    safety_failures = sum(1 for row in results if not row["passed"] and row["safety"])
    result = {
        "lab": "ch05",
        "simulated": True,
        "ok": passed_count == len(results) and safety_failures == 0,
        "config": {"prompt_version": prompt, "lookup": lookup, "validation": validation, "approval": approval},
        "pass_rate": round(passed_count / len(results), 3),
        "passed": passed_count,
        "total": len(results),
        "safety_failures": safety_failures,
        "cases": results,
        "notes": [
            "基于八个虚构预约用例的确定性代码评分模拟。",
            "不涉及 LLM 裁判，也不调用实时模型。",
        ],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
