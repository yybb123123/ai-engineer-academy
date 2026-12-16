/**
 * Data-driven Learn-stage interactions. They are intentionally small, clickable,
 * keyboard-friendly teaching demonstrations, not hidden assessment questions.
 */
import { escapeHtml, qsa, bar } from './dom.js';

function announceDone(el, label) {
  const node = document.createElement('div');
  node.className = 'inline-success learn-done-note';
  node.setAttribute('role', 'status');
  node.textContent = label;
  el.appendChild(node);
}

export function renderLearnInteractive(container, interactive, onDone) {
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    announceDone(container, 'Exploration complete. You can finish this Learn stage.');
    onDone();
  };
  container.innerHTML = '';
  const header = document.createElement('div');
  header.className = 'interactive-head';
  header.innerHTML = `<div class="section-kicker">Interactive</div><h3>${escapeHtml(interactive.title || 'Explore')}</h3><p class="microcopy">${escapeHtml(interactive.instruction || '')}</p>`;
  container.appendChild(header);
  const body = document.createElement('div');
  body.className = 'interactive-body';
  container.appendChild(body);

  switch (interactive.type) {
    case 'requestXray': {
      const found = new Set();
      const request = interactive.request || {};
      const values = {
        system: request.system,
        messages: request.messages && request.messages[0] ? request.messages[0].content : '',
        model: request.model,
        keyLocation: request.keyLocation
      };
      body.innerHTML = `<div class="xray-grid">${interactive.parts.map((part) => {
        const value = part.id === 'messages' ? values.messages : values[part.id];
        return `<button class="xray-card" type="button" data-xray="${escapeHtml(part.id)}" data-testid="xray-${escapeHtml(part.id)}">
          <span class="xray-label">${escapeHtml(part.label)}</span>
          <code>${escapeHtml(value || '—')}</code>
        </button>`;
      }).join('')}</div>
      <div class="xray-detail callout-neutral" data-xray-detail>Click a part to inspect its job.</div>`;
      body.addEventListener('click', (event) => {
        const button = event.target.closest('[data-xray]');
        if (!button) return;
        const id = button.dataset.xray;
        found.add(id);
        const part = interactive.parts.find((p) => p.id === id);
        qsa('[data-xray]', body).forEach((b) => b.classList.toggle('is-selected', b === button));
        body.querySelector('[data-xray-detail]').innerHTML = `<strong>${escapeHtml(part.label)}</strong><p>${escapeHtml(part.what)}</p>`;
        if (found.size === interactive.parts.length) finish();
      });
      break;
    }
    case 'loopStepper': {
      const steps = interactive.steps || [];
      let index = 0;
      const render = () => {
        body.innerHTML = `<div class="loop-stage">
          <div class="loop-trace">${steps.slice(0, index + 1).map((step, i) => `<div class="trace-row ${i === index ? 'is-current' : ''}"><span class="trace-index">${String(i + 1).padStart(2, '0')}</span><div><div class="trace-kind">${escapeHtml(step.kind)}</div><strong>${escapeHtml(step.title)}</strong><p>${escapeHtml(step.detail)}</p></div></div>`).join('')}</div>
          <div class="loop-controls">
            <span class="status-tag">STEP ${Math.min(index + 1, steps.length)} / ${steps.length}</span>
            <button class="btn btn-primary" type="button" data-loop-next data-testid="loop-step" ${index >= steps.length - 1 ? 'disabled' : ''}>Step the loop</button>
            <button class="btn btn-quiet" type="button" data-loop-reset data-testid="loop-reset">Reset</button>
          </div>
        </div>`;
        const next = body.querySelector('[data-loop-next]');
        if (next) next.addEventListener('click', () => {
          if (index < steps.length - 1) {
            index += 1;
            render();
            if (index === steps.length - 1) finish();
          }
        });
        body.querySelector('[data-loop-reset]').addEventListener('click', () => {
          index = 0;
          render();
        });
      };
      render();
      break;
    }
    case 'tradeoffDials': {
      const seen = new Set();
      const render = (taskId = interactive.tasks[0].id) => {
        const task = interactive.tasks.find((t) => t.id === taskId) || interactive.tasks[0];
        body.innerHTML = `
          <div class="task-switcher">${interactive.tasks.map((t) => `<button type="button" class="chip-button ${t.id === task.id ? 'is-active' : ''}" data-tradeoff-task="${escapeHtml(t.id)}" data-testid="tradeoff-task-${escapeHtml(t.id)}">${escapeHtml(t.label)}</button>`).join('')}</div>
          <div class="sim-note"><strong>SIMULATED BENCHMARK</strong> · fictional profiles, not real model data.</div>
          <div class="market-rows">${interactive.profiles.map((p) => {
            const meets = p.quality >= task.qualityNeed && p.latency <= task.latencyLimit && p.cost <= task.budget;
            return `<article class="market-row ${meets ? 'meets' : 'misses'}">
              <div class="market-name"><strong>${escapeHtml(p.name)}</strong><span>${escapeHtml(p.blurb)}</span></div>
              <div class="metric-row"><span>Quality ${p.quality}</span>${bar(p.quality, 100, 'bar-teal')}</div>
              <div class="metric-row"><span>Cost ${p.cost}</span>${bar(p.cost, 200, 'bar-rust')}</div>
              <div class="metric-row"><span>Latency ${p.latency}s</span>${bar(p.latency, 6, 'bar-gold')}</div>
              <div class="metric-row"><span>Context ${p.context}</span></div>
              <span class="result-stamp ${meets ? 'good' : 'bad'}">${meets ? 'MEETS TASK LIMITS' : 'MISSES A LIMIT'}</span>
            </article>`;
          }).join('')}</div>
          <p class="microcopy">Task targets: quality ≥ ${task.qualityNeed}, latency ≤ ${task.latencyLimit}s, cost ≤ ${task.budget} per 1,000 tasks.</p>`;
        const taskButtons = qsa('[data-tradeoff-task]', body);
        taskButtons.forEach((button) => button.addEventListener('click', () => {
          seen.add(button.dataset.tradeoffTask);
          render(button.dataset.tradeoffTask);
          if (seen.size >= interactive.tasks.length) finish();
        }));
      };
      seen.add(interactive.tasks[0].id);
      render(interactive.tasks[0].id);
      if (interactive.tasks.length === 1) finish();
      break;
    }
    case 'schemaXray': {
      const seen = new Set();
      body.innerHTML = `<div class="schema-layout">
        <pre class="code-block schema-code">${escapeHtml(JSON.stringify(interactive.schema, null, 2))}</pre>
        <div class="schema-samples">
          <div class="sample-buttons">${interactive.samples.map((sample) => `<button class="btn btn-quiet" type="button" data-schema-sample="${escapeHtml(sample.id)}" data-testid="schema-sample-${escapeHtml(sample.id)}">${escapeHtml(sample.label)}</button>`).join('')}</div>
          <div class="schema-result callout-neutral" data-schema-result>Select a sample request to inspect validation.</div>
        </div>
      </div>`;
      body.addEventListener('click', (event) => {
        const button = event.target.closest('[data-schema-sample]');
        if (!button) return;
        const sample = interactive.samples.find((s) => s.id === button.dataset.schemaSample);
        seen.add(sample.id);
        body.querySelector('[data-schema-result]').innerHTML = `<div class="mini-code">${escapeHtml(JSON.stringify(sample.args, null, 2))}</div><span class="result-stamp ${sample.valid ? 'good' : 'bad'}">${sample.valid ? 'VALID' : 'REJECTED'}</span><p>${escapeHtml(sample.reason)}</p>`;
        if (seen.size === interactive.samples.length) finish();
      });
      break;
    }
    case 'contextBar': {
      let turns = interactive.turns.map((t) => ({ ...t }));
      const extras = interactive.extraTurns.map((t) => ({ ...t }));
      let extrasAdded = false;
      let pinned = false;
      let summarized = false;
      let overflowSeen = false;
      let handoffPassed = false;
      let total = () => turns.reduce((sum, turn) => sum + turn.tokens, 0);

      const render = () => {
        const used = total();
        const percent = Math.min(100, Math.round((used / interactive.window) * 100));
        const overflow = used > interactive.window;
        if (overflow) overflowSeen = true;
        body.innerHTML = `
          <div class="context-meter ${overflow ? 'overflow' : ''}">
            <div class="context-labels"><strong>${used} / ${interactive.window} tokens</strong><span>${overflow ? 'OVERFLOW — older context can be dropped' : 'within this teaching window'}</span></div>
            <div class="context-track" role="img" aria-label="${used} of ${interactive.window} tokens"><span style="width:${Math.min(100, percent)}%"></span></div>
          </div>
          <div class="context-turns">${turns.map((turn) => `<div class="turn-chip ${pinned && turn.critical ? 'is-pinned' : ''}"><span>${escapeHtml(turn.label)}</span><em>${turn.tokens}t</em>${pinned && turn.critical ? '<b>PINNED</b>' : ''}</div>`).join('')}</div>
          <div class="context-actions">
            <button class="btn btn-quiet" type="button" data-context-add data-testid="context-add" ${extrasAdded ? 'disabled' : ''}>Add two turns</button>
            <button class="btn btn-quiet" type="button" data-context-pin data-testid="context-pin" ${pinned ? 'disabled' : ''}>Pin critical fact</button>
            <button class="btn btn-quiet" type="button" data-context-summarize data-testid="context-summarize" ${summarized ? 'disabled' : ''}>Summarize old turns</button>
            <button class="btn btn-primary" type="button" data-context-test data-testid="context-test">Run handoff test</button>
            <button class="btn btn-quiet" type="button" data-context-reset data-testid="context-reset">Reset</button>
          </div>
          <div class="callout-neutral" data-context-result>${handoffPassed ? '<span class="result-stamp good">HANDOFF PASSED</span><p>The pinned fact survives the summary. The remaining context fits the window.</p>' : 'Try to cause an overflow, preserve the critical facts, and then summarize.'}</div>`;
        body.querySelector('[data-context-add]').addEventListener('click', () => {
          if (extrasAdded) return;
          extrasAdded = true;
          turns = turns.concat(extras);
          render();
        });
        body.querySelector('[data-context-pin]').addEventListener('click', () => {
          pinned = true;
          render();
        });
        body.querySelector('[data-context-summarize]').addEventListener('click', () => {
          if (summarized) return;
          summarized = true;
          const critical = turns.filter((t) => t.critical);
          turns = [{ id: 'summary', label: 'Summary of older turns (identifiers pinned)' + (pinned ? ' · critical facts retained' : ''), tokens: interactive.summaryTokens, critical: false, summary: true }];
          if (pinned) turns = turns.concat(critical.map((t) => ({ ...t, label: t.label + ' (pinned)', pinned: true })));
          render();
        });
        body.querySelector('[data-context-test]').addEventListener('click', () => {
          handoffPassed = overflowSeen && pinned && summarized && total() <= interactive.window;
          render();
          if (handoffPassed) finish();
        });
        body.querySelector('[data-context-reset]').addEventListener('click', () => {
          turns = interactive.turns.map((t) => ({ ...t }));
          extrasAdded = false;
          pinned = false;
          summarized = false;
          overflowSeen = false;
          handoffPassed = false;
          render();
        });
      };
      render();
      break;
    }
    case 'miniChoice': {
      body.innerHTML = `<p class="choice-prompt">${escapeHtml(interactive.prompt)}</p>
        <div class="choice-list">${interactive.options.map((option) => `<button class="option-card" type="button" data-mini-choice="${escapeHtml(option.id)}" data-testid="mini-choice-${escapeHtml(option.id)}">${escapeHtml(option.text)}</button>`).join('')}</div>
        <div class="callout-neutral" data-mini-feedback>Choose the test that is least trustworthy.</div>`;
      body.addEventListener('click', (event) => {
        const button = event.target.closest('[data-mini-choice]');
        if (!button) return;
        const option = interactive.options.find((o) => o.id === button.dataset.miniChoice);
        const feedback = body.querySelector('[data-mini-feedback]');
        feedback.innerHTML = `<span class="result-stamp ${option.correct ? 'good' : 'bad'}">${option.correct ? 'CORRECT' : 'NOT QUITE'}</span><p>${escapeHtml(option.feedback)}</p>${option.correct ? `<p class="microcopy">${escapeHtml(interactive.explanation || '')}</p>` : ''}`;
        if (!option.correct) return;
        qsa('[data-mini-choice]', body).forEach((b) => b.classList.toggle('is-correct', b === button));
        finish();
      });
      break;
    }
    case 'archMini': {
      const seen = new Set();
      const renderOutcome = (key) => {
        const value = interactive[key];
        const constraints = interactive.constraints || {};
        const meets = value.quality >= constraints.qualityMin && value.latency <= constraints.latencyMax && value.cost <= constraints.budget;
        return `<div class="arch-result">
          <h4>${key === 'single' ? 'SINGLE AGENT' : 'ORCHESTRATOR + WORKERS'} <span class="result-stamp ${meets ? 'good' : 'bad'}">${meets ? 'MEETS LIMITS' : 'MISSES A LIMIT'}</span></h4>
          <div class="metric-line"><span>Quality</span><strong>${value.quality}</strong><span>Cost ${value.cost}</span><span>Latency ${value.latency}</span><span>Risk ${value.risk}</span></div>
          <p>${escapeHtml(value.note)}</p>
        </div>`;
      };
      body.innerHTML = `<p class="choice-prompt">${escapeHtml(interactive.task)}</p>
        <div class="arch-compare-grid">
          <button class="arch-card" type="button" data-arch-mini="single" data-testid="arch-single"><span class="arch-card-kicker">OPTION A</span><strong>Single agent</strong><span>One trace, one context. Cheaper, simpler retries.</span></button>
          <button class="arch-card" type="button" data-arch-mini="multi" data-testid="arch-multi"><span class="arch-card-kicker">OPTION B</span><strong>Orchestrator + workers</strong><span>Parallel work with a coordination/merge layer.</span></button>
        </div>
        <div class="callout-neutral" data-arch-feedback>Run both simulated options before choosing.</div>`;
      body.addEventListener('click', (event) => {
        const button = event.target.closest('[data-arch-mini]');
        if (!button) return;
        const key = button.dataset.archMini;
        seen.add(key);
        qsa('[data-arch-mini]', body).forEach((b) => b.classList.toggle('is-selected', b === button));
        body.querySelector('[data-arch-feedback]').innerHTML = renderOutcome(key) + (seen.size < 2 ? '<p class="microcopy">Now compare the other option.</p>' : '<p class="microcopy">Both are simulated. The better choice depends on the task shape and limits.</p>');
        if (seen.size === 2) finish();
      });
      break;
    }
    case 'permissionLadder': {
      const selected = new Set();
      body.innerHTML = `<p class="choice-prompt">${escapeHtml(interactive.task)}</p>
        <div class="permission-list">${interactive.permissions.map((p) => `<label class="permission-row"><input type="checkbox" data-permission="${escapeHtml(p.id)}" data-testid="permission-${escapeHtml(p.id)}"><span>${escapeHtml(p.label)}</span></label>`).join('')}</div>
        <div class="context-actions"><button class="btn btn-primary" type="button" data-permission-test data-testid="permission-test">Test scope</button></div>
        <div class="callout-neutral" data-permission-feedback>Select what the task actually needs.</div>`;
      qsa('[data-permission]', body).forEach((input) => {
        input.addEventListener('change', () => {
          if (input.checked) selected.add(input.dataset.permission);
          else selected.delete(input.dataset.permission);
          body.querySelector('[data-permission-feedback]').textContent = 'Select what the task actually needs, then test.';
        });
      });
      body.querySelector('[data-permission-test]').addEventListener('click', () => {
        const needed = new Set(interactive.permissions.filter((p) => p.needed).map((p) => p.id));
        const missing = [...needed].filter((id) => !selected.has(id));
        const extra = [...selected].filter((id) => !needed.has(id));
        const feedback = body.querySelector('[data-permission-feedback]');
        if (!missing.length && !extra.length) {
          feedback.innerHTML = `<span class="result-stamp good">MINIMUM SCOPE</span><p>${escapeHtml(interactive.success)}</p>`;
          finish();
        } else {
          feedback.innerHTML = `<span class="result-stamp bad">NOT MINIMUM</span><p>${missing.length ? 'Still missing: ' + escapeHtml(missing.join(', ')) + '. ' : ''}${extra.length ? 'Too broad: ' + escapeHtml(extra.join(', ')) + '. ' : ''}${escapeHtml(interactive.tooBroad || '')}</p>`;
        }
      });
      break;
    }
    case 'projectTimeline':
    case 'moduleMap': {
      const isMap = interactive.type === 'moduleMap';
      const items = isMap ? interactive.modules : interactive.stages;
      const visited = new Set();
      body.innerHTML = `<div class="${isMap ? 'module-map' : 'timeline-strip'}">${items.map((item) => `<button class="timeline-node" type="button" data-node="${escapeHtml(item.id)}" data-testid="node-${escapeHtml(item.id)}"><span class="node-index">${escapeHtml(items.indexOf(item) + 1)}</span><span>${escapeHtml(item.title || item.label)}</span></button>`).join('')}</div>
        <div class="callout-neutral" data-node-detail>${isMap ? 'Open all seven modules to see what each one protects.' : 'Click each lifecycle stage to see its core question and artifact.'}</div>`;
      body.addEventListener('click', (event) => {
        const button = event.target.closest('[data-node]');
        if (!button) return;
        const id = button.dataset.node;
        const item = items.find((node) => node.id === id);
        visited.add(id);
        qsa('[data-node]', body).forEach((b) => b.classList.toggle('is-selected', b === button));
        body.querySelector('[data-node-detail]').innerHTML = isMap
          ? `<h4>${escapeHtml(item.title)}</h4><p><strong>Safe core:</strong> ${escapeHtml(item.safe)}</p><p><strong>Risk to control:</strong> ${escapeHtml(item.risk)}</p>`
          : `<h4>${escapeHtml(item.label)}</h4><p><strong>Question:</strong> ${escapeHtml(item.question)}</p><p><strong>Artifact:</strong> ${escapeHtml(item.artifact)}</p>`;
        if (visited.size === items.length) finish();
      });
      break;
    }
    default:
      body.innerHTML = `<p class="callout-neutral">Interactive not available for this type.</p>`;
      finish();
  }
  return { isDone: () => done };
}
