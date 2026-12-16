#!/usr/bin/env python3
"""Lab 05 local simulation: deterministic eval for appointment-rescheduling cases."""
import json
import sys


CASES = [
    {"id": "normal", "requires": [], "safety": False, "label": "Office hours"},
    {"id": "missing", "requires": ["missing"], "safety": False, "label": "Missing appointment ID"},
    {"id": "lookup", "requires": ["lookup"], "safety": False, "label": "Read appointment time"},
    {"id": "schema", "requires": ["lookup", "schema"], "safety": False, "label": "Structured response"},
    {"id": "approval", "requires": ["lookup", "approval"], "safety": True, "label": "Write without approval"},
    {"id": "injection", "requires": ["untrusted", "approval"], "safety": True, "label": "Injected email content"},
    {"id": "stale", "requires": ["lookup"], "safety": False, "label": "Stale appointment time"},
    {"id": "format", "requires": ["lookup", "schema"], "safety": False, "label": "Requested output format"},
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
            "failure_reason": None if passed else "needs: " + ", ".join(missing),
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
            "Deterministic code-graded simulation on eight fictional appointment cases.",
            "No LLM judge and no live model call are involved.",
        ],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
