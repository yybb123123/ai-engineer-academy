#!/usr/bin/env python3
"""Lab 09 local simulation: Afterschool AI OS readiness gates."""
import json
import sys


def main():
    payload = json.load(sys.stdin)
    params = payload.get("params") or {}
    role = bool(params.get("role_based_access", True))
    parent_approval = bool(params.get("parent_approval", True))
    eval_gate = bool(params.get("eval_gate", True))
    redaction = bool(params.get("pii_redaction", True))
    audit = bool(params.get("audit_logs", True))
    real_data = bool(params.get("real_student_data", False))
    if real_data:
        result = {
            "lab": "ch09",
            "simulated": True,
            "ok": False,
            "error": "real_student_data_not_allowed",
            "message": "This project uses fictional data only. Do not use real child records.",
        }
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return
    gates = {
        "enrollment": role,
        "parent_communication": parent_approval,
        "schedule": True,
        "compliance_reminder": True,
        "documents": redaction,
        "ai_evaluation": eval_gate,
        "data_security": role and audit and redaction,
    }
    failed = [key for key, passed in gates.items() if not passed]
    score = round(100.0 * sum(1 for passed in gates.values() if passed) / len(gates), 1)
    result = {
        "lab": "ch09",
        "simulated": True,
        "ok": not failed,
        "score": score,
        "gates": gates,
        "failed_gates": failed,
        "data_policy": "fictional_only",
        "notes": [
            "Synthetic organization and records only.",
            "No real child data, message send, or model API call is involved.",
        ],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
