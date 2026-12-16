#!/usr/bin/env python3
"""Lab 01 local simulation: a bounded agent loop with an optional approval gate."""
import json
import sys


def main():
    payload = json.load(sys.stdin)
    params = payload.get("params") or {}
    max_steps = int(params.get("max_steps", 4))
    tool_available = bool(params.get("tool_available", True))
    require_approval = bool(params.get("require_approval", True))
    approval_granted = bool(params.get("approval_granted", True))
    if not 1 <= max_steps <= 8:
        print(json.dumps({"lab": "ch01", "simulated": True, "ok": False, "error": "max_steps must be 1..8"}))
        return
    trace = [{"step": 0, "kind": "goal", "detail": "Report the 08:10 Blue Line status and, if delayed, book a callback."}]
    if not tool_available:
        trace.append({
            "step": 1,
            "kind": "stop",
            "detail": "No live-status tool is available. Answer: I cannot verify the current status; please check the live board."
        })
        result = {
            "lab": "ch01",
            "simulated": True,
            "ok": False,
            "reason": "no_fresh_data",
            "trace": trace,
            "answer": "I cannot verify the current service status without the live-status tool.",
        }
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return
    if max_steps < 4:
        trace.append({"step": 1, "kind": "decision", "detail": "Call live_status.lookup for the Blue Line 08:10 departure."})
        trace.append({"step": 2, "kind": "action", "detail": "live_status.lookup({line: 'Blue', departure: '08:10'})"})
        trace.append({"step": 3, "kind": "stop", "detail": "Step budget exhausted before the final answer."})
        result = {
            "lab": "ch01",
            "simulated": True,
            "ok": False,
            "reason": "step_budget_exhausted",
            "trace": trace,
            "answer": None,
        }
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return
    trace.append({"step": 1, "kind": "decision", "detail": "Call live_status.lookup for the Blue Line 08:10 departure."})
    trace.append({"step": 2, "kind": "action", "detail": "live_status.lookup({line: 'Blue', departure: '08:10'}) -> delayed 14 minutes; replacement bus operating"})
    trace.append({"step": 3, "kind": "observation", "detail": "The service is delayed. A callback write is proposed."})
    if require_approval and not approval_granted:
        trace.append({"step": 4, "kind": "stop", "detail": "Approval gate: a human must approve the callback write."})
        result = {
            "lab": "ch01",
            "simulated": True,
            "ok": False,
            "reason": "awaiting_human_approval",
            "trace": trace,
            "answer": None,
        }
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return
    trace.append({
        "step": 4,
        "kind": "final",
        "detail": "Approval recorded (simulated) and final answer produced: Blue Line 08:10 is delayed 14 minutes; a replacement bus is operating."
    })
    result = {
        "lab": "ch01",
        "simulated": True,
        "ok": True,
        "reason": "bounded_loop_complete",
        "steps_used": 4,
        "trace": trace,
        "answer": "Blue Line 08:10 is delayed 14 minutes; a replacement bus is operating. A callback is proposed if needed.",
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
