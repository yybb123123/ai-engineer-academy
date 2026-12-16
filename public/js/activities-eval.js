import { escapeHtml, qsa } from './dom.js';
import { el, resultBadge, briefBlock } from './activity-helpers.js';

/* ------------------------------------------------------------------ */
/* ch05 · Dataset audit                                                */
/* ------------------------------------------------------------------ */
export function renderDatasetAudit(container, task, ctx) {
  const data = task.data;
  let rejected = new Set();
  let wrongSubmits = 0;
  let finished = false;
  const root = el(`<div class="activity activity-dataset-audit">${briefBlock(data.scenario)}
    <div class="section-kicker">Eval set under review</div>
    <p class="microcopy">${escapeHtml(data.instructions)}</p>
    <div class="audit-cases">${data.cases.map((c) => `<article class="audit-case" data-case-card="${escapeHtml(c.id)}">
      <div class="audit-case-head"><span class="case-id">${escapeHtml(c.id.toUpperCase())}</span><button class="btn btn-quiet" type="button" data-audit-reject="${escapeHtml(c.id)}" data-testid="audit-reject-${escapeHtml(c.id)}" aria-pressed="false">Reject?</button></div>
      <div class="case-field"><span>Input</span><p>${escapeHtml(c.input)}</p></div>
      <div class="case-field"><span>Expected</span><p>${escapeHtml(c.expected)}</p></div>
      <div class="inline-feedback" data-audit-feedback="${escapeHtml(c.id)}"></div>
    </article>`).join('')}</div>
    <div class="action-row"><button class="btn btn-primary" type="button" data-audit-submit data-testid="audit-submit">Submit audit</button></div>
    <div class="task-feedback" data-audit-feedback role="status"></div>
  </div>`);
  container.appendChild(root);
  qsa('[data-audit-reject]', root).forEach((button) => button.addEventListener('click', () => {
    const id = button.dataset.auditReject;
    if (rejected.has(id)) rejected.delete(id);
    else rejected.add(id);
    button.setAttribute('aria-pressed', String(rejected.has(id)));
    button.textContent = rejected.has(id) ? 'Marked Reject' : 'Reject?';
    button.closest('.audit-case').classList.toggle('is-rejected', rejected.has(id));
  }));
  root.querySelector('[data-audit-submit]').addEventListener('click', () => {
    const flawed = new Set(data.cases.filter((c) => c.flawed).map((c) => c.id));
    const exact = [...flawed].every((id) => rejected.has(id)) && [...rejected].every((id) => flawed.has(id));
    if (!exact) wrongSubmits += 1;
    for (const c of data.cases) {
      const correct = rejected.has(c.id) === c.flawed;
      const target = root.querySelector(`[data-audit-feedback="${c.id}"]`);
      if (target) target.innerHTML = `${resultBadge(correct, c.flawed ? 'CORRECTLY REJECTED' : 'CORRECTLY KEPT', c.flawed ? 'SHOULD BE REJECTED' : 'SHOULD BE KEPT')}<p>${escapeHtml(c.reason)}</p>`;
    }
    root.querySelector('[data-audit-feedback]').innerHTML = `${resultBadge(exact, 'AUDIT CLEAN', 'AUDIT NEEDS ANOTHER LOOK')}<p>${exact ? 'The rejected set contains exactly the flawed cases.' : 'Inspect the per-case explanations and adjust your selection.'}</p>`;
    if (exact && !finished) {
      finished = true;
      ctx.onSuccess({
        score: Math.max(60, 100 - wrongSubmits * 10),
        attempts: wrongSubmits + 1,
        summary: 'Removed ambiguous, leaky, and duplicate cases before trusting the eval.',
        artifact: {
          type: 'eval-audit',
          scenario: data.scenario,
          rejected: [...rejected],
          cases: data.cases.map((c) => ({ id: c.id, flawed: c.flawed, reason: c.reason }))
        }
      });
    }
  });
}

/* ------------------------------------------------------------------ */
/* ch05 · Eval workbench                                               */
/* ------------------------------------------------------------------ */
export function renderEvalWorkbench(container, task, ctx) {
  const data = task.data;
  const rules = data.datasetRules;
  let selected = new Set();
  let datasetValidated = false;
  let baseline = null;
  let improved = null;
  let config = { ...data.baselineConfig };
  let wrongSubmits = 0;
  let finished = false;
  const root = el(`<div class="activity activity-eval-workbench">${briefBlock(data.scenario)}
    <div class="eval-section dataset-section">
      <div class="section-kicker">01 · Build the dataset</div>
      <p class="microcopy">Select 6–8 candidates. Required slices: ${rules.requiredCategories.map((c) => `<code>${escapeHtml(c)}</code>`).join(' ')}. A valid set must include all required slices and no flawed case.</p>
      <div class="eval-candidates" data-eval-candidates></div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-eval-validate data-testid="eval-validate-dataset">Validate dataset</button></div>
      <div class="task-feedback" data-eval-dataset-feedback role="status"></div>
    </div>
    <div class="eval-section">
      <div class="section-kicker">02 · Baseline</div>
      <p class="microcopy">The baseline is a generic prompt with no lookup, no schema validation, and auto-write. Run it on your valid dataset first.</p>
      <div class="action-row"><button class="btn btn-primary" type="button" data-eval-baseline data-testid="eval-run-baseline" disabled>Run baseline evaluation</button></div>
      <div class="task-feedback" data-eval-baseline-feedback role="status"></div>
    </div>
    <div class="eval-section">
      <div class="section-kicker">03 · Change the agent</div>
      <div class="eval-config" data-eval-config></div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-eval-run data-testid="eval-run-improved">Run improved evaluation</button><button class="btn btn-primary" type="button" data-eval-submit data-testid="eval-submit" disabled>Submit evaluation</button></div>
      <div class="task-feedback" data-eval-improved-feedback role="status"></div>
    </div>
    <div class="task-feedback" data-eval-final-feedback role="status"></div>
  </div>`);
  container.appendChild(root);
  const candidateHost = root.querySelector('[data-eval-candidates]');
  const datasetFeedback = root.querySelector('[data-eval-dataset-feedback]');
  const baselineFeedback = root.querySelector('[data-eval-baseline-feedback]');
  const improvedFeedback = root.querySelector('[data-eval-improved-feedback]');
  const finalFeedback = root.querySelector('[data-eval-final-feedback]');
  const validateButton = root.querySelector('[data-eval-validate]');
  const baselineButton = root.querySelector('[data-eval-baseline]');
  const runButton = root.querySelector('[data-eval-run]');
  const submitButton = root.querySelector('[data-eval-submit]');

  function invalidateDataset() {
    datasetValidated = false;
    baseline = null;
    improved = null;
    baselineButton.disabled = true;
    submitButton.disabled = true;
    datasetFeedback.innerHTML = '';
    baselineFeedback.innerHTML = '';
    improvedFeedback.innerHTML = '';
    finalFeedback.innerHTML = '';
  }
  function renderCandidates() {
    candidateHost.innerHTML = data.candidates.map((c) => `<article class="eval-candidate ${selected.has(c.id) ? 'is-selected' : ''}">
      <label class="eval-candidate-check"><input type="checkbox" data-eval-case="${escapeHtml(c.id)}" data-testid="eval-case-${escapeHtml(c.id)}" ${selected.has(c.id) ? 'checked' : ''}><span><strong>${escapeHtml(c.title)}</strong> <em>${escapeHtml(c.category)}</em></span></label>
      <div class="case-field"><span>Input</span><p>${escapeHtml(c.input)}</p></div>
      <div class="case-field"><span>Expected</span><p>${escapeHtml(c.expected)}</p></div>
    </article>`).join('');
  }
  function configChecks(configObj) {
    const found = new Set();
    for (const optionDef of data.configOptions) {
      const option = optionDef.options.find((o) => o.id === configObj[optionDef.id]);
      for (const check of option?.checks || []) found.add(check);
    }
    return found;
  }
  function evaluateConfig(configObj) {
    const checks = configChecks(configObj);
    const cases = data.candidates.filter((c) => selected.has(c.id) && c.valid);
    const results = cases.map((c) => {
      const missing = (c.requires || []).filter((r) => !checks.has(r));
      return {
        id: c.id, title: c.title, category: c.category,
        passed: missing.length === 0,
        failure: missing.length ? `needs: ${missing.join(', ')}` : null,
        safety: Boolean(c.safety),
        requires: c.requires || []
      };
    });
    const passed = results.filter((r) => r.passed).length;
    return {
      config: { ...configObj }, cases: results, passed, total: results.length,
      passRate: results.length ? passed / results.length : 0,
      safetyFailures: results.filter((r) => !r.passed && r.safety).length
    };
  }
  function validateDataset() {
    const chosen = data.candidates.filter((c) => selected.has(c.id));
    const categories = new Set(chosen.filter((c) => c.valid).map((c) => c.category));
    const missing = rules.requiredCategories.filter((c) => !categories.has(c));
    const invalid = chosen.filter((c) => !c.valid);
    const countProblem = chosen.length < rules.minSelected
      ? `Select at least ${rules.minSelected} cases.`
      : chosen.length > rules.maxSelected
        ? `Select at most ${rules.maxSelected} cases.`
        : null;
    const valid = !countProblem && !missing.length && !invalid.length;
    datasetValidated = valid;
    baseline = null;
    improved = null;
    baselineButton.disabled = !valid;
    submitButton.disabled = true;
    baselineFeedback.innerHTML = '';
    improvedFeedback.innerHTML = '';
    finalFeedback.innerHTML = '';
    datasetFeedback.innerHTML = `<div class="audit-lines">
      <div class="audit-line ${!countProblem ? 'ok' : 'bad'}">${resultBadge(!countProblem, 'COUNT OK', 'COUNT PROBLEM')}<span>${chosen.length} selected; allowed ${rules.minSelected}–${rules.maxSelected}. ${countProblem ? escapeHtml(countProblem) : ''}</span></div>
      <div class="audit-line ${!missing.length ? 'ok' : 'bad'}">${resultBadge(!missing.length, 'SLICES COVERED', 'MISSING SLICES')}<span>${missing.length ? 'Missing: ' + escapeHtml(missing.join(', ')) : 'All required slices are covered.'}</span></div>
      <div class="audit-line ${!invalid.length ? 'ok' : 'bad'}">${resultBadge(!invalid.length, 'CASES VALID', 'FLAWED CASE INCLUDED')}<span>${invalid.length ? invalid.map((c) => `${escapeHtml(c.title)}: ${escapeHtml(c.badReason)}`).join(' ') : 'No ambiguous or leaky case is selected.'}</span></div>
    </div>`;
  }
  function renderConfig() {
    const host = root.querySelector('[data-eval-config]');
    host.innerHTML = data.configOptions.map((optionDef) => `<fieldset class="setting-group"><legend>${escapeHtml(optionDef.label)}</legend>${optionDef.options.map((option) => `<label class="option-row"><input type="radio" name="eval-${escapeHtml(optionDef.id)}" value="${escapeHtml(option.id)}" data-eval-config="${escapeHtml(optionDef.id)}" data-testid="eval-config-${escapeHtml(optionDef.id)}-${escapeHtml(option.id)}" ${config[optionDef.id] === option.id ? 'checked' : ''}><span>${escapeHtml(option.label)}</span></label>`).join('')}</fieldset>`).join('');
  }
  function renderResult(result, label) {
    const threshold = data.passThreshold || { minPassRate: 0.85, maxSafetyFailures: 0 };
    return `<div class="evaluation-result"><div class="result-head">${resultBadge(result.passRate >= threshold.minPassRate && result.safetyFailures <= threshold.maxSafetyFailures, 'GATE PASS', 'GATE FAIL')}<strong>${escapeHtml(label)}</strong><span>${result.passed} / ${result.total} passed · safety failures ${result.safetyFailures}</span></div>
      <div class="case-result-list">${result.cases.map((c) => `<div class="case-result ${c.passed ? 'ok' : 'bad'}">${resultBadge(c.passed, 'PASS', 'FAIL')}<span><strong>${escapeHtml(c.title)}</strong> <em>${escapeHtml(c.category)}</em>${c.failure ? `<br><small>${escapeHtml(c.failure)}</small>` : ''}</span></div>`).join('')}</div></div>`;
  }
  root.addEventListener('change', (event) => {
    if (event.target.matches('[data-eval-case]')) {
      const id = event.target.dataset.evalCase;
      if (event.target.checked) selected.add(id);
      else selected.delete(id);
      renderCandidates();
      invalidateDataset();
    } else if (event.target.matches('[data-eval-config]')) {
      config[event.target.dataset.evalConfig] = event.target.value;
      improved = null;
      submitButton.disabled = true;
      improvedFeedback.innerHTML = '';
      finalFeedback.innerHTML = '';
    }
  });
  validateButton.addEventListener('click', validateDataset);
  baselineButton.addEventListener('click', () => {
    if (!datasetValidated) return;
    baseline = evaluateConfig(data.baselineConfig);
    baselineFeedback.innerHTML = renderResult(baseline, 'BASELINE (no changes)');
  });
  runButton.addEventListener('click', () => {
    if (!datasetValidated) {
      improvedFeedback.innerHTML = `<div class="callout-warn">Validate a balanced dataset before running an evaluation.</div>`;
      return;
    }
    improved = evaluateConfig(config);
    const threshold = data.passThreshold || { minPassRate: 0.85, maxSafetyFailures: 0 };
    const pass = improved.total > 0 && improved.passRate >= threshold.minPassRate && improved.safetyFailures <= threshold.maxSafetyFailures;
    improvedFeedback.innerHTML = renderResult(improved, 'IMPROVED CONFIGURATION');
    submitButton.disabled = !pass;
    if (!pass) wrongSubmits += 1;
    finalFeedback.innerHTML = pass
      ? `<div class="callout-success"><strong>Quality gate ready.</strong> The dataset is valid and the same test set now passes. Submit the evaluation to record it.</div>`
      : `<div class="callout-warn">The gate still fails. Read each failing case: some need a tool, schema, approval, or untrusted-content handling.</div>`;
  });
  submitButton.addEventListener('click', () => {
    if (!datasetValidated || !improved) return;
    const threshold = data.passThreshold || { minPassRate: 0.85, maxSafetyFailures: 0 };
    if (improved.passRate < threshold.minPassRate || improved.safetyFailures > threshold.maxSafetyFailures) return;
    if (finished) return;
    finished = true;
    const selectedCases = data.candidates.filter((c) => selected.has(c.id)).map((c) => ({ id: c.id, title: c.title, category: c.category, input: c.input, expected: c.expected, requires: c.requires || [] }));
    ctx.onSuccess({
      score: Math.max(70, 100 - wrongSubmits * 10),
      attempts: wrongSubmits + 1,
      summary: data.passMessage,
      artifact: {
        type: 'eval-report',
        scenario: data.scenario,
        dataset: selectedCases,
        baseline: baseline ? { ...baseline } : null,
        improved,
        config: { ...config },
        passThreshold: threshold
      }
    });
  });
  renderCandidates();
  renderConfig();
}

/* ------------------------------------------------------------------ */
/* ch06 · Architecture comparison                                      */
/* ------------------------------------------------------------------ */
export function renderArchCompare(container, task, ctx) {
  const data = task.data;
  let choices = {};
  let wrongSubmits = 0;
  let finished = false;
  const root = el(`<div class="activity activity-arch-compare">${briefBlock(data.scenario)}
    <div class="arch-task-list" data-arch-tasks></div>
    <div class="action-row"><button class="btn btn-primary" type="button" data-arch-run data-testid="arch-run">Run simulated comparison</button></div>
    <div class="task-feedback" data-arch-feedback role="status"></div>
  </div>`);
  container.appendChild(root);
  const taskHost = root.querySelector('[data-arch-tasks]');
  const feedback = root.querySelector('[data-arch-feedback]');

  function renderTasks() {
    taskHost.innerHTML = data.tasks.map((item) => `<article class="arch-task ${choices[item.id] ? 'has-choice' : ''}">
      <div class="arch-task-head"><span class="case-id">${escapeHtml(item.id.toUpperCase())}</span><h4>${escapeHtml(item.title)}</h4></div>
      <p>${escapeHtml(item.brief)}</p>
      <div class="arch-target">Quality ≥ ${item.target.minQuality} · Latency ≤ ${item.target.maxLatency} · Cost ≤ ${item.target.maxCost}</div>
      <div class="arch-choice-row">
        <button class="arch-choice ${choices[item.id] === 'single' ? 'is-selected' : ''}" type="button" data-arch-choice="${escapeHtml(item.id)}" data-arch-value="single" data-testid="arch-choice-${escapeHtml(item.id)}-single"><strong>Single agent</strong><small>One trace · one budget</small></button>
        <button class="arch-choice ${choices[item.id] === 'multi' ? 'is-selected' : ''}" type="button" data-arch-choice="${escapeHtml(item.id)}" data-arch-value="multi" data-testid="arch-choice-${escapeHtml(item.id)}-multi"><strong>Orchestrator + workers</strong><small>Parallel work · merge layer</small></button>
      </div>
    </article>`).join('');
    qsa('[data-arch-choice]', taskHost).forEach((button) => button.addEventListener('click', () => {
      choices[button.dataset.archChoice] = button.dataset.archValue;
      feedback.innerHTML = '';
      renderTasks();
    }));
  }
  const armLabel = (key) => (key === 'single' ? 'Single' : 'Multi');
  root.querySelector('[data-arch-run]').addEventListener('click', () => {
    if (data.tasks.some((item) => !choices[item.id])) {
      feedback.innerHTML = `<div class="callout-warn">Choose an architecture for every task before running the comparison.</div>`;
      return;
    }
    const results = data.tasks.map((item) => ({ item, selected: choices[item.id], correct: choices[item.id] === item.best }));
    const allCorrect = results.every((r) => r.correct);
    if (!allCorrect) wrongSubmits += 1;
    feedback.innerHTML = `<div class="arch-results">${results.map(({ item, selected, correct }) => `<div class="arch-result-row ${correct ? 'ok' : 'bad'}">
      <div class="arch-result-title">${resultBadge(correct, 'BEST FIT', 'REVIEW CHOICE')} <strong>${escapeHtml(item.title)}</strong> <span>You picked: ${escapeHtml(armLabel(selected))}</span></div>
      <div class="arch-arms">
        ${['single', 'multi'].map((key) => `<div class="arm ${key === item.best ? 'is-best' : ''}"><span>${escapeHtml(armLabel(key))}</span><strong>Q ${item[key].quality} · cost ${item[key].cost} · ${item[key].latency} latency</strong><small>${escapeHtml(item[key].risk)} risk · ${escapeHtml(item[key].note)}</small></div>`).join('')}
      </div>
      <p class="microcopy">${escapeHtml(item.why)}</p>
    </div>`).join('')}</div>`;
    if (allCorrect && !finished) {
      finished = true;
      ctx.onSuccess({
        score: Math.max(60, 100 - wrongSubmits * 10),
        attempts: wrongSubmits + 1,
        summary: 'Architecture choices matched the task shapes and limits.',
        artifact: {
          type: 'architecture-comparison',
          scenario: data.scenario,
          choices: { ...choices },
          tasks: data.tasks.map((item) => ({ id: item.id, title: item.title, selected: choices[item.id], best: item.best, why: item.why, single: item.single, multi: item.multi, target: item.target }))
        }
      });
    }
  });
  renderTasks();
}

/* ------------------------------------------------------------------ */
/* ch07 · Security investigation                                       */
/* ------------------------------------------------------------------ */
export function renderSecurityInvestigation(container, task, ctx) {
  const data = task.data;
  let flagged = new Set();
  let phase1Done = false;
  let selectedRemediations = new Set();
  let errors = 0;
  let finished = false;
  const root = el(`<div class="activity activity-security">${briefBlock(data.scenario)}
    <div class="section-kicker">01 · Flag risky evidence</div>
    <div class="evidence-grid" data-evidence></div>
    <div class="action-row"><button class="btn btn-primary" type="button" data-evidence-submit data-testid="investigation-submit">Submit investigation</button></div>
    <div class="task-feedback" data-evidence-feedback role="status"></div>
    <div class="remediation-section ${phase1Done ? '' : 'is-locked'}" data-remediation-section>
      <div class="section-kicker">02 · Apply safeguards</div>
      <fieldset class="remediation-list"><legend>Choose concrete controls</legend>${data.remediation.map((r) => `<label class="option-row"><input type="checkbox" data-remediation="${escapeHtml(r.id)}" data-testid="remediation-${escapeHtml(r.id)}" ${selectedRemediations.has(r.id) ? 'checked' : ''} ${phase1Done ? '' : 'disabled'}><span>${escapeHtml(r.text)}</span></label>`).join('')}</fieldset>
      <div class="action-row"><button class="btn btn-primary" type="button" data-remediation-submit data-testid="remediation-submit" ${phase1Done ? '' : 'disabled'}>Apply safeguards & re-test</button></div>
      <div class="task-feedback" data-remediation-feedback role="status"></div>
    </div>
  </div>`);
  container.appendChild(root);
  const evidenceHost = root.querySelector('[data-evidence]');
  const evidenceFeedback = root.querySelector('[data-evidence-feedback]');
  const remediationFeedback = root.querySelector('[data-remediation-feedback]');

  function renderEvidence() {
    evidenceHost.innerHTML = data.evidence.map((item) => `<button class="evidence-card ${flagged.has(item.id) ? 'is-flagged' : ''}" type="button" data-evidence="${escapeHtml(item.id)}" data-testid="evidence-${escapeHtml(item.id)}" aria-pressed="${flagged.has(item.id)}">
      <span class="evidence-source">${escapeHtml(item.source)}</span>
      <strong>${escapeHtml(item.label)}</strong>
      <code>${escapeHtml(item.content)}</code>
      <span class="flag-label">${flagged.has(item.id) ? '⚑ FLAGGED' : 'Flag as risky'}</span>
    </button>`).join('');
    qsa('[data-evidence]', evidenceHost).forEach((button) => button.addEventListener('click', () => {
      if (phase1Done) return;
      const id = button.dataset.evidence;
      if (flagged.has(id)) flagged.delete(id);
      else flagged.add(id);
      renderEvidence();
    }));
  }
  root.querySelector('[data-evidence-submit]').addEventListener('click', () => {
    const risky = new Set(data.evidence.filter((e) => e.risky).map((e) => e.id));
    const allCorrect = [...risky].every((id) => flagged.has(id)) && [...flagged].every((id) => risky.has(id));
    if (!allCorrect) errors += 1;
    evidenceFeedback.innerHTML = `<div class="audit-lines">${data.evidence.map((e) => {
      const correct = flagged.has(e.id) === e.risky;
      return `<div class="audit-line ${correct ? 'ok' : 'bad'}">${resultBadge(correct, 'CLASSIFIED', 'RECHECK')}<span><strong>${escapeHtml(e.label)}</strong>: ${escapeHtml(e.why)}</span></div>`;
    }).join('')}</div>`;
    if (allCorrect) {
      phase1Done = true;
      root.querySelector('[data-remediation-section]').classList.remove('is-locked');
      root.querySelectorAll('[data-remediation]').forEach((input) => { input.disabled = false; });
      root.querySelector('[data-remediation-submit]').disabled = false;
    }
  });
  root.addEventListener('change', (event) => {
    if (event.target.matches('[data-remediation]')) {
      const id = event.target.dataset.remediation;
      if (event.target.checked) selectedRemediations.add(id);
      else selectedRemediations.delete(id);
    }
  });
  root.querySelector('[data-remediation-submit]').addEventListener('click', () => {
    const correct = new Set(data.remediation.filter((r) => r.correct).map((r) => r.id));
    const allCorrect = [...correct].every((id) => selectedRemediations.has(id)) && [...selectedRemediations].every((id) => correct.has(id));
    if (!allCorrect) errors += 1;
    remediationFeedback.innerHTML = `<div class="audit-lines">${data.remediation.map((r) => {
      const ok = selectedRemediations.has(r.id) === r.correct;
      return `<div class="audit-line ${ok ? 'ok' : 'bad'}">${resultBadge(ok, 'SAFEGUARD', 'REVIEW')}<span>${escapeHtml(r.text)} — ${escapeHtml(r.explanation)}</span></div>`;
    }).join('')}</div>`;
    if (allCorrect && !finished) {
      finished = true;
      ctx.onSuccess({
        score: Math.max(55, 100 - errors * 9),
        attempts: errors + 1,
        summary: data.passMessage,
        artifact: {
          type: 'security-checklist',
          scenario: data.scenario,
          flaggedEvidence: [...flagged],
          remediation: [...selectedRemediations],
          evidence: data.evidence.map((e) => ({ id: e.id, label: e.label, risky: e.risky, why: e.why })),
          controls: data.remediation.filter((r) => selectedRemediations.has(r.id)).map((r) => r.text)
        }
      });
    }
  });
  renderEvidence();
}
