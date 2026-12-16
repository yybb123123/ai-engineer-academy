#!/usr/bin/env python3
"""Lab 02 local simulation: sweep fictional model profiles. All numbers are simulated."""
import json
import sys


MODELS = [
    {"id": "swift", "name": "Swift-7 (simulated)", "cost": 45.0, "latency": 1.2, "quality": 80.0},
    {"id": "balanced", "name": "Balanced-14 (simulated)", "cost": 90.0, "latency": 2.1, "quality": 88.0},
    {"id": "reasoner", "name": "Reasoner-32 (simulated)", "cost": 180.0, "latency": 4.2, "quality": 95.0},
]


def main():
    payload = json.load(sys.stdin)
    params = payload.get("params") or {}
    budget = float(params.get("budget", 100))
    min_quality = float(params.get("min_quality", 85))
    max_latency = float(params.get("max_latency", 3.0))
    routing_allowed = bool(params.get("routing_allowed", False))
    rows = []
    for model in MODELS:
        context_options = [("short", 0.0, 0.0, 0.0), ("full", 42.0, 0.85, 0.6)]
        # Use one consistent invented context pack for the lab; only two settings per model.
        for context_name, context_quality, context_cost, context_latency in context_options:
            for effort_name, effort_quality, effort_cost, effort_latency in [
                ("low", 0.0, 0.0, 0.0),
                ("medium", 2.0, 12.0, 0.4),
            ]:
                routing_options = [("off", 0.0, 0.0, 0.0)]
                if routing_allowed:
                    routing_options.append(("tiered", 2.0, -20.0, -0.2))
                for route_name, route_quality, route_cost, route_latency in routing_options:
                    cost = round(model["cost"] + context_cost + effort_cost + route_cost, 2)
                    quality = min(100.0, model["quality"] + context_quality + effort_quality + route_quality)
                    latency = round(model["latency"] + context_latency + effort_latency + route_latency, 2)
                    passes = cost <= budget and quality >= min_quality and latency <= max_latency
                    rows.append({
                        "model": model["name"],
                        "context": context_name,
                        "effort": effort_name,
                        "routing": route_name if routing_allowed else "off",
                        "quality": quality,
                        "cost_per_1000": cost,
                        "latency": latency,
                        "meets_constraints": passes,
                    })
    passing = sorted(
        [row for row in rows if row["meets_constraints"]],
        key=lambda row: (row["cost_per_1000"], -row["quality"], row["latency"]),
    )
    recommended = passing[0] if passing else None
    result = {
        "lab": "ch02",
        "simulated": True,
        "ok": recommended is not None,
        "constraints": {"budget": budget, "min_quality": min_quality, "max_latency": max_latency, "routing_allowed": routing_allowed},
        "recommended": recommended,
        "configs_evaluated": len(rows),
        "passing_count": len(passing),
        "rows": rows,
        "notes": [
            "All model names, quality scores, costs, and latencies are fictional teaching values.",
            "This is a deterministic local sweep, not a live benchmark or Anthropic pricing.",
        ],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
