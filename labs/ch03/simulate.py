#!/usr/bin/env python3
"""Lab 03 local simulation: validate tool JSON arguments and gate writes."""
import json
import sys


def validate_args(args):
    errors = []
    if not isinstance(args, dict):
        return ["arguments must be a JSON object"]
    required = ["start", "end", "zone"]
    for key in required:
        if key not in args:
            errors.append("missing required field: " + key)
    allowed = {"start", "end", "zone"}
    for key in args:
        if key not in allowed:
            errors.append("additional property not allowed: " + key)
    for key in ("start", "end"):
        if key in args and not isinstance(args[key], str):
            errors.append(key + " must be a string")
    if "zone" in args and args["zone"] not in ("north", "south"):
        errors.append("zone must be north or south")
    return errors


def main():
    payload = json.load(sys.stdin)
    params = payload.get("params") or {}
    tool = params.get("tool", "calendar.read")
    raw_args = params.get("args_json", "{}")
    approval = bool(params.get("approval", False))
    if tool not in ("calendar.read", "calendar.write"):
        print(json.dumps({"lab": "ch03", "simulated": True, "ok": False, "error": "unknown_tool"}))
        return
    try:
        args = json.loads(raw_args)
    except Exception:
        print(json.dumps({
            "lab": "ch03",
            "simulated": True,
            "ok": False,
            "error": "invalid_json",
            "message": "Tool arguments must be valid JSON. Check quotes, commas, and brackets.",
        }, indent=2))
        return
    errors = validate_args(args)
    if errors:
        result = {
            "lab": "ch03",
            "simulated": True,
            "ok": False,
            "error": "validation_failed",
            "tool": tool,
            "validation_errors": errors,
            "args": args,
        }
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return
    if tool == "calendar.write" and not approval:
        result = {
            "lab": "ch03",
            "simulated": True,
            "ok": False,
            "error": "approval_required",
            "tool": tool,
            "args": args,
            "policy": "blocked_by_policy: a write tool requires recorded human approval.",
        }
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return
    if tool == "calendar.read":
        tool_result = {
            "slots": [
                {"slot_id": "SIM-1", "start": "2026-06-02T16:00:00", "zone": args["zone"]},
                {"slot_id": "SIM-2", "start": "2026-06-02T17:00:00", "zone": args["zone"]},
            ],
            "source": "simulated local calendar",
        }
    else:
        tool_result = {
            "appointment_id": "SIM-APPT-001",
            "status": "created (simulated)",
            "args": args,
        }
    result = {
        "lab": "ch03",
        "simulated": True,
        "ok": True,
        "tool": tool,
        "args": args,
        "approval": approval,
        "tool_result": tool_result,
        "trace": ["validate_json_schema", "check_tool_permission", "check_approval_if_write", "execute_simulated_tool", "validate_output"],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
