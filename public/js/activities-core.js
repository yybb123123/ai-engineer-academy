import { escapeHtml, qsa } from './dom.js';
import { icon } from './art.js';
import { el, resultBadge, briefBlock, toastInline } from './activity-helpers.js';

/* ------------------------------------------------------------------ */
/* ch00 · Request composer                                             */
/* ------------------------------------------------------------------ */
export function renderRequestComposer(container, task, ctx) {
  const data = task.data;
  const form = el(`<div class="activity activity-request-composer">${briefBlock(data.scenario)}
    <div class="guided-steps" data-request-steps></div>
    <div class="task-feedback" data-request-feedback role="status"></div>
  </div>`);
  container.appendChild(form);
  const stepsHost = form.querySelector('[data-request-steps]');
  const feedback = form.querySelector('[data-request-feedback]');
  let index = 0;
  let selected = null;
  let checked = false;
  let wrongAttempts = 0;
  let chosen = [];
  let finished = false;

  function render() {
    if (finished) return;
    const step = data.steps[index];
    const last = index === data.steps.length - 1;
    stepsHost.innerHTML = `
      <div class="inline-progress"><span class="step-count">STEP ${index + 1} / ${data.steps.length}</span><div class="step-pips">${data.steps.map((s, i) => `<span class="${i < index ? 'done' : i === index ? 'current' : ''}"></span>`).join('')}</div></div>
      <h3 class="step-title">${escapeHtml(step.label)}</h3>
      <p class="choice-prompt">${escapeHtml(step.question)}</p>
      <div class="choice-list">${step.options.map((option) => `<button class="option-card ${selected === option.id ? 'is-selected' : ''} ${checked && option.correct ? 'is-correct' : ''}" type="button" data-request-option="${escapeHtml(option.id)}" data-testid="request-option-${escapeHtml(option.id)}" ${checked ? 'disabled' : ''}><span class="option-marker">${selected === option.id ? '●' : '○'}</span><span>${escapeHtml(option.text)}</span></button>`).join('')}</div>
      <div class="action-row">
        <button class="btn btn-primary" type="button" data-request-check data-testid="request-check" ${!selected || checked ? 'disabled' : ''}>Check answer</button>
        ${checked ? `<button class="btn btn-primary" type="button" data-request-next data-testid="request-next">${last ? 'Run simulated request' : 'Next step'}</button>` : ''}
        <button class="btn btn-quiet" type="button" data-request-reset data-testid="request-reset">Reset task</button>
      </div>
      <div class="task-feedback inline-feedback" data-step-feedback></div>`;
    qsa('[data-request-option]', stepsHost).forEach((button) => {
      button.addEventListener('click', () => {
        if (checked) return;
        selected = button.dataset.requestOption;
        render();
      });
    });
    stepsHost.querySelector('[data-request-check]').addEventListener('click', () => {
      const option = step.options.find((o) => o.id === selected);
      if (!option) return;
      checked = true;
      if (!option.correct) wrongAttempts += 1;
      render();
      stepsHost.querySelector('[data-step-feedback]').innerHTML = `${resultBadge(option.correct, 'CORRECT', 'NOT QUITE')}<p>${escapeHtml(option.feedback)}</p>`;
    });
    const nextButton = stepsHost.querySelector('[data-request-next]');
    if (nextButton) nextButton.addEventListener('click', () => {
      const option = step.options.find((o) => o.id === selected);
      chosen[index] = option;
      if (last) {
        finished = true;
        renderRequestSummary();
      } else {
        index += 1;
        selected = null;
        checked = false;
        render();
      }
    });
    stepsHost.querySelector('[data-request-reset]').addEventListener('click', reset);
  }

  function renderRequestSummary() {
    const system = chosen[0]?.text || '';
    const user = chosen[1]?.text || '';
    const key = chosen[2]?.text || '';
    const score = Math.max(60, 100 - wrongAttempts * 15);
    const attempts = wrongAttempts + 1;
    stepsHost.innerHTML = `<div class="completion-check">
      <div class="section-kicker">Request assembled</div>
      <h3>Lumen Robotics Club request is ready</h3>
      <div class="request-preview">
        <div><span>System Prompt</span><code>${escapeHtml(system)}</code></div>
        <div><span>User Message</span><code>${escapeHtml(user)}</code></div>
        <div><span>Key location</span><code>${escapeHtml(key)}</code></div>
      </div>
      <div class="sim-note"><strong>SIMULATED RESPONSE</strong> · local script output, no API call.</div>
      <p class="sim-output">${escapeHtml(data.runOutput)}</p>
      <div class="action-row"><button class="btn btn-quiet" type="button" data-request-reset data-testid="request-reset">Try again</button></div>
    </div>`;
    stepsHost.querySelector('[data-request-reset]').addEventListener('click', reset);
    feedback.innerHTML = `${resultBadge(true, 'STAGE COMPLETE')}<p>${escapeHtml(task.objective)}</p>`;
    ctx.onSuccess({
      score,
      attempts,
      summary: 'Assembled a clean request: clear system prompt, task-focused user message, and server-side key.',
      artifact: {
        type: 'prompt-spec',
        scenario: data.scenario,
        systemPrompt: system,
        userMessage: user,
        keyLocation: key,
        output: data.runOutput
      }
    });
  }

  function reset() {
    index = 0;
    selected = null;
    checked = false;
    wrongAttempts = 0;
    chosen = [];
    finished = false;
    feedback.innerHTML = '';
    render();
  }
  render();
}

/* ------------------------------------------------------------------ */
/* ch00 · Code puzzle                                                  */
/* ------------------------------------------------------------------ */
export function renderCodePuzzle(container, task, ctx) {
  const data = task.data;
  let order = data.blocks.map((block) => block.id).reverse();
  let fixSelections = {};
  let wrongSubmits = 0;
  let finished = false;
  const root = el(`<div class="activity activity-code-puzzle">${briefBlock(data.scenario)}
    <div class="section-kicker">Repair bench · pseudo-code, not executed</div>
    <div class="code-puzzle" data-code-list></div>
    ${data.fixes.map((fix) => `<fieldset class="fix-fieldset"><legend>${escapeHtml(fix.label)}</legend>${fix.options.map((option) => `<label class="option-row"><input type="radio" name="${escapeHtml(fix.id)}" value="${escapeHtml(option.id)}" data-fix="${escapeHtml(fix.id)}" data-testid="puzzle-fix-${escapeHtml(fix.id)}-${escapeHtml(option.id)}"><span>${escapeHtml(option.text)}</span></label>`).join('')}</fieldset>`).join('')}
    <div class="action-row"><button class="btn btn-primary" type="button" data-puzzle-submit data-testid="puzzle-submit">Submit repair</button></div>
    <div class="task-feedback" data-puzzle-feedback role="status"></div>
  </div>`);
  container.appendChild(root);
  const codeList = root.querySelector('[data-code-list]');
  const feedback = root.querySelector('[data-puzzle-feedback]');

  function render() {
    codeList.innerHTML = order.map((id, position) => {
      const block = data.blocks.find((b) => b.id === id);
      const first = position === 0;
      const last = position === order.length - 1;
      return `<div class="code-line">
        <span class="line-number">${String(position + 1).padStart(2, '0')}</span>
        <code>${escapeHtml(block.text)}</code>
        <span class="line-moves">
          <button class="btn btn-tiny" type="button" data-move-up="${escapeHtml(id)}" data-testid="puzzle-up-${escapeHtml(id)}" ${first ? 'disabled' : ''} aria-label="Move line ${position + 1} up">↑</button>
          <button class="btn btn-tiny" type="button" data-move-down="${escapeHtml(id)}" data-testid="puzzle-down-${escapeHtml(id)}" ${last ? 'disabled' : ''} aria-label="Move line ${position + 1} down">↓</button>
        </span>
      </div>`;
    }).join('');
    qsa('[data-move-up]', codeList).forEach((button) => button.addEventListener('click', () => move(button.dataset.moveUp, -1)));
    qsa('[data-move-down]', codeList).forEach((button) => button.addEventListener('click', () => move(button.dataset.moveDown, 1)));
  }
  function move(id, direction) {
    const at = order.indexOf(id);
    const to = at + direction;
    if (to < 0 || to >= order.length) return;
    [order[at], order[to]] = [order[to], order[at]];
    feedback.innerHTML = '';
    render();
  }
  root.addEventListener('change', (event) => {
    if (event.target.matches('[data-fix]')) {
      fixSelections[event.target.dataset.fix] = event.target.value;
      feedback.innerHTML = '';
    }
  });
  root.querySelector('[data-puzzle-submit]').addEventListener('click', () => {
    const orderOk = JSON.stringify(order) === JSON.stringify(data.correctOrder);
    const fixResults = data.fixes.map((fix) => {
      const selectedOption = fix.options.find((option) => option.id === fixSelections[fix.id]);
      return { fix, selectedOption, ok: Boolean(selectedOption && selectedOption.correct) };
    });
    const allOk = orderOk && fixResults.every((f) => f.ok);
    if (!allOk) wrongSubmits += 1;
    feedback.innerHTML = `<div class="audit-lines">
      <div class="audit-line ${orderOk ? 'ok' : 'bad'}">${resultBadge(orderOk, 'ORDER OK', 'ORDER NEEDS WORK')}<span>Imports and instructions come before the call. The credential is read from the environment before it is passed.</span></div>
      ${fixResults.map(({ fix, selectedOption, ok }) => `<div class="audit-line ${ok ? 'ok' : 'bad'}">${resultBadge(ok, 'FIX OK', 'FIX NEEDED')}<span>${escapeHtml(fix.label)}: ${escapeHtml(selectedOption ? selectedOption.feedback : 'No fix selected yet.')}</span></div>`).join('')}
    </div>`;
    if (allOk && !finished) {
      finished = true;
      ctx.onSuccess({
        score: Math.max(60, 100 - wrongSubmits * 10),
        attempts: wrongSubmits + 1,
        summary: 'Ordered the script correctly, kept the secret out of Git, and treated patron content as untrusted.',
        artifact: { type: 'code-repair', scenario: data.scenario, order: order.slice(), fixes: fixSelections }
      });
    }
  });
  render();
}

/* ------------------------------------------------------------------ */
/* ch01 · Card builder                                                 */
/* ------------------------------------------------------------------ */
export function renderCardBuilder(container, chapter, task, ctx) {
  const data = task.data;
  const cards = ctx.cardsById || {};
  let selected = [];
  let wrongSubmits = 0;
  let finished = false;
  const root = el(`<div class="activity activity-card-builder">${briefBlock(data.scenario)}
    <div class="builder-layout">
      <section class="builder-canvas">
        <div class="section-kicker">Workbench · 0 selected</div>
        <h3>${escapeHtml(task.title)}</h3>
        <div class="workbench" data-workbench></div>
        <div class="action-row">
          <button class="btn btn-primary" type="button" data-builder-check data-testid="builder-check">Run assembly check</button>
          <button class="btn btn-quiet" type="button" data-builder-reset data-testid="builder-reset">Clear workbench</button>
        </div>
        <div class="task-feedback" data-builder-feedback role="status"></div>
      </section>
      <section class="builder-pool">
        <div class="section-kicker">Card Pool</div>
        <div class="card-pool" data-card-pool>${data.pool.map((id) => {
          const card = cards[id];
          if (!card) return '';
          return `<button class="pool-card" type="button" data-add-card="${escapeHtml(id)}" data-testid="card-add-${escapeHtml(id)}" aria-label="Add ${escapeHtml(card.name)}">
            <span class="pool-card-icon">${icon(card.icon, { size: 26 })}</span>
            <span class="pool-card-text"><strong>${escapeHtml(card.name)}</strong><small>${escapeHtml(card.zh)} · ${escapeHtml(card.category)}</small><em>${escapeHtml(card.function)}</em></span>
            <span class="plus-sign">+</span>
          </button>`;
        }).join('')}</div>
        <p class="microcopy">Not sure? <button class="link-button" type="button" data-open-card-info="true" data-testid="builder-card-help">Open the card library</button> for full definitions, inputs, outputs, and limits.</p>
      </section>
    </div>
  </div>`);
  container.appendChild(root);
  const workbench = root.querySelector('[data-workbench]');
  const feedback = root.querySelector('[data-builder-feedback]');

  function renderWorkbench() {
    workbench.innerHTML = selected.length
      ? selected.map((id) => {
        const card = cards[id];
        if (!card) return '';
        return `<div class="selected-card category-${escapeHtml(card.category)}">
          <div class="card-art">${icon(card.icon, { size: 28 })}</div>
          <div class="selected-card-main"><div class="mini-card-kicker">${escapeHtml(card.category.toUpperCase())}</div><strong>${escapeHtml(card.name)}</strong> <span class="card-zh">${escapeHtml(card.zh)}</span><p>${escapeHtml(card.limitations)}</p></div>
          <button class="btn btn-tiny" type="button" data-remove-card="${escapeHtml(id)}" data-testid="card-remove-${escapeHtml(id)}" aria-label="Remove ${escapeHtml(card.name)}">×</button>
        </div>`;
      }).join('')
      : `<div class="empty-workbench"><span class="empty-mark">+</span><strong>Click cards in the pool to add them here.</strong><p>Then check the assembly against the brief.</p></div>`;
    qsa('[data-remove-card]', workbench).forEach((button) => button.addEventListener('click', () => {
      selected = selected.filter((id) => id !== button.dataset.removeCard);
      feedback.innerHTML = '';
      renderWorkbench();
      updateSelectedCount();
    }));
  }
  function updateSelectedCount() {
    const label = root.querySelector('.builder-canvas .section-kicker');
    if (label) label.textContent = `Workbench · ${selected.length} selected`;
  }
  root.querySelector('[data-card-pool]').addEventListener('click', (event) => {
    const button = event.target.closest('[data-add-card]');
    if (!button) return;
    const id = button.dataset.addCard;
    if (selected.includes(id)) {
      toastInline('That card is already on the workbench.');
      return;
    }
    if (selected.length >= 8) {
      toastInline('The workbench holds at most eight cards. Remove one first.');
      return;
    }
    selected.push(id);
    feedback.innerHTML = '';
    renderWorkbench();
    updateSelectedCount();
  });
  root.querySelector('[data-builder-check]').addEventListener('click', () => {
    const failures = [];
    const checks = data.rules.map((rule) => {
      let ok = true;
      if (rule.type === 'require') ok = rule.cards.every((id) => selected.includes(id));
      if (rule.type === 'forbid') ok = !rule.cards.some((id) => selected.includes(id));
      if (rule.type === 'maxCards') ok = selected.length <= rule.value;
      if (!ok) failures.push(rule.message);
      return { rule, ok };
    });
    if (failures.length) wrongSubmits += 1;
    feedback.innerHTML = `<div class="audit-lines">${checks.map(({ rule, ok }) => `<div class="audit-line ${ok ? 'ok' : 'bad'}">${resultBadge(ok, 'RULE OK', 'RULE BROKEN')}<span>${escapeHtml(rule.message)}</span></div>`).join('')}</div>`;
    if (!failures.length && !finished) {
      finished = true;
      const names = selected.map((id) => cards[id]?.name || id);
      ctx.onSuccess({
        score: Math.max(60, 100 - wrongSubmits * 10),
        attempts: wrongSubmits + 1,
        summary: `Accepted system: ${names.join(', ')}.`,
        artifact: {
          type: 'architecture',
          chapterId: chapter.id,
          scenario: data.scenario,
          cards: selected.map((id) => ({ id, name: cards[id]?.name || id, category: cards[id]?.category || '' })),
          rules: data.rules.map((r) => r.message)
        }
      });
    }
  });
  root.querySelector('[data-builder-reset]').addEventListener('click', () => {
    selected = [];
    feedback.innerHTML = '';
    renderWorkbench();
    updateSelectedCount();
  });
  const helpButton = root.querySelector('[data-open-card-info]');
  if (helpButton) helpButton.addEventListener('click', () => {
    if (ctx.openCardLibrary) ctx.openCardLibrary();
  });
  renderWorkbench();
  updateSelectedCount();
}

/* ------------------------------------------------------------------ */
/* ch02 · Resource/model selection                                     */
/* ------------------------------------------------------------------ */
export function renderResourceSelect(container, task, ctx) {
  const data = task.data;
  let modelId = null;
  let settings = {};
  let lastResult = null;
  let ran = 0;
  let passedRun = false;
  let finished = false;
  const root = el(`<div class="activity activity-resource">${briefBlock(data.scenario)}
    <div class="constraint-strip">
      <div><span>Quality floor</span><strong>${data.constraints.minQuality}</strong></div>
      <div><span>Budget / 1,000</span><strong>${data.constraints.budget}</strong></div>
      <div><span>Latency ceiling</span><strong>${data.constraints.maxLatency}s</strong></div>
    </div>
    <div class="sim-note"><strong>SIMULATED MARKET</strong> · Every profile, cost, latency, and quality score is fictional teaching data.</div>
    <div class="market-cards" data-model-cards></div>
    <div class="settings-grid" data-settings></div>
    <div class="action-row">
      <button class="btn btn-primary" type="button" data-resource-run data-testid="resource-run">Run simulated evaluation</button>
      <button class="btn btn-primary" type="button" data-resource-submit data-testid="resource-submit" disabled>Submit configuration</button>
    </div>
    <div class="task-feedback" data-resource-feedback role="status"></div>
  </div>`);
  container.appendChild(root);
  const modelHost = root.querySelector('[data-model-cards]');
  const settingsHost = root.querySelector('[data-settings]');
  const feedback = root.querySelector('[data-resource-feedback]');
  const submitButton = root.querySelector('[data-resource-submit]');

  function renderModels() {
    modelHost.innerHTML = data.models.map((model) => `<button class="model-card ${modelId === model.id ? 'is-selected' : ''}" type="button" data-resource-model="${escapeHtml(model.id)}" data-testid="resource-model-${escapeHtml(model.id)}" aria-pressed="${modelId === model.id}">
      <div class="model-head"><span class="model-radio">${modelId === model.id ? '●' : '○'}</span><strong>${escapeHtml(model.name)}</strong><span class="sim-pill">SIMULATED</span></div>
      <div class="model-metrics"><span>Q ${model.quality}</span><span>Cost ${model.cost}</span><span>${model.latency}s</span><span>${model.context} ctx</span></div>
      <p>${escapeHtml(model.detail)}</p>
    </button>`).join('');
  }
  function renderSettings() {
    settingsHost.innerHTML = data.settings.map((setting) => `<fieldset class="setting-group"><legend>${escapeHtml(setting.label)}</legend>${setting.options.map((option) => `<label class="option-row"><input type="radio" name="setting-${escapeHtml(setting.id)}" value="${escapeHtml(option.id)}" data-setting="${escapeHtml(setting.id)}" data-testid="resource-setting-${escapeHtml(setting.id)}-${escapeHtml(option.id)}" ${settings[setting.id] === option.id ? 'checked' : ''}><span>${escapeHtml(option.label)} <small>${option.qualityDelta ? `+${option.qualityDelta} quality` : ''} ${option.costDelta ? `, ${option.costDelta > 0 ? '+' : ''}${option.costDelta} cost` : ''} ${option.latencyDelta ? `, ${option.latencyDelta > 0 ? '+' : ''}${option.latencyDelta}s lat` : ''}</small></span></label>`).join('')}</fieldset>`).join('');
  }
  function evaluate() {
    if (!modelId || data.settings.some((s) => !settings[s.id])) return null;
    const model = data.models.find((m) => m.id === modelId);
    const selectedOptions = data.settings.map((s) => s.options.find((o) => o.id === settings[s.id]));
    const quality = Math.min(100, model.quality + selectedOptions.reduce((sum, o) => sum + (o.qualityDelta || 0), 0));
    const cost = Math.max(0, model.cost + selectedOptions.reduce((sum, o) => sum + (o.costDelta || 0), 0));
    const latency = Math.max(0, Math.round((model.latency + selectedOptions.reduce((sum, o) => sum + (o.latencyDelta || 0), 0)) * 10) / 10);
    const c = data.constraints;
    const checks = { quality: quality >= c.minQuality, cost: cost <= c.budget, latency: latency <= c.maxLatency };
    return { model, quality, cost, latency, checks, passed: Object.values(checks).every(Boolean), settings: { ...settings } };
  }
  function renderResult(result) {
    if (!result) {
      feedback.innerHTML = `<div class="callout-neutral">Select one model and one option per setting, then run the simulated evaluation.</div>`;
      return;
    }
    feedback.innerHTML = `<div class="evaluation-result">
      <div class="result-head">${resultBadge(result.passed, 'CONFIG PASSES', 'CONFIG FAILS')}<strong>${escapeHtml(result.model.name)}</strong></div>
      <div class="result-grid">
        <div class="${result.checks.quality ? 'ok' : 'bad'}"><span>Quality</span><strong>${result.quality}</strong><small>need ≥ ${data.constraints.minQuality}</small></div>
        <div class="${result.checks.cost ? 'ok' : 'bad'}"><span>Cost / 1,000</span><strong>${result.cost}</strong><small>max ${data.constraints.budget}</small></div>
        <div class="${result.checks.latency ? 'ok' : 'bad'}"><span>Latency</span><strong>${result.latency}s</strong><small>max ${data.constraints.maxLatency}s</small></div>
      </div>
      <p class="microcopy">${escapeHtml(data.simulationFootnote || 'All numbers are simulated.')}</p>
    </div>`;
  }
  root.addEventListener('click', (event) => {
    const modelButton = event.target.closest('[data-resource-model]');
    if (modelButton) {
      modelId = modelButton.dataset.resourceModel;
      passedRun = false;
      submitButton.disabled = true;
      renderModels();
    }
  });
  root.addEventListener('change', (event) => {
    if (event.target.matches('[data-setting]')) {
      settings[event.target.dataset.setting] = event.target.value;
      passedRun = false;
      submitButton.disabled = true;
    }
  });
  root.querySelector('[data-resource-run]').addEventListener('click', () => {
    if (!modelId || data.settings.some((s) => !settings[s.id])) {
      feedback.innerHTML = `<div class="callout-warn">Choose a model and every setting first.</div>`;
      return;
    }
    ran += 1;
    lastResult = evaluate();
    passedRun = Boolean(lastResult && lastResult.passed);
    submitButton.disabled = !passedRun;
    renderResult(lastResult);
  });
  submitButton.addEventListener('click', () => {
    if (!lastResult || !lastResult.passed || finished) return;
    finished = true;
    ctx.onSuccess({
      score: Math.max(70, 100 - Math.max(0, ran - 1) * 10),
      attempts: ran,
      summary: `${lastResult.model.name} meets quality ${lastResult.quality}, cost ${lastResult.cost}, and latency ${lastResult.latency}s under the fictional constraints.`,
      artifact: {
        type: 'model-choice',
        scenario: data.scenario,
        constraints: data.constraints,
        model: { id: lastResult.model.id, name: lastResult.model.name },
        settings: { ...settings },
        simulatedResult: { quality: lastResult.quality, cost: lastResult.cost, latency: lastResult.latency, passed: true },
        footnote: data.simulationFootnote || 'All model data simulated.'
      }
    });
  });
  renderModels();
  renderSettings();
  renderResult(null);
}

/* ------------------------------------------------------------------ */
/* ch03 · Node builder                                                 */
/* ------------------------------------------------------------------ */
export function renderNodeBuilder(container, task, ctx) {
  const data = task.data;
  let slots = Object.fromEntries(data.slots.map((s) => [s.id, null]));
  let selectedPart = null;
  let extras = {};
  let wrongSubmits = 0;
  let finished = false;
  const root = el(`<div class="activity activity-node-builder">${briefBlock(data.scenario)}
    <div class="node-workspace">
      <section class="node-board">
        <div class="section-kicker">Architecture rig · click a part, then a slot</div>
        <div class="node-chain" data-node-chain></div>
        <div class="node-extra" data-node-extra></div>
        <div class="action-row"><button class="btn btn-primary" type="button" data-node-check data-testid="node-check">Run rig check</button><button class="btn btn-quiet" type="button" data-node-reset data-testid="node-reset">Reset rig</button></div>
        <div class="task-feedback" data-node-feedback role="status"></div>
      </section>
      <section class="node-bin">
        <div class="section-kicker">Parts bin</div>
        <div class="parts-list" data-parts></div>
      </section>
    </div>
  </div>`);
  container.appendChild(root);
  const board = root.querySelector('[data-node-chain]');
  const partsHost = root.querySelector('[data-parts]');
  const extraHost = root.querySelector('[data-node-extra]');
  const feedback = root.querySelector('[data-node-feedback]');
  const partIcon = (kind) => icon(kind === 'tool' ? 'database' : kind === 'agent' ? 'worker' : kind === 'gate' ? 'gate' : 'check', { size: 24 });

  function renderBoard() {
    board.innerHTML = data.slots.map((slot, i) => {
      const part = data.parts.find((p) => p.id === slots[slot.id]);
      const nextConnected = i < data.slots.length - 1 && part && slots[data.slots[i + 1].id];
      return `<div class="node-slot-wrap">
        <button class="node-slot ${part ? 'is-filled' : ''} ${selectedPart ? 'is-ready' : ''}" type="button" data-node-slot="${escapeHtml(slot.id)}" data-testid="node-slot-${escapeHtml(slot.id)}" aria-label="${escapeHtml(slot.label)}: ${part ? escapeHtml(part.label) : 'empty'}">
          <span class="node-port port-left"></span>
          <span class="slot-label">${escapeHtml(slot.label)}</span>
          ${part ? `<span class="node-part"><span class="node-part-icon">${partIcon(part.kind)}</span><strong>${escapeHtml(part.label)}</strong><small>${escapeHtml(part.description)}</small></span>` : `<span class="empty-slot">Empty</span><small>${escapeHtml(slot.hint || '')}</small>`}
          <span class="node-port port-right"></span>
        </button>
        ${i < data.slots.length - 1 ? `<div class="node-arrow ${nextConnected ? 'is-live' : ''}" aria-hidden="true">→</div>` : ''}
      </div>`;
    }).join('');
    qsa('[data-node-slot]', board).forEach((button) => button.addEventListener('click', () => {
      const slotId = button.dataset.nodeSlot;
      if (selectedPart) {
        slots[slotId] = selectedPart;
        selectedPart = null;
        feedback.innerHTML = '';
        renderBoard();
        renderParts();
      } else if (!slots[slotId]) {
        feedback.innerHTML = `<div class="callout-neutral">Select a part from the bin first.</div>`;
      }
    }));
  }
  function renderParts() {
    partsHost.innerHTML = data.parts.map((part) => `<button class="part-card ${selectedPart === part.id ? 'is-selected' : ''}" type="button" data-node-part="${escapeHtml(part.id)}" data-testid="node-part-${escapeHtml(part.id)}" aria-pressed="${selectedPart === part.id}">
      <span class="node-part-icon">${partIcon(part.kind)}</span>
      <span><strong>${escapeHtml(part.label)}</strong><small>${escapeHtml(part.kind)} · ${escapeHtml(part.description)}</small></span>
    </button>`).join('');
    qsa('[data-node-part]', partsHost).forEach((button) => button.addEventListener('click', () => {
      selectedPart = selectedPart === button.dataset.nodePart ? null : button.dataset.nodePart;
      renderParts();
      renderBoard();
    }));
  }
  function renderExtras() {
    if (!data.extraChoices || !data.extraChoices.length) {
      extraHost.innerHTML = '';
      return;
    }
    extraHost.innerHTML = data.extraChoices.map((choice) => `<fieldset class="fix-fieldset"><legend>${escapeHtml(choice.label)}</legend>${choice.options.map((option) => `<label class="option-row"><input type="radio" name="extra-${escapeHtml(choice.id)}" value="${escapeHtml(option.id)}" data-node-extra="${escapeHtml(choice.id)}" data-testid="node-extra-${escapeHtml(choice.id)}-${escapeHtml(option.id)}" ${extras[choice.id] === option.id ? 'checked' : ''}><span>${escapeHtml(option.text)}</span></label>`).join('')}</fieldset>`).join('');
  }
  root.addEventListener('change', (event) => {
    if (event.target.matches('[data-node-extra]')) {
      extras[event.target.dataset.nodeExtra] = event.target.value;
      feedback.innerHTML = '';
    }
  });
  root.querySelector('[data-node-check]').addEventListener('click', () => {
    const empty = data.slots.filter((slot) => !slots[slot.id]);
    if (empty.length) {
      feedback.innerHTML = `<div class="callout-warn">Some slots are empty: ${empty.map((s) => escapeHtml(s.label)).join(', ')}.</div>`;
      return;
    }
    const missingExtras = (data.extraChoices || []).filter((choice) => !extras[choice.id]);
    if (missingExtras.length) {
      feedback.innerHTML = `<div class="callout-warn">Answer every permission question first: ${missingExtras.map((c) => escapeHtml(c.label)).join(', ')}.</div>`;
      return;
    }
    const slotResults = data.slots.map((slot) => ({ slot, part: data.parts.find((p) => p.id === slots[slot.id]), ok: slots[slot.id] === slot.expected }));
    const extraResults = (data.extraChoices || []).map((choice) => {
      const option = choice.options.find((o) => o.id === extras[choice.id]);
      return { choice, option, ok: Boolean(option && option.correct) };
    });
    const allOk = slotResults.every((r) => r.ok) && extraResults.every((r) => r.ok);
    if (!allOk) wrongSubmits += 1;
    feedback.innerHTML = `<div class="audit-lines">
      ${slotResults.map(({ slot, part, ok }) => `<div class="audit-line ${ok ? 'ok' : 'bad'}">${resultBadge(ok, 'NODE OK', 'NODE NEEDS REVIEW')}<span><strong>${escapeHtml(slot.label)}</strong>: ${ok ? 'correct role in the chain.' : `${escapeHtml(part?.label || 'Empty')} does not fit here. ${escapeHtml(slot.hint || '')}`}</span></div>`).join('')}
      ${extraResults.map(({ choice, option, ok }) => `<div class="audit-line ${ok ? 'ok' : 'bad'}">${resultBadge(ok, 'POLICY OK', 'POLICY NEEDS REVIEW')}<span>${escapeHtml(choice.label)}: ${escapeHtml(option?.feedback || 'No option selected.')}</span></div>`).join('')}
    </div>`;
    if (allOk && !finished) {
      finished = true;
      ctx.onSuccess({
        score: Math.max(60, 100 - wrongSubmits * 10),
        attempts: wrongSubmits + 1,
        summary: 'Node rig accepted with validated input, scoped tool calls, and policy answers.',
        artifact: {
          type: 'tool-schema',
          scenario: data.scenario,
          chain: data.slots.map((slot) => ({ slot: slot.label, part: data.parts.find((p) => p.id === slots[slot.id])?.label || slots[slot.id] })),
          permissions: { ...extras }
        }
      });
    }
  });
  root.querySelector('[data-node-reset]').addEventListener('click', () => {
    slots = Object.fromEntries(data.slots.map((s) => [s.id, null]));
    extras = {};
    selectedPart = null;
    feedback.innerHTML = '';
    renderBoard();
    renderParts();
    renderExtras();
  });
  renderBoard();
  renderParts();
  renderExtras();
}

/* ------------------------------------------------------------------ */
/* ch04 · Triage debugging                                              */
/* ------------------------------------------------------------------ */
export function renderTriage(container, task, ctx) {
  const data = task.data;
  const caseStates = Object.fromEntries(data.cases.map((c) => [c.id, { cause: null, fix: null, causeSolved: false, fixSolved: false, replayed: false }]));
  let currentId = data.cases[0].id;
  let errors = 0;
  let finished = false;
  const root = el(`<div class="activity activity-triage">${briefBlock(data.scenario)}
    <div class="case-tabs" data-case-tabs></div>
    <div class="case-panel" data-case-panel></div>
  </div>`);
  container.appendChild(root);
  const tabs = root.querySelector('[data-case-tabs]');
  const panel = root.querySelector('[data-case-panel]');

  function renderTabs() {
    tabs.innerHTML = data.cases.map((c, i) => {
      const state = caseStates[c.id];
      return `<button type="button" class="case-tab ${c.id === currentId ? 'is-current' : ''} ${state.replayed ? 'is-done' : ''}" data-case-tab="${escapeHtml(c.id)}" data-testid="triage-case-${escapeHtml(c.id)}"><span>${String(i + 1).padStart(2, '0')}</span>${escapeHtml(c.title)}${state.replayed ? ' ✓' : ''}</button>`;
    }).join('');
    qsa('[data-case-tab]', tabs).forEach((button) => button.addEventListener('click', () => {
      currentId = button.dataset.caseTab;
      renderTabs();
      renderCase();
    }));
  }
  function renderCase() {
    const c = data.cases.find((x) => x.id === currentId);
    const state = caseStates[c.id];
    panel.innerHTML = `<div class="case-header"><div class="section-kicker">Incident trace</div><h3>${escapeHtml(c.title)}</h3></div>
      <div class="log-block">${c.log.map((line, i) => `<div class="log-line"><span>${String(i + 1).padStart(2, '0')}</span><code>${escapeHtml(line)}</code></div>`).join('')}</div>
      <div class="triage-phase"><h4>1 · Root cause</h4>${c.causeOptions.map((option) => `<button class="option-card ${state.cause === option.id ? 'is-selected' : ''}" type="button" data-triage-cause="${escapeHtml(option.id)}" data-testid="triage-cause-${escapeHtml(c.id)}-${escapeHtml(option.id)}"><span class="option-marker">${state.cause === option.id ? '●' : '○'}</span><span>${escapeHtml(option.text)}</span></button>`).join('')}
        <div class="inline-feedback" data-cause-feedback></div>
      </div>
      <div class="triage-phase ${state.causeSolved ? '' : 'is-locked'}"><h4>2 · Fix</h4>${c.fixOptions.map((option) => `<button class="option-card ${state.fix === option.id ? 'is-selected' : ''}" type="button" data-triage-fix="${escapeHtml(option.id)}" data-testid="triage-fix-${escapeHtml(c.id)}-${escapeHtml(option.id)}" ${state.causeSolved ? '' : 'disabled'}><span class="option-marker">${state.fix === option.id ? '●' : '○'}</span><span>${escapeHtml(option.text)}</span></button>`).join('')}
        <div class="inline-feedback" data-fix-feedback></div>
      </div>
      <div class="triage-phase ${state.fixSolved ? '' : 'is-locked'}"><h4>3 · Replay the trace</h4>${state.fixSolved ? `<div class="replay-box ${state.replayed ? 'is-replayed' : ''}">${state.replayed ? `<strong>After the fix</strong><p>${escapeHtml(c.replay)}</p>` : `<p>The fix is selected. Replay it to verify the behavior change.</p>`}</div>` : '<p class="microcopy">Solve the cause and fix before replaying.</p>'}
        ${state.fixSolved ? `<button class="btn btn-primary" type="button" data-triage-replay data-testid="triage-replay" ${state.replayed ? 'disabled' : ''}>Replay trace</button>` : ''}
      </div>
      <div class="action-row"><button class="btn btn-quiet" type="button" data-triage-next data-testid="triage-next">${data.cases.findIndex((x) => x.id === currentId) === data.cases.length - 1 ? 'Finish triage' : 'Next case'}</button></div>`;

    qsa('[data-triage-cause]', panel).forEach((button) => button.addEventListener('click', () => {
      const option = c.causeOptions.find((o) => o.id === button.dataset.triageCause);
      state.cause = option.id;
      if (option.correct) state.causeSolved = true;
      else errors += 1;
      renderCase();
      panel.querySelector('[data-cause-feedback]').innerHTML = `${resultBadge(option.correct, 'CAUSE FOUND', 'TRY ANOTHER CAUSE')}<p>${escapeHtml(option.feedback)}</p>`;
    }));
    qsa('[data-triage-fix]', panel).forEach((button) => button.addEventListener('click', () => {
      if (!state.causeSolved) return;
      const option = c.fixOptions.find((o) => o.id === button.dataset.triageFix);
      state.fix = option.id;
      if (option.correct) state.fixSolved = true;
      else errors += 1;
      renderCase();
      panel.querySelector('[data-fix-feedback]').innerHTML = `${resultBadge(option.correct, 'FIX FITS', 'FIX DOES NOT FIT')}<p>${escapeHtml(option.feedback)}</p>`;
    }));
    const replay = panel.querySelector('[data-triage-replay]');
    if (replay) replay.addEventListener('click', () => {
      state.replayed = true;
      renderTabs();
      renderCase();
      if (data.cases.every((x) => caseStates[x.id].replayed) && !finished) {
        finished = true;
        ctx.onSuccess({
          score: Math.max(55, 100 - errors * 8),
          attempts: errors + 1,
          summary: 'All three incidents diagnosed from traces, fixed at their root, and verified by replay.',
          artifact: {
            type: 'memory-incidents',
            scenario: data.scenario,
            findings: data.cases.map((x) => ({ case: x.title, cause: caseStates[x.id].cause, fix: caseStates[x.id].fix, replayed: caseStates[x.id].replayed }))
          }
        });
      }
    });
    panel.querySelector('[data-triage-next]').addEventListener('click', () => {
      const order = data.cases.map((x) => x.id);
      const at = order.indexOf(currentId);
      if (at < order.length - 1) {
        currentId = order[at + 1];
        renderTabs();
        renderCase();
      } else {
        const unsolved = data.cases.find((x) => !caseStates[x.id].replayed);
        if (unsolved) {
          currentId = unsolved.id;
          renderTabs();
          renderCase();
        }
      }
    });
  }
  renderTabs();
  renderCase();
}

/* ------------------------------------------------------------------ */
/* ch04/ch09 · Policy simulator                                        */
/* ------------------------------------------------------------------ */
export function renderSimulator(container, task, ctx) {
  const data = task.data;
  let choices = {};
  let result = null;
  let runs = 0;
  let finished = false;
  const root = el(`<div class="activity activity-simulator">${briefBlock(data.scenario)}
    <div class="control-grid" data-controls></div>
    <div class="action-row"><button class="btn btn-primary" type="button" data-sim-run data-testid="sim-run">Run replay</button><button class="btn btn-quiet" type="button" data-sim-reset data-testid="sim-reset">Reset choices</button></div>
    <div class="task-feedback" data-sim-feedback role="status"></div>
  </div>`);
  container.appendChild(root);
  const controlsHost = root.querySelector('[data-controls]');
  const feedback = root.querySelector('[data-sim-feedback]');

  function renderControls() {
    controlsHost.innerHTML = data.controls.map((control) => `<fieldset class="control-card"><legend>${escapeHtml(control.label)}</legend><p class="microcopy">${escapeHtml(control.help || '')}</p>${control.options.map((option) => `<label class="option-row"><input type="radio" name="sim-${escapeHtml(control.id)}" value="${escapeHtml(option.id)}" data-sim-control="${escapeHtml(control.id)}" data-testid="sim-${escapeHtml(control.id)}-${escapeHtml(option.id)}" ${choices[control.id] === option.id ? 'checked' : ''}><span>${escapeHtml(option.label)}</span></label>`).join('')}</fieldset>`).join('');
  }
  function evaluate() {
    const fixes = new Set();
    for (const control of data.controls) {
      const option = control.options.find((o) => o.id === choices[control.id]);
      if (!option) return null;
      for (const fix of option.fixes || []) fixes.add(fix);
    }
    const checks = data.checks.map((check) => ({ ...check, passed: fixes.has(check.id) }));
    return { checks, passed: checks.every((c) => c.passed), fixes: [...fixes] };
  }
  root.addEventListener('change', (event) => {
    if (event.target.matches('[data-sim-control]')) {
      choices[event.target.dataset.simControl] = event.target.value;
      result = null;
      feedback.innerHTML = '';
    }
  });
  root.querySelector('[data-sim-run]').addEventListener('click', () => {
    if (data.controls.some((c) => !choices[c.id])) {
      feedback.innerHTML = `<div class="callout-warn">Choose an option for every control, then run the replay.</div>`;
      return;
    }
    runs += 1;
    result = evaluate();
    feedback.innerHTML = `<div class="audit-lines">${result.checks.map((check) => `<div class="audit-line ${check.passed ? 'ok' : 'bad'}">${resultBadge(check.passed, 'CHECK PASS', 'CHECK FAIL')}<span><strong>${escapeHtml(check.label)}</strong><br>${escapeHtml(check.passed ? check.pass : check.fail)}</span></div>`).join('')}</div>`;
    if (result.passed && !finished) {
      finished = true;
      ctx.onSuccess({
        score: 100,
        attempts: runs,
        summary: data.passMessage || 'All replay checks pass.',
        artifact: {
          type: 'policy',
          scenario: data.scenario,
          choices: { ...choices },
          controls: data.controls.map((c) => ({ id: c.id, label: c.label, selected: choices[c.id] })),
          checks: result.checks.map(({ id, label, passed }) => ({ id, label, passed })),
          passMessage: data.passMessage
        }
      });
    }
  });
  root.querySelector('[data-sim-reset]').addEventListener('click', () => {
    choices = {};
    result = null;
    feedback.innerHTML = '';
    renderControls();
  });
  renderControls();
}
