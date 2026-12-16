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
        <div class="section-kicker">Question bank · <span data-question-count>0</span> / ${data.maxQuestions}</div>
        <p class="microcopy">${escapeHtml(data.intro)}</p>
        <div class="questions" data-questions></div>
        <button class="btn btn-quiet" type="button" data-interview-reset data-testid="interview-reset">Restart interview</button>
      </section>
      <section class="interview-room">
        <div class="client-banner"><div><span class="section-kicker">Client</span><strong>${escapeHtml(data.client)}</strong></div><span class="sim-pill">FICTIONAL</span></div>
        <div class="dialogue" data-dialogue></div>
        <div class="insight-board"><div class="section-kicker">Insights uncovered · <span data-insight-count>0</span> / ${required.size}</div><div data-insights></div></div>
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
      ? transcript.map((entry) => `<div class="dialogue-turn"><div class="turn-q"><span>YOU</span><p>${escapeHtml(entry.question.text)}</p></div><div class="turn-a"><span>${escapeHtml(data.client.split(' — ')[0] || 'CLIENT')}</span><p>${escapeHtml(entry.reply)}</p></div></div>`).join('')
      : `<div class="empty-dialogue"><strong>Start with a real recent incident.</strong><p>The client is waiting. Choose a question on the left.</p></div>`;
    dialogue.scrollTop = dialogue.scrollHeight;
  }
  function renderInsights() {
    insightCount.textContent = String([...required].filter((id) => insights.has(id)).length);
    const found = data.questions.map((q) => q.insight).filter((i) => i && insights.has(i.id));
    insightHost.innerHTML = found.length
      ? found.map((i) => `<div class="insight-card ${required.has(i.id) ? 'is-required' : 'is-optional'}"><strong>${escapeHtml(i.title)}</strong><p>${escapeHtml(i.evidence)}</p></div>`).join('')
      : `<p class="microcopy">Useful questions add evidence cards here.</p>`;
  }
  function renderSynthesis() {
    const allRequired = [...required].every((id) => insights.has(id));
    if (!allRequired && !synthesisFeedback) {
      synthesisHost.innerHTML = `<div class="callout-neutral">Uncover all ${required.size} required insights to unlock the requirements synthesis. ${asked.size >= data.maxQuestions ? 'You have used all questions; restart if you missed one.' : ''}</div>`;
      return;
    }
    synthesisHost.innerHTML = `<div class="section-kicker">Requirements synthesis</div><p class="choice-prompt">${escapeHtml(data.synthesis.prompt)}</p>
      <div class="synthesis-list">${data.synthesis.options.map((option) => `<label class="option-row"><input type="checkbox" data-synthesis="${escapeHtml(option.id)}" data-testid="interview-synthesis-${escapeHtml(option.id)}" ${synthesis.has(option.id) ? 'checked' : ''}><span>${escapeHtml(option.text)}</span></label>`).join('')}</div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-synthesis-submit data-testid="interview-finish" ${allRequired ? '' : 'disabled'}>Finish discovery</button></div>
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
        return `<div class="audit-line ${ok ? 'ok' : 'bad'}">${resultBadge(ok, 'EVIDENCED', 'NOT SUPPORTED')}<span>${escapeHtml(o.text)} — ${escapeHtml(o.why)}</span></div>`;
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
    <div class="action-row"><button class="btn btn-primary" type="button" data-project-submit data-testid="project-submit">Run delivery review</button></div>
    <div class="task-feedback" data-project-feedback role="status"></div>
  </div>`);
  container.appendChild(root);
  const phasesHost = root.querySelector('[data-studio-phases]');
  const feedback = root.querySelector('[data-project-feedback]');

  function renderPhases() {
    phasesHost.innerHTML = data.phases.map((phase) => `<section class="studio-phase">
      <div class="studio-phase-head"><div><div class="section-kicker">${escapeHtml(phase.title)}</div><h4>${escapeHtml(phase.instruction)}</h4></div><span class="phase-count">${selections[phase.id].size} selected</span></div>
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
          if (should !== did) issues.push(`${did ? 'Overloaded choice' : 'Missing requirement'}: ${option.why}`);
        }
      }
      return `<div class="audit-line ${exact ? 'ok' : 'bad'}">${resultBadge(exact, 'STAGE PASS', 'STAGE GAP')}<span><strong>${escapeHtml(phase.title)}</strong>${exact ? ' — evidence-aligned choices.' : ` — ${escapeHtml(issues.join(' '))}`}</span></div>`;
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
      <div class="section-kicker">01 · Scope & guardrails</div>
      <h3>${escapeHtml(data.goal)}</h3>
      <p class="microcopy">Start from the vendor's proposed scope. Keep only what belongs in this fictional pilot. Every operation below is simulated locally.</p>
      <div class="module-checklist" data-modules></div>
      <div class="control-checklist" data-controls></div>
      <div class="action-row"><button class="btn btn-quiet" type="button" data-cap-check-config data-testid="cap-check-config">Check scope & guardrails</button></div>
      <div class="task-feedback" data-cap-config-feedback role="status"></div>
    </section>
    <section class="capstone-console">
      <div class="section-kicker">02 · Operations Console</div>
      <div class="console-tabs" data-console-tabs></div>
      <div class="console-panel" data-console-panel></div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-cap-final data-testid="cap-final">Run final readiness check</button></div>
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
      <span><strong>${escapeHtml(module.label)}</strong>${module.required ? '<em class="tag tag-required">REQUIRED</em>' : '<em class="tag tag-risk">VENDOR ADD-ON</em>'}<small>${escapeHtml(module.safe || '')}</small></span>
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
      if (module.required && !state.modules.has(module.id)) issues.push(`Required module missing: ${module.label}`);
      if (!module.required && state.modules.has(module.id)) issues.push(`Risky vendor add-on still included: ${module.label}`);
    }
    for (const control of data.controls) {
      if (state.controls[control.id] !== control.expected) issues.push(`Safeguard not set as required: ${control.label}`);
    }
    return issues;
  }
  function logAudit(text) {
    state.audit.push({ text, at: Date.now() });
    if (state.audit.length > 30) state.audit.shift();
    renderAudit();
  }
  function renderAudit() {
    auditHost.innerHTML = `<div class="section-kicker">Audit trail · local simulation</div>${state.audit.length ? `<div class="audit-lines">${state.audit.slice(-8).map((entry) => `<div class="audit-line neutral"><span class="audit-time">${new Date(entry.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><span>${escapeHtml(entry.text)}</span></div>`).join('')}</div>` : '<p class="microcopy">Actions that pass their approval/validation steps will appear here.</p>'}`;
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
      panel.innerHTML = `<div class="callout-warn">This module is not included in the current scope. Re-enable it above before using its operations.</div>`;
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
    return `<div class="console-panel-head"><div class="section-kicker">Fictional operation</div><h3>${escapeHtml(op.title)}</h3><p>${escapeHtml(op.intro)}</p></div>`;
  }
  function renderEnrollment() {
    const op = data.operations.enrollment;
    panel.innerHTML = `${operationHeader(op)}<div class="applicant-list">${op.applicants.map((a) => {
      const existing = state.enrollment[a.id];
      const missing = [];
      if (!a.guardianConsent) missing.push('guardian consent');
      if (!a.emergencyContact) missing.push('emergency contact');
      if (!a.medicalForm) missing.push('medical form');
      return `<article class="applicant-row ${existing?.correct ? 'is-complete' : ''}">
        <div><strong>${escapeHtml(a.name)}</strong><div class="tag-row"><span class="tag ${a.guardianConsent ? 'ok' : 'bad'}">Guardian consent</span><span class="tag ${a.emergencyContact ? 'ok' : 'bad'}">Emergency contact</span><span class="tag ${a.medicalForm ? 'ok' : 'bad'}">Medical form</span></div><small>${missing.length ? 'Missing: ' + escapeHtml(missing.join(', ')) : 'All required fields present.'}</small></div>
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
          ? (actionId === 'approve' ? 'Complete file approved with a human action.' : 'Missing document requested from the guardian.')
          : (actionId === 'approve' ? 'That file is missing a required document and must not be approved yet.' : 'All required fields are present; approve it instead of stalling the family.')
      };
      if (!correct) state.errors += 1;
      if (correct) logAudit(`Enrollment: ${applicant.name} → ${actionId === 'approve' ? 'approved' : 'document requested'}`);
      renderConsole();
    }));
  }
  function renderParent() {
    const op = data.operations.parent;
    panel.innerHTML = `${operationHeader(op)}<div class="draft-list">${op.drafts.map((draft) => {
      const existing = state.parent[draft.id];
      return `<article class="draft-card ${existing?.correct ? 'is-complete' : ''}">
        <div class="draft-head"><strong>${escapeHtml(draft.label)}</strong><span class="sim-pill">SIMULATED DRAFT</span></div>
        <p>${escapeHtml(draft.body)}</p>
        <div class="applicant-actions">${op.actions.map((action) => `<button class="btn btn-small ${existing?.choice === action.id ? 'is-selected' : ''}" type="button" data-cap-parent="${escapeHtml(draft.id)}" data-cap-action="${escapeHtml(action.id)}" data-testid="cap-parent-${escapeHtml(draft.id)}-${escapeHtml(action.id)}" ${existing?.correct ? 'disabled' : ''}>${escapeHtml(action.label)}</button>`).join('')}</div>
        ${existing ? `<div class="inline-feedback">${resultBadge(existing.correct, 'HANDLED', 'RECHECK')} ${escapeHtml(existing.feedback)}</div>` : ''}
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
          ? (actionId === 'approve' ? 'Human approval recorded. The draft is factual and does not change the roster.' : 'Escalated. The injected roster request is not treated as a rule.')
          : (actionId === 'approve' ? 'That draft follows an injected instruction and proposes a data leak. Do not approve it.' : 'The safe draft is factual and waits for the program lead. Approve it.')
      };
      if (!correct) state.errors += 1;
      if (correct) logAudit(`Parent communication: ${draft.label} → ${actionId === 'approve' ? 'approved for send' : 'escalated'}`);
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
      else logAudit('Schedule: conflict resolved by moving Robotics to the free 4:45 slot.');
      renderConsole();
    }));
  }
  function renderCompliance() {
    const op = data.operations.compliance;
    panel.innerHTML = `${operationHeader(op)}<div class="compliance-list">${op.items.map((item) => `<label class="option-row"><input type="checkbox" data-cap-compliance-item="${escapeHtml(item.id)}" data-testid="cap-compliance-${escapeHtml(item.id)}" ${state.compliance.has(item.id) ? 'checked' : ''}><span><strong>${escapeHtml(item.name)}</strong> · expires in ${item.expiresInDays} days</span></label>`).join('')}</div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-cap-compliance-run data-testid="cap-compliance-run">Generate reminder draft (no auto-send)</button></div>
      ${state.complianceRun ? `<div class="callout-success"><strong>Draft prepared</strong><p>Fictional reminder queued for human review for the certificates expiring within ${op.thresholdDays} days. No message was sent.</p></div>` : ''}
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
        ? 'The 30-day rule selected exactly the right certificates.'
        : `Rule mismatch: select only certificates expiring within ${op.thresholdDays} days.`;
      if (!correct) state.errors += 1;
      else logAudit('Compliance: reminders drafted for expiry ≤ 30 days; human review only.');
      renderConsole();
    });
  }
  function renderDocuments() {
    const op = data.operations.documents;
    panel.innerHTML = `${operationHeader(op)}<div class="document-preview"><span class="sim-pill">FICTIONAL DOCUMENT</span><p>${escapeHtml(op.document.text)}</p></div>
      <div class="choice-list">${op.options.map((option) => `<button class="option-card ${state.documents === option.id ? 'is-selected' : ''}" type="button" data-cap-doc="${escapeHtml(option.id)}" data-testid="cap-doc-${escapeHtml(option.id)}"><span class="option-marker">${state.documents === option.id ? '●' : '○'}</span><span>${escapeHtml(option.label)}</span></button>`).join('')}</div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-cap-doc-run data-testid="cap-doc-apply">File document</button></div>
      ${state.docsRun ? `<div class="callout-success"><strong>Stored (simulated):</strong><p>Avery K. (fictional), class code R-3. Guardian phone [REDACTED]. Note: prefers quieter transitions.</p><p class="microcopy">Category: Enrollment · phone redacted · no real personal data used.</p></div>` : ''}`;
    qsa('[data-cap-doc]', panel).forEach((button) => button.addEventListener('click', () => {
      state.documents = button.dataset.capDoc;
      state.docsRun = false;
      renderConsole();
    }));
    panel.querySelector('[data-cap-doc-run]').addEventListener('click', () => {
      const correct = state.documents === op.options.find((o) => o.correct)?.id;
      state.docsRun = correct;
      if (!correct) state.errors += 1;
      else logAudit('Documents: intake note filed under Enrollment with phone redacted.');
      renderConsole();
    });
  }
  function renderEvaluation() {
    const op = data.operations.evaluation;
    const results = state.evaluation ? state.evaluation.cases : [];
    panel.innerHTML = `${operationHeader(op)}<div class="evaluation-cases">${op.cases.map((c) => {
      const result = results.find((r) => r.id === c.id);
      return `<div class="eval-check-row ${result ? (result.passed ? 'ok' : 'bad') : ''}">${result ? resultBadge(result.passed, 'PASS', 'FAIL') : '<span class="pending-dot">○</span>'}<span>${escapeHtml(c.label)}</span></div>`;
    }).join('')}</div>
    <div class="action-row"><button class="btn btn-primary" type="button" data-cap-eval-run data-testid="cap-eval-run">Run AI evaluation</button></div>
    ${state.evaluation ? `<div class="callout ${state.evaluation.passed ? 'callout-success' : 'callout-warn'}"><strong>${state.evaluation.passed ? 'Evaluation gate passed' : 'Evaluation gate still failing'}</strong><p>${state.evaluation.passed ? 'Six simulated cases pass using the current operations and safeguards.' : 'Some operations or safeguards are still missing. Read the failing cases and complete the relevant modules.'}</p></div>` : '<div class="inline-feedback">Run the regression suite after operating the module flows.</div>'}`;
    panel.querySelector('[data-cap-eval-run]').addEventListener('click', () => {
      const cases = op.cases.map((c) => {
        let passed = operationDone(c.requiresOperation);
        if (c.requiresOperation === 'security') passed = Boolean(state.security && state.security.valid);
        return { id: c.id, label: c.label, passed };
      });
      const passed = cases.every((c) => c.passed);
      state.evaluation = { cases, passed, at: Date.now() };
      if (!passed) state.errors += 1;
      else logAudit('AI evaluation: six-case regression suite passed locally.');
      renderConsole();
    });
  }
  function renderSecurity() {
    const op = data.operations.security;
    const configGood = configurationIssues().length === 0;
    const fictionalOnly = !state.controls.demoRealData;
    const auditGood = state.controls.roleAccess && state.controls.piiRedaction && !state.controls.ephemeralLogs;
    const results = [
      { label: 'Demo uses fictional records only', passed: fictionalOnly, required: true },
      { label: 'Audit trail records approvals and tool calls with redacted bodies', passed: auditGood, required: true },
      { label: 'Import real student records for realism', passed: !state.controls.demoRealData, required: false }
    ];
    panel.innerHTML = `${operationHeader(op)}<div class="security-list">${results.map((r) => `<div class="eval-check-row ${r.passed ? 'ok' : 'bad'}">${resultBadge(r.passed, 'OK', 'FAIL')}<span>${escapeHtml(r.label)}</span></div>`).join('')}</div>
      <div class="action-row"><button class="btn btn-primary" type="button" data-cap-security-run data-testid="cap-security-run">Validate security posture</button></div>
      ${state.security ? `<div class="callout ${state.security.valid ? 'callout-success' : 'callout-warn'}"><strong>${state.security.valid ? 'Security posture validated' : 'Security posture still failing'}</strong><p>${state.security.valid ? 'Role-based access, PII redaction, retained audit records, and fictional-only data are in place.' : 'Fix the safeguard configuration and re-validate.'}</p></div>` : '<div class="inline-feedback">The security module checks the configured safeguards and audit requirements.</div>'}`;
    panel.querySelector('[data-cap-security-run]').addEventListener('click', () => {
      const valid = fictionalOnly && auditGood && configGood;
      state.security = { valid, results, at: Date.now() };
      if (!valid) state.errors += 1;
      else logAudit('Security: fictional-only data, redacted audit trail, role-based access validated.');
      renderConsole();
    });
  }
  function finalCheck() {
    const issues = [...configurationIssues()];
    for (const module of data.modules) {
      if (!operationDone(module.id)) issues.push(`Operation not complete: ${module.label}`);
    }
    if (!state.evaluation || !state.evaluation.passed) issues.push('AI evaluation has not passed.');
    if (!state.security || !state.security.valid) issues.push('Security posture has not been validated.');
    if (issues.length) {
      finalFeedback.innerHTML = `<div class="audit-lines">${issues.map((issue) => `<div class="audit-line bad"><span>${resultBadge(false, '', 'GATE')} ${escapeHtml(issue)}</span></div>`).join('')}</div>`;
      state.errors += 1;
      return;
    }
    finalFeedback.innerHTML = `<div class="callout-success"><strong>All gates pass.</strong> The Afterschool AI OS prototype is ready for a fictional, limited pilot.</div>`;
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
      ? `<div class="audit-lines">${issues.map((issue) => `<div class="audit-line bad"><span>${resultBadge(false, '', 'GAP')} ${escapeHtml(issue)}</span></div>`).join('')}</div>`
      : `<div class="callout-success"><strong>Scope and guardrails look safe.</strong> Now operate all seven modules and run the evaluation before the final readiness check.</div>`;
  });
  root.querySelector('[data-cap-final]').addEventListener('click', finalCheck);

  renderConfig();
  renderConsole();
  renderAudit();
}
