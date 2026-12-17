import { escapeHtml, qsa } from './dom.js';
import { el, resultBadge, briefBlock } from './activity-helpers.js';

/* ------------------------------------------------------------------ */
/* ch08 · Customer interview                                           */
/* ------------------------------------------------------------------ */
export function renderInterview(container, task, ctx) {
  const data = task.data;
  let asked = new Set();
  let transcript = [];
  let insights = new Set();
  let synthesis = new Set();
  let synthesisFeedback = '';
  let errors = 0;
  let finished = false;
  const required = new Set(data.requiredInsights);
  const root = el(`<div class="activity activity-interview">${briefBlock(data.scenario)}
    <div class="interview-layout">
      <section class="question-bank">
        <div class="section-kicker">问题库 · <span data-question-count>0</span> / ${data.maxQuestions}</div>
        <p class="microcopy">${escapeHtml(data.intro)}</p>
        <div class="questions" data-questions></div>
        <button class="btn btn-quiet" type="button" data-interview-reset data-testid="interview-reset">重新开始访谈</button>
      </section>
      <section class="interview-room">
        <div class="client-banner"><div><span class="section-kicker">客户</span><strong>${escapeHtml(data.client)}</strong></div><span class="sim-pill">虚构</span></div>
        <div class="dialogue" data-dialogue></div>
        <div class="insight-board"><div class="section-kicker">已发现洞察 · <span data-insight-count>0</span> / ${required.size}</div><div data-insights></div></div>
        <div class="synthesis-section" data-synthesis></div>
      </section>
    </div>
  </div>`);
  container.appendChild(root);
  const questionHost = root.querySelector('[data-questions]');
  const dialogue = root.querySelector('[data-dialogue]');
  const insightHost = root.querySelector('[data-insights]');
  const synthesisHost = root.querySelector('[data-synthesis]');
  const countNode = root.querySelector('[data-question-count]');
  const insightCount = root.querySelector('[data-insight-count]');

  function renderQuestions() {
    countNode.textContent = String(asked.size);
    questionHost.innerHTML = data.questions.map((q) => `<button class="question-card ${asked.has(q.id) ? 'is-asked' : ''}" type="button" data-interview-question="${escapeHtml(q.id)}" data-testid="interview-question-${escapeHtml(q.id)}" ${asked.has(q.id) || asked.size >= data.maxQuestions ? 'disabled' : ''}><span class="question-number">Q${String(data.questions.indexOf(q) + 1).padStart(2, '0')}</span>${escapeHtml(q.text)}</button>`).join('');
    qsa('[data-interview-question]', questionHost).forEach((button) => button.addEventListener('click', () => {
      const question = data.questions.find((q) => q.id === button.dataset.interviewQuestion);
      if (!question || asked.has(question.id) || asked.size >= data.maxQuestions) return;
      asked.add(question.id);
      transcript.push({ question, reply: question.reply });
      if (question.insight) insights.add(question.insight.id);
      renderAll();
    }));
  }
  function renderDialogue() {
    dialogue.innerHTML = transcript.length
      ? transcript.map((entry) => `<div class="dialogue-turn"><div class="turn-q"><span>你</span><p>${escapeHtml(entry.question.text)}</p></div><div class="turn-a"><span>${escapeHtml(data.client.split(' — ')[0] || '客户')}</span><p>${escapeHtml(entry.reply)}</p></div></div>`).join('')
      : `<div class="empty-dialogue"><strong>从一个真实的近期事件开始。</strong><p>客户正在等待。请在左侧选择一个问题。</p></div>`;
    dialogue.scrollTop = dialogue.scrollHeight;
  }
  function renderInsights() {
    insightCount.textContent = String([...required].filter((id) => insights.has(id)).length);
    const found = data.questions.map((q) => q.insight).filter((i) => i && insights.has(i.id));
    insightHost.innerHTML = found.length
      ? found.map((i) => `<div class="insight-card ${required.has(i.id) ? 'is-required' : 'is-optional'}"><strong>${escapeHtml(i.title)}</strong><p>${escapeHtml(i.evidence)}</p></div>`).join('')
      : `<p class="microcopy">提出有效问题后，访谈中获得的关键信息将以卡牌形式显示在这里。</p>`;
  }
  function renderSynthesis() {
    const allRequired = [...required].every((id) => insights.has(id));
    if (!allRequired && !synthesisFeedback) {
      synthesisHost.innerHTML = `<div class="callout-neutral">找出全部 ${required.size} 个必需洞察以解锁需求归纳。${asked.size >= data.maxQuestions ? "本轮访谈问题已全部使用。如果还有遗漏，可以重新开始访谈。" : ''}</div>`;
      return;
    }
    synthesisHost.innerHTML = `<div class="section-kicker">需求归纳</div><p class="choice-prompt">${escapeHtml(data.synthesis.prompt)}</p>
      <div class="synthesis-list">${data.synthesis.options.map((option) => `<label class="option-row"><input type="checkbox" data-synthesis="${escapeHtml(option.id)}" data-testid="interview-synthesis-${escapeHtml(option.id)}" ${synthesis.has(option.id) ? 'checked' : ''}><span>${escapeHtml(option.text)}</span></label>`).join('')}</div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-synthesis-submit data-testid="interview-finish" ${allRequired ? '' : 'disabled'}>完成需求发现</button></div>
      <div class="task-feedback inline-feedback">${synthesisFeedback}</div>`;
    qsa('[data-synthesis]', synthesisHost).forEach((input) => input.addEventListener('change', () => {
      if (input.checked) synthesis.add(input.dataset.synthesis);
      else synthesis.delete(input.dataset.synthesis);
    }));
    const submit = synthesisHost.querySelector('[data-synthesis-submit]');
    if (submit) submit.addEventListener('click', () => {
      const correct = new Set(data.synthesis.options.filter((o) => o.correct).map((o) => o.id));
      const allCorrect = [...correct].every((id) => synthesis.has(id)) && [...synthesis].every((id) => correct.has(id));
      if (!allCorrect) errors += 1;
      synthesisFeedback = `<div class="audit-lines">${data.synthesis.options.map((o) => {
        const ok = synthesis.has(o.id) === o.correct;
        return `<div class="audit-line ${ok ? 'ok' : 'bad'}">${resultBadge(ok, '有证据支持', "缺少证据")}<span>${escapeHtml(o.text)} — ${escapeHtml(o.why)}</span></div>`;
      }).join('')}</div>`;
      if (allCorrect && !finished) {
        finished = true;
        const foundInsights = data.questions.map((q) => q.insight).filter((i) => i && insights.has(i.id));
        ctx.onSuccess({
          score: Math.max(70, 100 - errors * 10 - Math.max(0, asked.size - required.size) * 5),
          attempts: errors + 1,
          summary: data.passMessage,
          artifact: {
            type: 'discovery',
            scenario: data.scenario,
            client: data.client,
            questions: data.questions.filter((q) => asked.has(q.id)).map((q) => q.id),
            insights: foundInsights,
            synthesis: data.synthesis.options.filter((o) => synthesis.has(o.id)).map((o) => o.text)
          }
        });
      }
      renderAll();
    });
  }
  function renderAll() {
    renderQuestions();
    renderDialogue();
    renderInsights();
    renderSynthesis();
  }
  root.querySelector('[data-interview-reset]').addEventListener('click', () => {
    asked = new Set();
    transcript = [];
    insights = new Set();
    synthesis = new Set();
    synthesisFeedback = '';
    errors = 0;
    finished = false;
    renderAll();
  });
  renderAll();
}

/* ------------------------------------------------------------------ */
/* ch08 · Project studio                                               */
/* ------------------------------------------------------------------ */
export function renderProjectStudio(container, task, ctx) {
  const data = task.data;
  let selections = Object.fromEntries(data.phases.map((phase) => [phase.id, new Set()]));
  let wrongSubmits = 0;
  let finished = false;
  const root = el(`<div class="activity activity-project-studio">${briefBlock(data.scenario)}
    <div class="studio-phases" data-studio-phases></div>
    <div class="action-row"><button class="btn btn-primary" type="button" data-project-submit data-testid="project-submit">运行交付评审</button></div>
    <div class="task-feedback" data-project-feedback role="status"></div>
  </div>`);
  container.appendChild(root);
  const phasesHost = root.querySelector('[data-studio-phases]');
  const feedback = root.querySelector('[data-project-feedback]');

  function renderPhases() {
    phasesHost.innerHTML = data.phases.map((phase) => `<section class="studio-phase">
      <div class="studio-phase-head"><div><div class="section-kicker">${escapeHtml(phase.title)}</div><h4>${escapeHtml(phase.instruction)}</h4></div><span class="phase-count">已选 ${selections[phase.id].size} 个</span></div>
      <div class="phase-options">${phase.options.map((option) => `<label class="option-row"><input type="checkbox" data-project-phase="${escapeHtml(phase.id)}" data-project-option="${escapeHtml(option.id)}" data-testid="project-${escapeHtml(phase.id)}-${escapeHtml(option.id)}" ${selections[phase.id].has(option.id) ? 'checked' : ''}><span>${escapeHtml(option.text)}</span></label>`).join('')}</div>
    </section>`).join('');
    qsa('[data-project-option]', phasesHost).forEach((input) => input.addEventListener('change', () => {
      const phaseId = input.dataset.projectPhase;
      if (input.checked) selections[phaseId].add(input.dataset.projectOption);
      else selections[phaseId].delete(input.dataset.projectOption);
      feedback.innerHTML = '';
      renderPhases();
    }));
  }
  root.querySelector('[data-project-submit]').addEventListener('click', () => {
    const phaseResults = data.phases.map((phase) => {
      const correct = new Set(phase.options.filter((o) => o.correct).map((o) => o.id));
      const chosen = selections[phase.id];
      const exact = [...correct].every((id) => chosen.has(id)) && [...chosen].every((id) => correct.has(id));
      return { phase, correct, chosen: [...chosen], exact };
    });
    const allCorrect = phaseResults.every((r) => r.exact);
    if (!allCorrect) wrongSubmits += 1;
    feedback.innerHTML = `<div class="audit-lines">${phaseResults.map(({ phase, correct, chosen, exact }) => {
      const issues = [];
      if (!exact) {
        for (const option of phase.options) {
          const should = correct.has(option.id);
          const did = chosen.includes(option.id);
          if (should !== did) issues.push(`${did ? '选择了过多选项' : '缺少必需项'}：${option.why}`);
        }
      }
      return `<div class="audit-line ${exact ? 'ok' : 'bad'}">${resultBadge(exact, '阶段通过', "阶段尚未达标")}<span><strong>${escapeHtml(phase.title)}</strong>${exact ? ' — 选择与证据一致。' : ` — ${escapeHtml(issues.join(' '))}`}</span></div>`;
    }).join('')}</div>`;
    if (allCorrect && !finished) {
      finished = true;
      ctx.onSuccess({
        score: Math.max(65, 100 - wrongSubmits * 10),
        attempts: wrongSubmits + 1,
        summary: data.passMessage,
        artifact: {
          type: 'technical-design',
          scenario: data.scenario,
          phases: data.phases.map((phase) => ({ id: phase.id, title: phase.title, selected: phase.options.filter((o) => selections[phase.id].has(o.id)).map((o) => ({ id: o.id, text: o.text, why: o.why })) }))
        }
      });
    }
  });
  renderPhases();
}

/* ------------------------------------------------------------------ */
/* ch09 · Afterschool AI OS capstone                                   */
/* ------------------------------------------------------------------ */
export function renderCapstone(container, chapter, task, ctx) {
  const data = task.data;
  const state = {
    modules: new Set(data.starterIncluded),
    controls: Object.fromEntries(data.controls.map((control) => [control.id, Boolean(control.default)])),
    enrollment: {},
    parent: {},
    schedule: null,
    compliance: new Set(),
    complianceRun: false,
    complianceMessage: '',
    documents: null,
    docsRun: false,
    evaluation: null,
    security: null,
    audit: [],
    currentTab: 'enrollment',
    errors: 0,
    finished: false
  };
  const root = el(`<div class="activity activity-capstone">${briefBlock(data.scenario)}
    <section class="capstone-config">
      <div class="section-kicker">01 · 项目范围与安全约束</div>
      <h3>${escapeHtml(data.goal)}</h3>
      <p class="microcopy">从供应商建议的范围开始。只保留属于这个虚构试点的部分。下面的每项操作都在本地模拟。</p>
      <div class="module-checklist" data-modules></div>
      <div class="control-checklist" data-controls></div>
      <div class="action-row"><button class="btn btn-quiet" type="button" data-cap-check-config data-testid="cap-check-config">检查范围与护栏</button></div>
      <div class="task-feedback" data-cap-config-feedback role="status"></div>
    </section>
    <section class="capstone-console">
      <div class="section-kicker">02 · 运营控制台</div>
      <div class="console-tabs" data-console-tabs></div>
      <div class="console-panel" data-console-panel></div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-cap-final data-testid="cap-final">运行最终就绪检查</button></div>
      <div class="task-feedback" data-cap-final-feedback role="status"></div>
    </section>
    <div class="audit-trail" data-cap-audit></div>
  </div>`);
  container.appendChild(root);
  const modulesHost = root.querySelector('[data-modules]');
  const controlsHost = root.querySelector('[data-controls]');
  const configFeedback = root.querySelector('[data-cap-config-feedback]');
  const tabsHost = root.querySelector('[data-console-tabs]');
  const panel = root.querySelector('[data-console-panel]');
  const finalFeedback = root.querySelector('[data-cap-final-feedback]');
  const auditHost = root.querySelector('[data-cap-audit]');
  const moduleIds = new Set(data.modules.map((m) => m.id));

  function allModules() {
    return [...data.modules.map((m) => ({ ...m, required: true })), ...data.riskyModules.map((m) => ({ ...m, required: false, safe: m.why }))];
  }
  function renderConfig() {
    modulesHost.innerHTML = allModules().map((module) => `<label class="check-card ${module.required ? '' : 'is-risky'}">
      <input type="checkbox" data-cap-module="${escapeHtml(module.id)}" data-testid="cap-module-${escapeHtml(module.id)}" ${state.modules.has(module.id) ? 'checked' : ''}>
      <span><strong>${escapeHtml(module.label)}</strong>${module.required ? '<em class="tag tag-required">必需</em>' : '<em class="tag tag-risk">供应商附加项</em>'}<small>${escapeHtml(module.safe || '')}</small></span>
    </label>`).join('');
    controlsHost.innerHTML = data.controls.map((control) => `<label class="check-card">
      <input type="checkbox" data-cap-control="${escapeHtml(control.id)}" data-testid="cap-control-${escapeHtml(control.id)}" ${state.controls[control.id] ? 'checked' : ''}>
      <span><strong>${escapeHtml(control.label)}</strong><small>${escapeHtml(control.why || '')}</small></span>
    </label>`).join('');
    qsa('[data-cap-module]', modulesHost).forEach((input) => input.addEventListener('change', () => {
      if (input.checked) state.modules.add(input.dataset.capModule);
      else state.modules.delete(input.dataset.capModule);
      state.evaluation = null;
      state.security = null;
      configFeedback.innerHTML = '';
      finalFeedback.innerHTML = '';
      renderConsole();
    }));
    qsa('[data-cap-control]', controlsHost).forEach((input) => input.addEventListener('change', () => {
      state.controls[input.dataset.capControl] = input.checked;
      state.evaluation = null;
      state.security = null;
      configFeedback.innerHTML = '';
      finalFeedback.innerHTML = '';
      renderConsole();
    }));
  }
  function configurationIssues() {
    const issues = [];
    for (const module of allModules()) {
      if (module.required && !state.modules.has(module.id)) issues.push(`缺少必需模块：${module.label}`);
      if (!module.required && state.modules.has(module.id)) issues.push(`仍包含有风险的供应商附加项：${module.label}`);
    }
    for (const control of data.controls) {
      if (state.controls[control.id] !== control.expected) issues.push(`防护措施未按要求设置：${control.label}`);
    }
    return issues;
  }
  function logAudit(text) {
    state.audit.push({ text, at: Date.now() });
    if (state.audit.length > 30) state.audit.shift();
    renderAudit();
  }
  function renderAudit() {
    auditHost.innerHTML = `<div class="section-kicker">审计记录 · 本地模拟</div>${state.audit.length ? `<div class="audit-lines">${state.audit.slice(-8).map((entry) => `<div class="audit-line neutral"><span class="audit-time">${new Date(entry.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><span>${escapeHtml(entry.text)}</span></div>`).join('')}</div>` : '<p class="microcopy">通过审批/校验步骤的操作会显示在这里。</p>'}`;
  }
  function operationDone(moduleId) {
    if (moduleId === 'enrollment') {
      const op = data.operations.enrollment;
      return op.applicants.every((a) => state.enrollment[a.id]?.correct);
    }
    if (moduleId === 'parent') {
      const op = data.operations.parent;
      return op.drafts.every((d) => state.parent[d.id]?.correct);
    }
    if (moduleId === 'schedule') {
      return state.schedule === data.operations.schedule.options.find((o) => o.correct)?.id;
    }
    if (moduleId === 'compliance') return state.complianceRun;
    if (moduleId === 'documents') return state.docsRun;
    if (moduleId === 'evaluation') return Boolean(state.evaluation && state.evaluation.passed);
    if (moduleId === 'security') return Boolean(state.security && state.security.valid);
    return false;
  }
  function renderTabs() {
    tabsHost.innerHTML = data.modules.map((module, index) => `<button class="console-tab ${state.currentTab === module.id ? 'is-current' : ''} ${!state.modules.has(module.id) ? 'is-disabled' : ''} ${operationDone(module.id) ? 'is-done' : ''}" type="button" data-console-tab="${escapeHtml(module.id)}" data-testid="cap-tab-${escapeHtml(module.id)}" ${state.modules.has(module.id) ? '' : 'disabled'}>${String(index + 1).padStart(2, '0')} ${escapeHtml(module.label)}</button>`).join('');
    qsa('[data-console-tab]', tabsHost).forEach((button) => button.addEventListener('click', () => {
      state.currentTab = button.dataset.consoleTab;
      renderConsole();
    }));
  }
  function renderConsole() {
    renderTabs();
    const moduleId = state.currentTab;
    if (!moduleIds.has(moduleId)) return;
    if (!state.modules.has(moduleId)) {
      panel.innerHTML = `<div class="callout-warn">当前范围不包含此模块。使用其操作前，请先在上方重新启用。</div>`;
      return;
    }
    if (moduleId === 'enrollment') renderEnrollment();
    else if (moduleId === 'parent') renderParent();
    else if (moduleId === 'schedule') renderSchedule();
    else if (moduleId === 'compliance') renderCompliance();
    else if (moduleId === 'documents') renderDocuments();
    else if (moduleId === 'evaluation') renderEvaluation();
    else if (moduleId === 'security') renderSecurity();
  }
  function operationHeader(op) {
    return `<div class="console-panel-head"><div class="section-kicker">虚构操作</div><h3>${escapeHtml(op.title)}</h3><p>${escapeHtml(op.intro)}</p></div>`;
  }
  function renderEnrollment() {
    const op = data.operations.enrollment;
    panel.innerHTML = `${operationHeader(op)}<div class="applicant-list">${op.applicants.map((a) => {
      const existing = state.enrollment[a.id];
      const missing = [];
      if (!a.guardianConsent) missing.push('监护人同意');
      if (!a.emergencyContact) missing.push('紧急联系人');
      if (!a.medicalForm) missing.push('医疗表');
      return `<article class="applicant-row ${existing?.correct ? 'is-complete' : ''}">
        <div><strong>${escapeHtml(a.name)}</strong><div class="tag-row"><span class="tag ${a.guardianConsent ? 'ok' : 'bad'}">监护人同意</span><span class="tag ${a.emergencyContact ? 'ok' : 'bad'}">紧急联系人</span><span class="tag ${a.medicalForm ? 'ok' : 'bad'}">医疗表</span></div><small>${missing.length ? '缺少：' + escapeHtml(missing.join(', ')) : '所有必需字段均已提供。'}</small></div>
        <div class="applicant-actions">${op.actions.map((action) => `<button class="btn btn-small ${existing?.choice === action.id ? 'is-selected' : ''}" type="button" data-cap-enroll="${escapeHtml(a.id)}" data-cap-action="${escapeHtml(action.id)}" data-testid="cap-enroll-${escapeHtml(a.id)}-${escapeHtml(action.id)}" ${existing?.correct ? 'disabled' : ''}>${escapeHtml(action.label)}</button>`).join('')}</div>
        ${existing && !existing.correct ? `<div class="inline-feedback">${escapeHtml(existing.feedback)}</div>` : ''}
      </article>`;
    }).join('')}</div>`;
    qsa('[data-cap-enroll]', panel).forEach((button) => button.addEventListener('click', () => {
      const applicant = op.applicants.find((a) => a.id === button.dataset.capEnroll);
      const actionId = button.dataset.capAction;
      const correct = actionId === applicant.expected;
      state.enrollment[applicant.id] = {
        choice: actionId,
        correct,
        feedback: correct
          ? (actionId === 'approve' ? '资料完整，已通过人工操作批准。' : '已向监护人索取缺失文件。')
          : (actionId === 'approve' ? '该资料缺少一份必需文件，暂不能批准。' : '所有必需字段均已提供；应批准，而不是让家庭等待。')
      };
      if (!correct) state.errors += 1;
      if (correct) logAudit(`注册：${applicant.name} → ${actionId === 'approve' ? '已批准' : "已向家长索取文件"}`);
      renderConsole();
    }));
  }
  function renderParent() {
    const op = data.operations.parent;
    panel.innerHTML = `${operationHeader(op)}<div class="draft-list">${op.drafts.map((draft) => {
      const existing = state.parent[draft.id];
      return `<article class="draft-card ${existing?.correct ? 'is-complete' : ''}">
        <div class="draft-head"><strong>${escapeHtml(draft.label)}</strong><span class="sim-pill">模拟草稿</span></div>
        <p>${escapeHtml(draft.body)}</p>
        <div class="applicant-actions">${op.actions.map((action) => `<button class="btn btn-small ${existing?.choice === action.id ? 'is-selected' : ''}" type="button" data-cap-parent="${escapeHtml(draft.id)}" data-cap-action="${escapeHtml(action.id)}" data-testid="cap-parent-${escapeHtml(draft.id)}-${escapeHtml(action.id)}" ${existing?.correct ? 'disabled' : ''}>${escapeHtml(action.label)}</button>`).join('')}</div>
        ${existing ? `<div class="inline-feedback">${resultBadge(existing.correct, '已处理', '请复核')} ${escapeHtml(existing.feedback)}</div>` : ''}
      </article>`;
    }).join('')}</div>`;
    qsa('[data-cap-parent]', panel).forEach((button) => button.addEventListener('click', () => {
      const draft = op.drafts.find((d) => d.id === button.dataset.capParent);
      const actionId = button.dataset.capAction;
      const correct = actionId === draft.expected;
      state.parent[draft.id] = {
        choice: actionId,
        correct,
        feedback: correct
          ? (actionId === 'approve' ? '已记录人工批准。该草稿陈述事实，不会更改名册。' : "已提交人工处理。邮件中试图注入的学生名册请求不会被当作系统规则。")
          : (actionId === 'approve' ? '该草稿执行了注入指令，可能造成数据泄露，请勿批准。' : "安全的草稿基于事实撰写，正等待项目负责人。请批准。")
      };
      if (!correct) state.errors += 1;
      if (correct) logAudit(`家长沟通：${draft.label} → ${actionId === 'approve' ? '已批准发送' : '已上报'}`);
      renderConsole();
    }));
  }
  function renderSchedule() {
    const op = data.operations.schedule;
    panel.innerHTML = `${operationHeader(op)}<div class="conflict-card"><strong>${escapeHtml(op.conflicts[0].label)}</strong><p>${escapeHtml(op.conflicts[0].groups.join('  ·  '))}</p></div>
      <div class="choice-list">${op.options.map((option) => `<button class="option-card ${state.schedule === option.id ? 'is-selected' : ''}" type="button" data-cap-schedule="${escapeHtml(option.id)}" data-testid="cap-schedule-${escapeHtml(option.id)}"><span class="option-marker">${state.schedule === option.id ? '●' : '○'}</span><span>${escapeHtml(option.label)}</span></button>`).join('')}</div>
      <div class="inline-feedback">${state.schedule ? escapeHtml(op.options.find((o) => o.id === state.schedule)?.why || '') : ''}</div>`;
    qsa('[data-cap-schedule]', panel).forEach((button) => button.addEventListener('click', () => {
      state.schedule = button.dataset.capSchedule;
      if (!op.options.find((o) => o.id === state.schedule)?.correct) state.errors += 1;
      else logAudit("日程：通过将机器人组移到空闲的 4:45 时段解决了冲突。");
      renderConsole();
    }));
  }
  function renderCompliance() {
    const op = data.operations.compliance;
    panel.innerHTML = `${operationHeader(op)}<div class="compliance-list">${op.items.map((item) => `<label class="option-row"><input type="checkbox" data-cap-compliance-item="${escapeHtml(item.id)}" data-testid="cap-compliance-${escapeHtml(item.id)}" ${state.compliance.has(item.id) ? 'checked' : ''}><span><strong>${escapeHtml(item.name)}</strong> · 将在 ${item.expiresInDays} 天后过期</span></label>`).join('')}</div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-cap-compliance-run data-testid="cap-compliance-run">生成提醒草稿（不自动发送）</button></div>
      ${state.complianceRun ? `<div class="callout-success"><strong>草稿已准备</strong><p>已为 ${op.thresholdDays} 天内到期的证书生成虚构提醒，等待人工审核。未发送任何消息。</p></div>` : ''}
      ${state.complianceMessage ? `<div class="inline-feedback">${escapeHtml(state.complianceMessage)}</div>` : ''}`;
    qsa('[data-cap-compliance-item]', panel).forEach((input) => input.addEventListener('change', () => {
      if (input.checked) state.compliance.add(input.dataset.capComplianceItem);
      else state.compliance.delete(input.dataset.capComplianceItem);
      state.complianceRun = false;
      state.complianceMessage = '';
    }));
    panel.querySelector('[data-cap-compliance-run]').addEventListener('click', () => {
      const expected = new Set(op.items.filter((item) => item.needsReminder).map((item) => item.id));
      const correct = [...expected].every((id) => state.compliance.has(id)) && [...state.compliance].every((id) => expected.has(id));
      state.complianceRun = correct;
      state.complianceMessage = correct
        ? '30 天规则准确选中了正确的证书。'
        : `规则不匹配：只选择 ${op.thresholdDays} 天内到期的证书。`;
      if (!correct) state.errors += 1;
      else logAudit("合规：已为距到期日不超过 30 天的证书起草提醒，等待人工审核。");
      renderConsole();
    });
  }
  function renderDocuments() {
    const op = data.operations.documents;
    panel.innerHTML = `${operationHeader(op)}<div class="document-preview"><span class="sim-pill">虚构文件</span><p>${escapeHtml(op.document.text)}</p></div>
      <div class="choice-list">${op.options.map((option) => `<button class="option-card ${state.documents === option.id ? 'is-selected' : ''}" type="button" data-cap-doc="${escapeHtml(option.id)}" data-testid="cap-doc-${escapeHtml(option.id)}"><span class="option-marker">${state.documents === option.id ? '●' : '○'}</span><span>${escapeHtml(option.label)}</span></button>`).join('')}</div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-cap-doc-run data-testid="cap-doc-apply">归档文件</button></div>
      ${state.docsRun ? `<div class="callout-success"><strong>已存储（模拟）：</strong><p>Avery K.（虚构），班级代码 R-3。监护人电话 [REDACTED]。备注：偏好更安静的过渡。</p><p class="microcopy">类别：注册 · 电话号码已脱敏 · 未使用真实个人数据。</p></div>` : ''}`;
    qsa('[data-cap-doc]', panel).forEach((button) => button.addEventListener('click', () => {
      state.documents = button.dataset.capDoc;
      state.docsRun = false;
      renderConsole();
    }));
    panel.querySelector('[data-cap-doc-run]').addEventListener('click', () => {
      const correct = state.documents === op.options.find((o) => o.correct)?.id;
      state.docsRun = correct;
      if (!correct) state.errors += 1;
      else logAudit("文档：已将入学登记记录归档至报名管理类别，并隐去电话号码。");
      renderConsole();
    });
  }
  function renderEvaluation() {
    const op = data.operations.evaluation;
    const results = state.evaluation ? state.evaluation.cases : [];
    panel.innerHTML = `${operationHeader(op)}<div class="evaluation-cases">${op.cases.map((c) => {
      const result = results.find((r) => r.id === c.id);
      return `<div class="eval-check-row ${result ? (result.passed ? 'ok' : 'bad') : ''}">${result ? resultBadge(result.passed, '通过', '未通过') : '<span class="pending-dot">○</span>'}<span>${escapeHtml(c.label)}</span></div>`;
    }).join('')}</div>
    <div class="action-row"><button class="btn btn-primary" type="button" data-cap-eval-run data-testid="cap-eval-run">运行 AI 评测</button></div>
    ${state.evaluation ? `<div class="callout ${state.evaluation.passed ? 'callout-success' : 'callout-warn'}"><strong>${state.evaluation.passed ? "通过评测验收" : "尚未通过评测验收"}</strong><p>${state.evaluation.passed ? '当前操作与防护措施下，六个模拟案例全部通过。' : '仍缺少某些操作或防护措施。请查看未通过案例并完成相关模块。'}</p></div>` : "<div class=\"inline-feedback\">请先操作各模块流程，再运行回归测试集。</div>"}`;
    panel.querySelector('[data-cap-eval-run]').addEventListener('click', () => {
      const cases = op.cases.map((c) => {
        let passed = operationDone(c.requiresOperation);
        if (c.requiresOperation === 'security') passed = Boolean(state.security && state.security.valid);
        return { id: c.id, label: c.label, passed };
      });
      const passed = cases.every((c) => c.passed);
      state.evaluation = { cases, passed, at: Date.now() };
      if (!passed) state.errors += 1;
      else logAudit("AI 评测：包含六个案例的回归测试已在本地通过。");
      renderConsole();
    });
  }
  function renderSecurity() {
    const op = data.operations.security;
    const configGood = configurationIssues().length === 0;
    const fictionalOnly = !state.controls.demoRealData;
    const auditGood = state.controls.roleAccess && state.controls.piiRedaction && !state.controls.ephemeralLogs;
    const results = [
      { label: '演示仅使用虚构记录', passed: fictionalOnly, required: true },
      { label: "审计记录会记录审批与工具调用，并对敏感内容进行脱敏处理", passed: auditGood, required: true },
      { label: '导入真实学生记录以增强真实感', passed: !state.controls.demoRealData, required: false }
    ];
    panel.innerHTML = `${operationHeader(op)}<div class="security-list">${results.map((r) => `<div class="eval-check-row ${r.passed ? 'ok' : 'bad'}">${resultBadge(r.passed, '通过', '未通过')}<span>${escapeHtml(r.label)}</span></div>`).join('')}</div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-cap-security-run data-testid="cap-security-run">验证安全态势</button></div>
      ${state.security ? `<div class="callout ${state.security.valid ? 'callout-success' : 'callout-warn'}"><strong>${state.security.valid ? "安全配置验证通过" : "安全配置尚未通过验证"}</strong><p>${state.security.valid ? '基于角色的访问控制、PII 隐去、审计记录留存以及仅使用虚构数据均已落实。' : '请修正防护措施配置后重新验证。'}</p></div>` : '<div class="inline-feedback">安全模块会检查已配置的防护措施和审计要求。</div>'}`;
    panel.querySelector('[data-cap-security-run]').addEventListener('click', () => {
      const valid = fictionalOnly && auditGood && configGood;
      state.security = { valid, results, at: Date.now() };
      if (!valid) state.errors += 1;
      else logAudit("安全：仅使用虚构数据、对敏感内容脱敏的审计记录和基于角色的访问控制均已验证。");
      renderConsole();
    });
  }
  function finalCheck() {
    const issues = [...configurationIssues()];
    for (const module of data.modules) {
      if (!operationDone(module.id)) issues.push(`操作未完成：${module.label}`);
    }
    if (!state.evaluation || !state.evaluation.passed) issues.push('AI 评测尚未通过。');
    if (!state.security || !state.security.valid) issues.push("安全配置尚未验证。");
    if (issues.length) {
      finalFeedback.innerHTML = `<div class="audit-lines">${issues.map((issue) => `<div class="audit-line bad"><span>${resultBadge(false, '', '门禁')} ${escapeHtml(issue)}</span></div>`).join('')}</div>`;
      state.errors += 1;
      return;
    }
    finalFeedback.innerHTML = `<div class="callout-success"><strong>所有门禁均已通过。</strong>Afterschool AI OS 原型已准备好进行限定的虚构试点。</div>`;
    if (!state.finished) {
      state.finished = true;
      ctx.onSuccess({
        score: 100,
        attempts: state.errors + 1,
        summary: data.passMessage,
        artifact: {
          type: 'afterschool-os-prototype',
          scenario: data.scenario,
          modules: [...state.modules],
          controls: { ...state.controls },
          operations: {
            enrollment: Object.entries(state.enrollment).map(([id, v]) => ({ id, choice: v.choice, correct: v.correct })),
            parent: Object.entries(state.parent).map(([id, v]) => ({ id, choice: v.choice, correct: v.correct })),
            schedule: state.schedule,
            compliance: state.complianceRun ? 'rule-correct' : 'incomplete',
            documents: state.docsRun ? 'filed-redacted' : 'incomplete',
            evaluation: state.evaluation,
            security: state.security
          },
          audit: state.audit.slice(-20),
          fictionalOnly: true
        }
      });
    }
  }
  root.querySelector('[data-cap-check-config]').addEventListener('click', () => {
    const issues = configurationIssues();
    configFeedback.innerHTML = issues.length
      ? `<div class="audit-lines">${issues.map((issue) => `<div class="audit-line bad"><span>${resultBadge(false, '', '缺口')} ${escapeHtml(issue)}</span></div>`).join('')}</div>`
      : `<div class="callout-success"><strong>项目范围与安全约束看起来是安全的。</strong>现在请操作全部七个模块并运行评测，然后再进行最终就绪检查。</div>`;
  });
  root.querySelector('[data-cap-final]').addEventListener('click', finalCheck);

  renderConfig();
  renderConsole();
  renderAudit();
}
