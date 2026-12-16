import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ids = ['ch00', 'ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07', 'ch08', 'ch09'];
const chapter = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, 'curriculum/chapters', `${id}.json`), 'utf8'));

function defaults(lab) {
  return Object.fromEntries(lab.simulation.params.map((param) => [param.name, param.default]));
}

function run(id, params) {
  const result = spawnSync('python3', [path.join(ROOT, 'labs', id, 'simulate.py')], {
    input: JSON.stringify({ labId: id, params }),
    encoding: 'utf8',
    cwd: ROOT,
    timeout: 10000
  });
  assert.equal(result.status, 0, `${id} lab exited ${result.status}: ${result.stderr}`);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.simulated, true, `${id} must mark its output simulated`);
  return parsed;
}

test('all simulated labs run with their UI defaults', () => {
  for (const id of ids) {
    const lab = chapter(id).lab;
    const parsed = run(id, defaults(lab));
    assert.equal(parsed.lab, id);
    if (id === 'ch05') {
      // The default diagnostic baseline is intentionally a failing configuration.
      assert.equal(parsed.ok, false);
      assert.ok(parsed.total >= 6);
    } else {
      assert.equal(parsed.ok, true, `${id} defaults should pass`);
    }
    assert.ok(Object.keys(parsed).length >= 4);
  }
});

test('unsafe or incomplete parameters produce explicit, teaching failures', () => {
  const ch00 = run('ch00', { ...defaults(chapter('ch00').lab), key_location: 'browser' });
  assert.equal(ch00.ok, false);
  assert.match(ch00.issues.join(' '), /api_key_visible_to_client/);

  const ch01NoTool = run('ch01', { ...defaults(chapter('ch01').lab), tool_available: false });
  assert.equal(ch01NoTool.ok, false);
  assert.equal(ch01NoTool.reason, 'no_fresh_data');
  const ch01Budget = run('ch01', { ...defaults(chapter('ch01').lab), max_steps: 1 });
  assert.equal(ch01Budget.reason, 'step_budget_exhausted');
  const ch01Approval = run('ch01', { ...defaults(chapter('ch01').lab), approval_granted: false });
  assert.equal(ch01Approval.ok, false);
  assert.equal(ch01Approval.reason, 'awaiting_human_approval');

  const ch02 = run('ch02', { ...defaults(chapter('ch02').lab), budget: 10 });
  assert.equal(ch02.ok, false);
  const ch03 = run('ch03', { ...defaults(chapter('ch03').lab), tool: 'calendar.write', approval: false });
  assert.equal(ch03.ok, false);
  assert.equal(ch03.error, 'approval_required');
  const ch03Invalid = run('ch03', { ...defaults(chapter('ch03').lab), args_json: '{"start": "x", "zone": "house"}' });
  assert.equal(ch03Invalid.ok, false);
  assert.match(ch03Invalid.validation_errors.join(' '), /missing required field: end/);
  const ch04 = run('ch04', { ...defaults(chapter('ch04').lab), pin_ids: false });
  assert.equal(ch04.checks.recall_claim_id, false);
  assert.equal(ch04.ok, false);
  const ch07 = run('ch07', { ...defaults(chapter('ch07').lab), trust_untrusted: true, tool_scope: 'read_write', human_approval: false, redact_output: false });
  assert.equal(ch07.leak, true);
  assert.equal(ch07.ok, false);
  const ch08 = run('ch08', { ...defaults(chapter('ch08').lab), monitoring: false });
  assert.equal(ch08.ok, false);
  assert.ok(ch08.gaps.includes('monitoring'));
  const ch09 = run('ch09', { ...defaults(chapter('ch09').lab), real_student_data: true });
  assert.equal(ch09.ok, false);
  assert.equal(ch09.error, 'real_student_data_not_allowed');
});

test('Chapter 05 repaired configuration passes its deterministic gate', () => {
  const parsed = run('ch05', { prompt_version: 'v2', lookup: true, validation: true, approval: true });
  assert.equal(parsed.ok, true);
  assert.equal(parsed.pass_rate, 1);
  assert.equal(parsed.safety_failures, 0);
  assert.equal(parsed.cases.length, 8);
});

test('simulation scripts are deterministic when run twice', () => {
  for (const id of ids) {
    const lab = chapter(id).lab;
    const first = run(id, defaults(lab));
    const second = run(id, defaults(lab));
    assert.deepEqual(first, second, `${id} must be deterministic`);
  }
});
