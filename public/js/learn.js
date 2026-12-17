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
    announceDone(container, '探索完成，现在可以完成本学习阶段。');
    onDone();
  };
  container.innerHTML = '';
  const header = document.createElement('div');
  header.className = 'interactive-head';
  header.innerHTML = `<div class="section-kicker">互动演示</div><h3>${escapeHtml(interactive.title || '探索')}</h3><p class="microcopy">${escapeHtml(interactive.instruction || '')}</p>`;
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
      <div class="xray-detail callout-neutral" data-xray-detail>点击一个部分，查看它的作用。</div>`;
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
            <span class="status-tag">步骤 ${Math.min(index + 1, steps.length)} / ${steps.length}</span>
            <button class="btn btn-primary" type="button" data-loop-next data-testid="loop-step" ${index >= steps.length - 1 ? 'disabled' : ''}>推进一步</button>
            <button class="btn btn-quiet" type="button" data-loop-reset data-testid="loop-reset">重置</button>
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
          <div class="sim-note"><strong>模拟基准</strong> · 虚构档案，并非真实模型数据。</div>
          <div class="market-rows">${interactive.profiles.map((p) => {
            const meets = p.quality >= task.qualityNeed && p.latency <= task.latencyLimit && p.cost <= task.budget;
            return `<article class="market-row ${meets ? 'meets' : 'misses'}">
              <div class="market-name"><strong>${escapeHtml(p.name)}</strong><span>${escapeHtml(p.blurb)}</span></div>
              <div class="metric-row"><span>质量 ${p.quality}</span>${bar(p.quality, 100, 'bar-teal')}</div>
              <div class="metric-row"><span>成本 ${p.cost}</span>${bar(p.cost, 200, 'bar-rust')}</div>
              <div class="metric-row"><span>延迟 ${p.latency} 秒</span>${bar(p.latency, 6, 'bar-gold')}</div>
              <div class="metric-row"><span>上下文 ${p.context}</span></div>
              <span class="result-stamp ${meets ? 'good' : 'bad'}">${meets ? '符合任务限制' : '超出某项限制'}</span>
            </article>`;
          }).join('')}</div>
          <p class="microcopy">任务目标：质量 ≥ ${task.qualityNeed}，延迟 ≤ ${task.latencyLimit} 秒，成本 ≤ ${task.budget}（每 1,000 个任务）。</p>`;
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
          <div class="schema-result callout-neutral" data-schema-result>选择一个示例请求，查看验证结果。</div>
        </div>
      </div>`;
      body.addEventListener('click', (event) => {
        const button = event.target.closest('[data-schema-sample]');
        if (!button) return;
        const sample = interactive.samples.find((s) => s.id === button.dataset.schemaSample);
        seen.add(sample.id);
        body.querySelector('[data-schema-result]').innerHTML = `<div class="mini-code">${escapeHtml(JSON.stringify(sample.args, null, 2))}</div><span class="result-stamp ${sample.valid ? 'good' : 'bad'}">${sample.valid ? '有效' : '已拒绝'}</span><p>${escapeHtml(sample.reason)}</p>`;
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
            <div class="context-labels"><strong>${used} / ${interactive.window} Token</strong><span>${overflow ? '溢出 — 较早的上下文可能被丢弃' : '在此教学窗口内'}</span></div>
            <div class="context-track" role="img" aria-label="${used} / ${interactive.window} Token"><span style="width:${Math.min(100, percent)}%"></span></div>
          </div>
          <div class="context-turns">${turns.map((turn) => `<div class="turn-chip ${pinned && turn.critical ? 'is-pinned' : ''}"><span>${escapeHtml(turn.label)}</span><em>${turn.tokens}t</em>${pinned && turn.critical ? '<b>已固定</b>' : ''}</div>`).join('')}</div>
          <div class="context-actions">
            <button class="btn btn-quiet" type="button" data-context-add data-testid="context-add" ${extrasAdded ? 'disabled' : ''}>添加两轮对话</button>
            <button class="btn btn-quiet" type="button" data-context-pin data-testid="context-pin" ${pinned ? 'disabled' : ''}>固定关键事实</button>
            <button class="btn btn-quiet" type="button" data-context-summarize data-testid="context-summarize" ${summarized ? 'disabled' : ''}>总结较早轮次</button>
            <button class="btn btn-primary" type="button" data-context-test data-testid="context-test">运行交接测试</button>
            <button class="btn btn-quiet" type="button" data-context-reset data-testid="context-reset">重置</button>
          </div>
          <div class="callout-neutral" data-context-result>${handoffPassed ? '<span class="result-stamp good">交接通过</span><p>被固定的事实经过总结后仍然保留，剩余上下文仍在窗口之内。</p>' : '先制造一次溢出，保留关键事实，然后再总结。'}</div>`;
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
          turns = [{ id: 'summary', label: '较早轮次的总结（标识符已固定）' + (pinned ? ' · 关键事实已保留' : ''), tokens: interactive.summaryTokens, critical: false, summary: true }];
          if (pinned) turns = turns.concat(critical.map((t) => ({ ...t, label: t.label + '（已固定）', pinned: true })));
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
        <div class="callout-neutral" data-mini-feedback>选出最不可信的测试。</div>`;
      body.addEventListener('click', (event) => {
        const button = event.target.closest('[data-mini-choice]');
        if (!button) return;
        const option = interactive.options.find((o) => o.id === button.dataset.miniChoice);
        const feedback = body.querySelector('[data-mini-feedback]');
        feedback.innerHTML = `<span class="result-stamp ${option.correct ? 'good' : 'bad'}">${option.correct ? '正确' : '不太对'}</span><p>${escapeHtml(option.feedback)}</p>${option.correct ? `<p class="microcopy">${escapeHtml(interactive.explanation || '')}</p>` : ''}`;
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
          <h4>${key === 'single' ? '单个 Agent' : "编排器 + 执行 Agent"} <span class="result-stamp ${meets ? 'good' : 'bad'}">${meets ? '符合限制' : '超出某项限制'}</span></h4>
          <div class="metric-line"><span>质量</span><strong>${value.quality}</strong><span>成本 ${value.cost}</span><span>延迟 ${value.latency}</span><span>风险 ${value.risk}</span></div>
          <p>${escapeHtml(value.note)}</p>
        </div>`;
      };
      body.innerHTML = `<p class="choice-prompt">${escapeHtml(interactive.task)}</p>
        <div class="arch-compare-grid">
          <button class="arch-card" type="button" data-arch-mini="single" data-testid="arch-single"><span class="arch-card-kicker">选项 A</span><strong>单个 Agent</strong><span>一条执行轨迹、一个上下文。更便宜，重试更简单。</span></button>
          <button class="arch-card" type="button" data-arch-mini="multi" data-testid="arch-multi"><span class="arch-card-kicker">选项 B</span><strong>编排器 + 执行 Agent</strong><span>并行工作，并带有协调/合并层。</span></button>
        </div>
        <div class="callout-neutral" data-arch-feedback>请先分别运行两种方案的模拟实验，再做出选择。</div>`;
      body.addEventListener('click', (event) => {
        const button = event.target.closest('[data-arch-mini]');
        if (!button) return;
        const key = button.dataset.archMini;
        seen.add(key);
        qsa('[data-arch-mini]', body).forEach((b) => b.classList.toggle('is-selected', b === button));
        body.querySelector('[data-arch-feedback]').innerHTML = renderOutcome(key) + (seen.size < 2 ? '<p class="microcopy">现在对比另一个选项。</p>' : "<p class=\"microcopy\">两者都是模拟结果。更好的选择取决于任务类型与限制。</p>");
        if (seen.size === 2) finish();
      });
      break;
    }
    case 'permissionLadder': {
      const selected = new Set();
      body.innerHTML = `<p class="choice-prompt">${escapeHtml(interactive.task)}</p>
        <div class="permission-list">${interactive.permissions.map((p) => `<label class="permission-row"><input type="checkbox" data-permission="${escapeHtml(p.id)}" data-testid="permission-${escapeHtml(p.id)}"><span>${escapeHtml(p.label)}</span></label>`).join('')}</div>
        <div class="context-actions"><button class="btn btn-primary" type="button" data-permission-test data-testid="permission-test">测试权限范围</button></div>
        <div class="callout-neutral" data-permission-feedback>选择任务真正需要的权限。</div>`;
      qsa('[data-permission]', body).forEach((input) => {
        input.addEventListener('change', () => {
          if (input.checked) selected.add(input.dataset.permission);
          else selected.delete(input.dataset.permission);
          body.querySelector('[data-permission-feedback]').textContent = '选择任务真正需要的权限，然后测试。';
        });
      });
      body.querySelector('[data-permission-test]').addEventListener('click', () => {
        const needed = new Set(interactive.permissions.filter((p) => p.needed).map((p) => p.id));
        const missing = [...needed].filter((id) => !selected.has(id));
        const extra = [...selected].filter((id) => !needed.has(id));
        const feedback = body.querySelector('[data-permission-feedback]');
        if (!missing.length && !extra.length) {
          feedback.innerHTML = `<span class="result-stamp good">最小权限范围</span><p>${escapeHtml(interactive.success)}</p>`;
          finish();
        } else {
          feedback.innerHTML = `<span class="result-stamp bad">不是最小范围</span><p>${missing.length ? '仍缺少：' + escapeHtml(missing.join(', ')) + '。 ' : ''}${extra.length ? '范围过宽：' + escapeHtml(extra.join(', ')) + '。 ' : ''}${escapeHtml(interactive.tooBroad || '')}</p>`;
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
        <div class="callout-neutral" data-node-detail>${isMap ? '打开全部七个模块，查看每个模块保护什么。' : '点击每个生命周期阶段，查看它的核心问题与产出物。'}</div>`;
      body.addEventListener('click', (event) => {
        const button = event.target.closest('[data-node]');
        if (!button) return;
        const id = button.dataset.node;
        const item = items.find((node) => node.id === id);
        visited.add(id);
        qsa('[data-node]', body).forEach((b) => b.classList.toggle('is-selected', b === button));
        body.querySelector('[data-node-detail]').innerHTML = isMap
          ? `<h4>${escapeHtml(item.title)}</h4><p><strong>安全核心：</strong> ${escapeHtml(item.safe)}</p><p><strong>需要控制的风险：</strong> ${escapeHtml(item.risk)}</p>`
          : `<h4>${escapeHtml(item.label)}</h4><p><strong>问题：</strong> ${escapeHtml(item.question)}</p><p><strong>产出物：</strong> ${escapeHtml(item.artifact)}</p>`;
        if (visited.size === items.length) finish();
      });
      break;
    }
    default:
      body.innerHTML = `<p class="callout-neutral">此类型暂不支持互动演示。</p>`;
      finish();
  }
  return { isDone: () => done };
}
