import { escapeHtml, qsa } from './dom.js';

function fieldForParam(param) {
  const id = `lab-${param.name}`;
  const testId = `lab-param-${param.name}`;
  if (param.type === 'boolean') {
    return `<label class="lab-check"><input type="checkbox" id="${escapeHtml(id)}" data-lab-param="${escapeHtml(param.name)}" data-testid="${escapeHtml(testId)}" ${param.default ? 'checked' : ''}><span>${escapeHtml(param.label)}</span></label>`;
  }
  if (param.type === 'select') {
    return `<label class="field"><span>${escapeHtml(param.label)}</span><select id="${escapeHtml(id)}" data-lab-param="${escapeHtml(param.name)}" data-testid="${escapeHtml(testId)}">${(param.options || []).map((option) => `<option value="${escapeHtml(option.value)}" ${option.value === param.default ? 'selected' : ''}>${escapeHtml(option.label)}</option>`).join('')}</select></label>`;
  }
  if (param.type === 'textarea') {
    return `<label class="field"><span>${escapeHtml(param.label)}</span><textarea id="${escapeHtml(id)}" rows="3" data-lab-param="${escapeHtml(param.name)}" data-testid="${escapeHtml(testId)}">${escapeHtml(param.default ?? '')}</textarea></label>`;
  }
  return `<label class="field"><span>${escapeHtml(param.label)}</span><input id="${escapeHtml(id)}" type="${param.type === 'number' ? 'number' : 'text'}" ${param.min !== undefined ? `min="${escapeHtml(param.min)}"` : ''} ${param.max !== undefined ? `max="${escapeHtml(param.max)}"` : ''} ${param.step !== undefined ? `step="${escapeHtml(param.step)}"` : ''} value="${escapeHtml(param.default ?? '')}" data-lab-param="${escapeHtml(param.name)}" data-testid="${escapeHtml(testId)}"></label>`;
}

function collectParams(lab) {
  const params = {};
  for (const param of lab.simulation.params) {
    const input = document.querySelector(`[data-lab-param="${CSS.escape(param.name)}"]`);
    if (!input) continue;
    if (param.type === 'boolean') params[param.name] = Boolean(input.checked);
    else if (param.type === 'number') {
      const value = Number(input.value);
      if (!Number.isFinite(value)) throw new Error(`${param.label} must be a number.`);
      if (param.min !== undefined && value < param.min) throw new Error(`${param.label} must be at least ${param.min}.`);
      if (param.max !== undefined && value > param.max) throw new Error(`${param.label} must be at most ${param.max}.`);
      params[param.name] = value;
    } else {
      params[param.name] = input.value;
    }
  }
  return params;
}

export function renderLabView(host, ctx, chapter, meta, { replaying = false } = {}) {
  const lab = chapter.lab;
  const reference = lab.reference || {};
  const mode = ctx.progress.settings.mode;
  host.innerHTML = `
    <div class="stage-head-card lab-head">
      <div class="section-kicker">Real Lab · ${escapeHtml(lab.title)}</div>
      <h2>${escapeHtml(lab.title)}</h2>
      <p class="lead-copy">${escapeHtml(lab.objective)}</p>
      <div class="lab-badges">
        <span class="mode-badge mode-simulation">LOCAL SIMULATION</span>
        <span class="tag tag-required">NO PAID API</span>
        <span class="tag">${mode === 'simulation' ? 'Simulation Mode' : mode === 'deepseek' ? 'DeepSeek Mode active (no lab API call)' : 'Native Claude Mode active (original labs outside app)'}</span>
      </div>
      ${replaying ? '<div class="callout-neutral compact">Replay mode: this stage is already complete. A new run can improve your evidence.</div>' : ''}
    </div>

    <section class="lab-source-card">
      <div>
        <div class="section-kicker">Official source</div>
        <h3>${escapeHtml(reference.originalTitle || lab.title)}</h3>
        <p class="microcopy">${escapeHtml(String(reference.source || '').toUpperCase())} · ${escapeHtml(reference.license || '')}</p>
        <code>${escapeHtml(lab.codePath || reference.path || '')}</code>
      </div>
      <a class="btn btn-dark" href="${escapeHtml(reference.url || '#')}" target="_blank" rel="noopener noreferrer" data-testid="lab-source-link">Open GitHub source</a>
    </section>

    <div class="lab-doc-grid">
      <section class="lab-doc">
        <h3>Requirements</h3>
        <ul>${(lab.requirements || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
      </section>
      <section class="lab-doc">
        <h3>What the code does</h3>
        ${(lab.keyCode || []).map((item) => `<div class="code-explain"><strong>${escapeHtml(item.label)}</strong><pre class="code-block">${escapeHtml(item.code)}</pre><p>${escapeHtml(item.note || '')}</p></div>`).join('')}
      </section>
      <section class="lab-doc">
        <h3>Modifiable parameters</h3>
        <ul>${(lab.modifiableParams || []).map((p) => `<li><code>${escapeHtml(p.name)}</code> — ${escapeHtml(p.change)}</li>`).join('')}</ul>
      </section>
      <section class="lab-doc">
        <h3>Expected output</h3>
        <ul>${(lab.expectedOutput || []).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
        <h3>Verification standard</h3>
        <ul>${(lab.validation || []).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
      </section>
      <section class="lab-doc">
        <h3>Common errors → fixes</h3>
        <ul>${(lab.commonErrors || []).map((error) => `<li><strong>${escapeHtml(error.error)}</strong><br>${escapeHtml(error.fix)}</li>`).join('')}</ul>
      </section>
      <section class="lab-doc lab-native">
        <div class="section-kicker">Native boundary</div>
        <h3>${escapeHtml(lab.native?.title || 'Original Anthropic experiment')}</h3>
        <p class="callout-warn compact">Not run by this app. No Anthropic request is made from this page.</p>
        <p>${escapeHtml(lab.native?.boundary || '')}</p>
        <details>
          <summary>Original requirements and command</summary>
          <ul>${(lab.native?.requires || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
          <pre class="code-block">${escapeHtml(lab.native?.command || '')}</pre>
          ${(lab.native?.notPortable || []).length ? `<p><strong>Not portable to DeepSeek:</strong></p><ul>${lab.native.notPortable.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>` : ''}
        </details>
      </section>
    </div>

    <section class="lab-runner">
      <div class="section-kicker">${escapeHtml(lab.simulation?.label || 'Local simulation')}</div>
      <h3>Run the simulation</h3>
      <p>${escapeHtml(lab.simulation?.description || '')}</p>
      <form class="lab-form" data-lab-form>
        ${(lab.simulation?.params || []).map(fieldForParam).join('')}
      </form>
      <div class="action-row">
        <button class="btn btn-primary btn-big" type="button" data-lab-run data-testid="lab-run">Run Simulation</button>
        <span class="microcopy">The output below is the actual response from the local Python process. It is marked simulated; it is not a model API result.</span>
      </div>
      <div class="task-feedback" data-lab-feedback role="status" aria-live="polite"></div>
      <div class="lab-result-box" data-lab-result hidden>
        <div class="section-kicker">Actual local run output</div>
        <div class="lab-result-meta" data-lab-result-meta></div>
        <pre class="code-block lab-json" data-lab-result-json data-testid="lab-result-json"></pre>
      </div>
    </section>`;

  const runButton = host.querySelector('[data-lab-run]');
  const feedback = host.querySelector('[data-lab-feedback]');
  const resultBox = host.querySelector('[data-lab-result]');
  const resultMeta = host.querySelector('[data-lab-result-meta]');
  const resultJson = host.querySelector('[data-lab-result-json]');

  runButton.addEventListener('click', async () => {
    let params;
    try {
      params = collectParams(lab);
    } catch (error) {
      feedback.innerHTML = `<div class="callout-warn">${escapeHtml(error.message)}</div>`;
      return;
    }
    runButton.disabled = true;
    runButton.textContent = 'Running local Python…';
    feedback.innerHTML = '<div class="callout-neutral">Running the local simulation process. No external API is called.</div>';
    resultBox.hidden = true;
    try {
      const response = await fetch('/api/lab/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labId: lab.id, mode: 'simulation', params })
      });
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error('The local lab returned a non-JSON response.');
      }
      if (!response.ok || !data.ok) {
        feedback.innerHTML = `<div class="callout-warn"><strong>The local simulation did not complete.</strong><p>${escapeHtml(data.error || 'Unknown lab error')}${data.stderr ? '</p><pre class="code-block">' + escapeHtml(String(data.stderr).slice(0, 1000)) + '</pre><p>' : ''}</p></div>`;
        runButton.disabled = false;
        runButton.textContent = 'Run Simulation';
        return;
      }
      resultBox.hidden = false;
      resultMeta.innerHTML = `<span class="result-stamp good">LOCAL RUN</span><span class="sim-pill">SIMULATED</span><span>${escapeHtml(new Date(data.executedAt).toLocaleString())}</span><span>Python exit ${escapeHtml(data.result?.ok ? 'ok' : 'non-ok')}</span>`;
      resultJson.textContent = JSON.stringify(data.result, null, 2);
      if (data.result?.ok) {
        feedback.innerHTML = `<div class="callout-success"><strong>Simulation verified.</strong><p>${escapeHtml(lab.validation?.[0] || 'The validation checks passed.')}</p></div>`;
        ctx.completeLabStage(chapter, { params, response: data });
      } else {
        feedback.innerHTML = `<div class="callout-warn"><strong>Simulation ran, but the check did not pass.</strong><p>Read the failing fields in the JSON and adjust a parameter. This is a real local output, not an API error.</p></div>`;
        runButton.disabled = false;
        runButton.textContent = 'Run Simulation';
      }
    } catch (error) {
      feedback.innerHTML = `<div class="callout-warn"><strong>Local lab server unavailable.</strong><p>${escapeHtml(error.message)} Start the project with <code>./scripts/start.sh</code> and try again.</p></div>`;
      runButton.disabled = false;
      runButton.textContent = 'Run Simulation';
    }
  });
}
