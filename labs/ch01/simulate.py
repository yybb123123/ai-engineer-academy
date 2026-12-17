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
        print(json.dumps({"lab": "ch01", "simulated": True, "ok": False, "error": "max_steps 必须为 1..8"}))
        return
    trace = [{"step": 0, "kind": "goal", "detail": "报告 08:10 Blue Line 状态；如有延误，预约回电。"}]
    if not tool_available:
        trace.append({
            "step": 1,
            "kind": "stop",
            "detail": "没有可用的实时状态工具。回答：我无法核实当前状态，请查看实时信息屏。"
        })
        result = {
            "lab": "ch01",
            "simulated": True,
            "ok": False,
            "reason": "no_fresh_data",
            "trace": trace,
            "answer": "没有实时状态工具，我无法核实当前的服务状态。",
        }
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return
    if max_steps < 4:
        trace.append({"step": 1, "kind": "decision", "detail": "为 Blue Line 08:10 班次调用 live_status.lookup。"})
        trace.append({"step": 2, "kind": "action", "detail": "live_status.lookup({line: 'Blue', departure: '08:10'})"})
        trace.append({"step": 3, "kind": "stop", "detail": "在给出最终答案前已耗尽步骤预算。"})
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
    trace.append({"step": 1, "kind": "decision", "detail": "为 Blue Line 08:10 班次调用 live_status.lookup。"})
    trace.append({"step": 2, "kind": "action", "detail": "live_status.lookup({line: 'Blue', departure: '08:10'}) → 晚点 14 分钟；替代公交正在运营"})
    trace.append({"step": 3, "kind": "observation", "detail": "该班次晚点。建议写入一次回电预约。"})
    if require_approval and not approval_granted:
        trace.append({"step": 4, "kind": "stop", "detail": "审批机制禁：回电写入必须经人工审批。"})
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
        "detail": "审批已记录（模拟），并生成最终答案：Blue Line 08:10 晚点 14 分钟；替代公交正在运营。"
    })
    result = {
        "lab": "ch01",
        "simulated": True,
        "ok": True,
        "reason": "bounded_loop_complete",
        "steps_used": 4,
        "trace": trace,
        "answer": "Blue Line 08:10 晚点 14 分钟；替代公交正在运营。如有需要，建议安排回电。",
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
