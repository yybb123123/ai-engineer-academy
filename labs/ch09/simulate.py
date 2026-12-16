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
            "message": "本项目仅使用虚构数据。请勿使用真实儿童记录。",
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
            "仅使用合成的组织与记录。",
            "不涉及真实儿童数据、消息发送或模型 API 调用。",
        ],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
