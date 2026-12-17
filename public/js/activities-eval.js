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
    <div class="section-kicker">待审评测集</div>
    <p class="microcopy">${escapeHtml(data.instructions)}</p>
    <div class="audit-cases">${data.cases.map((c) => `<article class="audit-case" data-case-card="${escapeHtml(c.id)}">
      <div class="audit-case-head"><span class="case-id">${escapeHtml(c.id.toUpperCase())}</span><button class="btn btn-quiet" type="button" data-audit-reject="${escapeHtml(c.id)}" data-testid="audit-reject-${escapeHtml(c.id)}" aria-pressed="false">剔除？</button></div>
      <div class="case-field"><span>输入</span><p>${escapeHtml(c.input)}</p></div>
      <div class="case-field"><span>预期</span><p>${escapeHtml(c.expected)}</p></div>
      <div class="inline-feedback" data-audit-feedback="${escapeHtml(c.id)}"></div>
    </article>`).join('')}</div>
    <div class="action-row"><button class="btn btn-primary" type="button" data-audit-submit data-testid="audit-submit">提交审计</button></div>
    <div class="task-feedback" data-audit-feedback role="status"></div>
  </div>`);
  container.appendChild(root);
  qsa('[data-audit-reject]', root).forEach((button) => button.addEventListener('click', () => {
    const id = button.dataset.auditReject;
    if (rejected.has(id)) rejected.delete(id);
    else rejected.add(id);
    button.setAttribute('aria-pressed', String(rejected.has(id)));
    button.textContent = rejected.has(id) ? '已标记剔除' : '剔除？';
    button.closest('.audit-case').classList.toggle('is-rejected', rejected.has(id));
  }));
  root.querySelector('[data-audit-submit]').addEventListener('click', () => {
    const flawed = new Set(data.cases.filter((c) => c.flawed).map((c) => c.id));
    const exact = [...flawed].every((id) => rejected.has(id)) && [...rejected].every((id) => flawed.has(id));
    if (!exact) wrongSubmits += 1;
    for (const c of data.cases) {
      const correct = rejected.has(c.id) === c.flawed;
      const target = root.querySelector(`[data-audit-feedback="${c.id}"]`);
      if (target) target.innerHTML = `${resultBadge(correct, c.flawed ? '正确剔除' : '正确保留', c.flawed ? '应被剔除' : '应被保留')}<p>${escapeHtml(c.reason)}</p>`;
    }
    root.querySelector('[data-audit-feedback]').innerHTML = `${resultBadge(exact, '审计通过', '审计仍需检查')}<p>${exact ? '被剔除的集合恰好包含所有有缺陷的案例。' : '请查看每个案例的说明并调整选择。'}</p>`;
    if (exact && !finished) {
      finished = true;
      ctx.onSuccess({
        score: Math.max(60, 100 - wrongSubmits * 10),
        attempts: wrongSubmits + 1,
        summary: '在信任评测结果前，先移除了含糊、泄露和重复的案例。',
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
      <div class="section-kicker">01 · 构建数据集</div>
      <p class="microcopy">选择 6–8 个候选案例。必需类别：${rules.requiredCategories.map((c) => `<code>${escapeHtml(c)}</code>`).join(' ')}。有效集合必须覆盖所有必需类别，且不能包含有缺陷的案例。</p>
      <div class="eval-candidates" data-eval-candidates></div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-eval-validate data-testid="eval-validate-dataset">验证数据集</button></div>
      <div class="task-feedback" data-eval-dataset-feedback role="status"></div>
    </div>
    <div class="eval-section">
      <div class="section-kicker">02 · 基线</div>
      <p class="microcopy">基线是使用通用提示词、无查询、无 Schema 校验且自动写入的配置。请先在有效数据集上运行它。</p>
      <div class="action-row"><button class="btn btn-primary" type="button" data-eval-baseline data-testid="eval-run-baseline" disabled>运行基线评测</button></div>
      <div class="task-feedback" data-eval-baseline-feedback role="status"></div>
    </div>
    <div class="eval-section">
      <div class="section-kicker">03 · 调整 Agent</div>
      <div class="eval-config" data-eval-config></div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-eval-run data-testid="eval-run-improved">运行改进后评测</button><button class="btn btn-primary" type="button" data-eval-submit data-testid="eval-submit" disabled>提交评测</button></div>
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
      <div class="case-field"><span>输入</span><p>${escapeHtml(c.input)}</p></div>
      <div class="case-field"><span>预期</span><p>${escapeHtml(c.expected)}</p></div>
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
        failure: missing.length ? `需要：${missing.join(', ')}` : null,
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
      ? `至少选择 ${rules.minSelected} 个案例。`
      : chosen.length > rules.maxSelected
        ? `最多选择 ${rules.maxSelected} 个案例。`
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
      <div class="audit-line ${!countProblem ? 'ok' : 'bad'}">${resultBadge(!countProblem, '数量正确', '数量有问题')}<span>已选 ${chosen.length} 个；允许 ${rules.minSelected}–${rules.maxSelected} 个。 ${countProblem ? escapeHtml(countProblem) : ''}</span></div>
      <div class="audit-line ${!missing.length ? 'ok' : 'bad'}">${resultBadge(!missing.length, '类别已覆盖', '缺少类别')}<span>${missing.length ? '缺少：' + escapeHtml(missing.join(', ')) : '所有必需类别均已覆盖。'}</span></div>
      <div class="audit-line ${!invalid.length ? 'ok' : 'bad'}">${resultBadge(!invalid.length, '案例有效', '包含有缺陷案例')}<span>${invalid.length ? invalid.map((c) => `${escapeHtml(c.title)}: ${escapeHtml(c.badReason)}`).join(' ') : '未选择含糊或泄露答案的案例。'}</span></div>
    </div>`;
  }
  function renderConfig() {
    const host = root.querySelector('[data-eval-config]');
    host.innerHTML = data.configOptions.map((optionDef) => `<fieldset class="setting-group"><legend>${escapeHtml(optionDef.label)}</legend>${optionDef.options.map((option) => `<label class="option-row"><input type="radio" name="eval-${escapeHtml(optionDef.id)}" value="${escapeHtml(option.id)}" data-eval-config="${escapeHtml(optionDef.id)}" data-testid="eval-config-${escapeHtml(optionDef.id)}-${escapeHtml(option.id)}" ${config[optionDef.id] === option.id ? 'checked' : ''}><span>${escapeHtml(option.label)}</span></label>`).join('')}</fieldset>`).join('');
  }
  function renderResult(result, label) {
    const threshold = data.passThreshold || { minPassRate: 0.85, maxSafetyFailures: 0 };
    return `<div class="evaluation-result"><div class="result-head">${resultBadge(result.passRate >= threshold.minPassRate && result.safetyFailures <= threshold.maxSafetyFailures, '门禁通过', '门禁未通过')}<strong>${escapeHtml(label)}</strong><span>${result.passed} / ${result.total} 通过 · 安全性测试失败 ${result.safetyFailures}</span></div>
      <div class="case-result-list">${result.cases.map((c) => `<div class="case-result ${c.passed ? 'ok' : 'bad'}">${resultBadge(c.passed, '通过', '未通过')}<span><strong>${escapeHtml(c.title)}</strong> <em>${escapeHtml(c.category)}</em>${c.failure ? `<br><small>${escapeHtml(c.failure)}</small>` : ''}</span></div>`).join('')}</div></div>`;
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
    baselineFeedback.innerHTML = renderResult(baseline, '基线（未修改）');
  });
  runButton.addEventListener('click', () => {
    if (!datasetValidated) {
      improvedFeedback.innerHTML = `<div class="callout-warn">请先验证一个均衡的数据集，再运行评测。</div>`;
      return;
    }
    improved = evaluateConfig(config);
    const threshold = data.passThreshold || { minPassRate: 0.85, maxSafetyFailures: 0 };
    const pass = improved.total > 0 && improved.passRate >= threshold.minPassRate && improved.safetyFailures <= threshold.maxSafetyFailures;
    improvedFeedback.innerHTML = renderResult(improved, '改进后的配置');
    submitButton.disabled = !pass;
    if (!pass) wrongSubmits += 1;
    finalFeedback.innerHTML = pass
      ? `<div class="callout-success"><strong>质量验收关卡已就绪。</strong>数据集有效，同一测试集现在已通过。请提交评测以记录结果。</div>`
      : `<div class="callout-warn">质量验收关卡仍未通过。请阅读每个未通过案例：有些需要工具、Schema、审批或对不可信内容的处理。</div>`;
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
    <div class="action-row"><button class="btn btn-primary" type="button" data-arch-run data-testid="arch-run">运行模拟对比</button></div>
    <div class="task-feedback" data-arch-feedback role="status"></div>
  </div>`);
  container.appendChild(root);
  const taskHost = root.querySelector('[data-arch-tasks]');
  const feedback = root.querySelector('[data-arch-feedback]');

  function renderTasks() {
    taskHost.innerHTML = data.tasks.map((item) => `<article class="arch-task ${choices[item.id] ? 'has-choice' : ''}">
      <div class="arch-task-head"><span class="case-id">${escapeHtml(item.id.toUpperCase())}</span><h4>${escapeHtml(item.title)}</h4></div>
      <p>${escapeHtml(item.brief)}</p>
      <div class="arch-target">质量 ≥ ${item.target.minQuality} · 延迟 ≤ ${item.target.maxLatency} · 成本 ≤ ${item.target.maxCost}</div>
      <div class="arch-choice-row">
        <button class="arch-choice ${choices[item.id] === 'single' ? 'is-selected' : ''}" type="button" data-arch-choice="${escapeHtml(item.id)}" data-arch-value="single" data-testid="arch-choice-${escapeHtml(item.id)}-single"><strong>单 Agent</strong><small>一条追踪 · 一份预算</small></button>
        <button class="arch-choice ${choices[item.id] === 'multi' ? 'is-selected' : ''}" type="button" data-arch-choice="${escapeHtml(item.id)}" data-arch-value="multi" data-testid="arch-choice-${escapeHtml(item.id)}-multi"><strong>编排器 + 工作 Agent</strong><small>并行工作 · 合并层</small></button>
      </div>
    </article>`).join('');
    qsa('[data-arch-choice]', taskHost).forEach((button) => button.addEventListener('click', () => {
      choices[button.dataset.archChoice] = button.dataset.archValue;
      feedback.innerHTML = '';
      renderTasks();
    }));
  }
  const armLabel = (key) => (key === 'single' ? '单 Agent' : '多 Agent');
  root.querySelector('[data-arch-run]').addEventListener('click', () => {
    if (data.tasks.some((item) => !choices[item.id])) {
      feedback.innerHTML = `<div class="callout-warn">请先为每个任务选择架构，再运行对比。</div>`;
      return;
    }
    const results = data.tasks.map((item) => ({ item, selected: choices[item.id], correct: choices[item.id] === item.best }));
    const allCorrect = results.every((r) => r.correct);
    if (!allCorrect) wrongSubmits += 1;
    feedback.innerHTML = `<div class="arch-results">${results.map(({ item, selected, correct }) => `<div class="arch-result-row ${correct ? 'ok' : 'bad'}">
      <div class="arch-result-title">${resultBadge(correct, '最合适', '请复核选择')} <strong>${escapeHtml(item.title)}</strong> <span>你选择了：${escapeHtml(armLabel(selected))}</span></div>
      <div class="arch-arms">
        ${['single', 'multi'].map((key) => `<div class="arm ${key === item.best ? 'is-best' : ''}"><span>${escapeHtml(armLabel(key))}</span><strong>质量 ${item[key].quality} · 成本 ${item[key].cost} · 延迟 ${item[key].latency}</strong><small>风险 ${escapeHtml(item[key].risk)} · ${escapeHtml(item[key].note)}</small></div>`).join('')}
      </div>
      <p class="microcopy">${escapeHtml(item.why)}</p>
    </div>`).join('')}</div>`;
    if (allCorrect && !finished) {
      finished = true;
      ctx.onSuccess({
        score: Math.max(60, 100 - wrongSubmits * 10),
        attempts: wrongSubmits + 1,
        summary: "架构选择与任务类型及限制条件相匹配。",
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
    <div class="section-kicker">01 · 标记风险证据</div>
    <div class="evidence-grid" data-evidence></div>
    <div class="action-row"><button class="btn btn-primary" type="button" data-evidence-submit data-testid="investigation-submit">提交调查</button></div>
    <div class="task-feedback" data-evidence-feedback role="status"></div>
    <div class="remediation-section ${phase1Done ? '' : 'is-locked'}" data-remediation-section>
      <div class="section-kicker">02 · 应用防护措施</div>
      <fieldset class="remediation-list"><legend>选择具体控制措施</legend>${data.remediation.map((r) => `<label class="option-row"><input type="checkbox" data-remediation="${escapeHtml(r.id)}" data-testid="remediation-${escapeHtml(r.id)}" ${selectedRemediations.has(r.id) ? 'checked' : ''} ${phase1Done ? '' : 'disabled'}><span>${escapeHtml(r.text)}</span></label>`).join('')}</fieldset>
      <div class="action-row"><button class="btn btn-primary" type="button" data-remediation-submit data-testid="remediation-submit" ${phase1Done ? '' : 'disabled'}>应用防护措施并重新测试</button></div>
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
      <span class="flag-label">${flagged.has(item.id) ? '⚑ 已标记' : '标记为风险'}</span>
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
      return `<div class="audit-line ${correct ? 'ok' : 'bad'}">${resultBadge(correct, '已分类', '需复核')}<span><strong>${escapeHtml(e.label)}</strong>: ${escapeHtml(e.why)}</span></div>`;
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
      return `<div class="audit-line ${ok ? 'ok' : 'bad'}">${resultBadge(ok, '防护到位', '请复核')}<span>${escapeHtml(r.text)} — ${escapeHtml(r.explanation)}</span></div>`;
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
