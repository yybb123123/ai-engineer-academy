#!/usr/bin/env bash
# Evidence-producing verification for AI Engineer Academy.
# Usage: bash scripts/verify.sh --full | bash scripts/verify.sh --quick
# --full runs unit/data/lab tests and the real Chrome Playwright suite.
set -uo pipefail
cd "$(dirname "$0")/.."

MODE="${1:---full}"
case "$MODE" in
  --full|--quick) ;;
  *) echo "Usage: bash scripts/verify.sh --full|--quick" >&2; exit 2 ;;
esac

EVIDENCE_DIR="tests/evidence"
mkdir -p "$EVIDENCE_DIR"
STEPS_FILE="$EVIDENCE_DIR/steps.tsv"
: > "$STEPS_FILE"
FAIL=0

run_step() {
  local name="$1"; shift
  local display="$*"
  local log="$EVIDENCE_DIR/${name}.log"
  echo "==> $name: $display"
  set +e
  "$@" >"$log" 2>&1
  local code=$?
  set -e
  printf '%s\t%s\t%s\n' "$name" "$display" "$code" >> "$STEPS_FILE"
  if [ "$code" -ne 0 ]; then
    FAIL=1
    echo "    FAILED ($code). See $log"
    tail -20 "$log" >&2
  else
    echo "    ok"
  fi
}

set -e
run_step static bash -c 'for f in public/js/*.js server/server.mjs tests/e2e.test.mjs tests/e2e-helpers.mjs; do node --check "$f" || exit 1; done'
run_step tests npm test

if [ "$MODE" = "--full" ]; then
  run_step e2e node tests/e2e.test.mjs
fi

set +e
python3 - "$MODE" "$FAIL" "$STEPS_FILE" "$EVIDENCE_DIR" <<'PY'
import json
import os
import sys
from datetime import datetime, timezone

mode, fail, steps_file, evidence_dir = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
steps = []
with open(steps_file, "r", encoding="utf-8") as handle:
    for line in handle:
        name, command, code = line.rstrip("\n").split("\t", 2)
        steps.append({
            "name": name,
            "command": command,
            "exitCode": int(code),
            "log": os.path.join(evidence_dir, name + ".log"),
        })

e2e_summary = None
e2e_path = os.path.join(evidence_dir, "e2e-summary.json")
if mode == "--full" and os.path.exists(e2e_path):
    try:
        with open(e2e_path, "r", encoding="utf-8") as handle:
            e2e_summary = json.load(handle)
    except json.JSONDecodeError:
        e2e_summary = {"result": "fail", "error": "e2e-summary.json was not valid JSON"}

all_steps_ok = all(step["exitCode"] == 0 for step in steps)
e2e_ok = (e2e_summary or {}).get("result") == "pass" if mode == "--full" else None
result = "pass" if all_steps_ok and int(fail) == 0 and (e2e_ok is True if mode == "--full" else True) else "fail"
summary = {
    "result": result,
    "mode": mode,
    "generatedAt": datetime.now(timezone.utc).isoformat(),
    "steps": steps,
    "e2e": e2e_summary,
    "note": "Evidence contains only outputs of commands actually run by scripts/verify.sh.",
}
with open(os.path.join(evidence_dir, "summary.json"), "w", encoding="utf-8") as handle:
    json.dump(summary, handle, indent=2)
print(json.dumps({"result": result, "mode": mode, "steps": len(steps)}, indent=2))
sys.exit(0 if result == "pass" else 1)
PY
exit $?
