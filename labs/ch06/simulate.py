#!/usr/bin/env python3
"""Lab 06 local simulation: single-agent vs orchestrator/workers tradeoffs."""
import json
import math
import sys


def main():
    payload = json.load(sys.stdin)
    params = payload.get("params") or {}
    architecture = params.get("architecture", "single")
    tasks = int(params.get("tasks", 3))
    workers = int(params.get("workers", 3))
    dependencies = bool(params.get("dependencies", False))
    max_latency = float(params.get("max_latency", 8))
    if architecture not in ("single", "multi"):
        print(json.dumps({"lab": "ch06", "simulated": True, "ok": False, "error": "architecture must be single or multi"}))
        return
    if not 1 <= tasks <= 6 or not 1 <= workers <= 6:
        print(json.dumps({"lab": "ch06", "simulated": True, "ok": False, "error": "tasks and workers must be 1..6"}))
        return
    single = {
        "quality": min(96.0, 76.0 + 4.0 * tasks),
        "cost": round(1.2 * tasks + 1.0, 2),
        "latency": round(2.0 * tasks + 2.0, 2),
        "risk": "low",
        "note": "One trace; fixed workflow-style execution.",
    }
    multi_quality = min(96.0, 82.0 + 2.0 * tasks + min(workers, tasks))
    multi_cost = round(1.2 * tasks + 2.5 * workers + 2.0, 2)
    multi_latency = round(2.0 + 2.0 * math.ceil(tasks / max(1, min(workers, tasks))) + 1.0, 2)
    risk = "medium"
    if dependencies:
        multi_quality -= 6.0
        multi_latency += 4.0
        risk = "high"
    multi = {
        "quality": multi_quality,
        "cost": multi_cost,
        "latency": multi_latency,
        "risk": risk,
        "note": "Orchestrator adds merge overhead; dependencies cause failure propagation." if dependencies else "Workers run in parallel; orchestrator merges results.",
    }
    targets = {"quality_min": 85.0, "cost_max": 15.0, "latency_max": max_latency}
    for config in (single, multi):
        config["meets_targets"] = (
            config["quality"] >= targets["quality_min"]
            and config["cost"] <= targets["cost_max"]
            and config["latency"] <= targets["latency_max"]
        )
    passing = [name for name, config in (("single", single), ("multi", multi)) if config["meets_targets"]]
    passing.sort(key=lambda name: (single if name == "single" else multi)["cost"])
    selected = single if architecture == "single" else multi
    result = {
        "lab": "ch06",
        "simulated": True,
        "ok": selected["meets_targets"],
        "inputs": {"architecture": architecture, "tasks": tasks, "workers": workers, "dependencies": dependencies, "max_latency": max_latency},
        "targets": targets,
        "single": single,
        "multi": multi,
        "recommended": passing[0] if passing else None,
        "selection_meets_targets": selected["meets_targets"],
        "notes": ["All formulas and targets are fictional teaching assumptions, not measured agent behavior."],
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
