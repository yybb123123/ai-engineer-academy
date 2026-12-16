#!/usr/bin/env python3
"""Lab 04 local simulation: context compression, pinned facts, memory verification."""
import json
import sys


def main():
    payload = json.load(sys.stdin)
    params = payload.get("params") or {}
    window = int(params.get("window", 4000))
    turns = int(params.get("turns", 12))
    summarize = bool(params.get("summarize", True))
    pin_ids = bool(params.get("pin_ids", True))
    verify_memory = bool(params.get("verify_memory", True))
    if not 1000 <= window <= 9000:
        print(json.dumps({"lab": "ch04", "simulated": True, "ok": False, "error": "window must be 1000..9000"}))
        return
    if not 4 <= turns <= 20:
        print(json.dumps({"lab": "ch04", "simulated": True, "ok": False, "error": "turns must be 4..20"}))
        return
    base_tokens = 780 + (turns - 4) * 470
    if summarize:
        context_tokens = 700 + (turns - 4) * 120
        summary_applied = True
    else:
        context_tokens = base_tokens
        summary_applied = False
    # A summary that is not pinned loses the critical claim ID after turn 10.
    if summarize and not pin_ids:
        recall = False
    else:
        recall = True
    contamination = not verify_memory
    overflow = context_tokens > window
    checks = {
        "context_within_window": not overflow,
        "recall_claim_id": recall,
        "memory_not_contaminated": not contamination,
    }
    ok = all(checks.values())
    result = {
        "lab": "ch04",
        "simulated": True,
        "ok": ok,
        "inputs": {"window": window, "turns": turns, "summarize": summarize, "pin_ids": pin_ids, "verify_memory": verify_memory},
        "metrics": {"context_tokens": context_tokens, "summary_applied": summary_applied, "overflow": overflow},
        "checks": checks,
        "replay": {
            "recall": "pinned claim CL-2481 is still available" if recall else "claim ID missing after summary",
            "memory": "injected note was rejected" if verify_memory else "injected note contaminated durable memory",
        },
        "notes": ["Fixed fictional transcript and deterministic token arithmetic. No real memory store or model was called."],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
