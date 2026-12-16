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
      if (!Number.isFinite(value)) throw new Error(`${param.label}必须是数字。`);
      if (param.min !== undefined && value < param.min) throw new Error(`${param.label}不能小于 ${param.min}。`);
      if (param.max !== undefined && value > param.max) throw new Error(`${param.label}不能大于 ${param.max}。`);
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
      <div class="section-kicker">真实实验 · ${escapeHtml(lab.title)}</div>
      <h2>${escapeHtml(lab.title)}</h2>
      <p class="lead-copy">${escapeHtml(lab.objective)}</p>
      <div class="lab-badges">
        <span class="mode-badge mode-simulation">本地模拟</span>
        <span class="tag tag-required">无需付费 API</span>
        <span class="tag">${mode === 'simulation' ? '模拟模式' : mode === 'deepseek' ? 'DeepSeek 模式已启用（本实验不调用 API）' : '原生 Claude 模式已启用（原始实验在应用之外进行）'}</span>
      </div>
      ${replaying ? '<div class="callout-neutral compact">重玩模式：本阶段已完成。新的运行可以改进你的证据。</div>' : ''}
    </div>

    <section class="lab-source-card">
      <div>
        <div class="section-kicker">官方来源</div>
        <h3>${escapeHtml(reference.originalTitle || lab.title)}</h3>
        <p class="microcopy">${escapeHtml(String(reference.source || '').toUpperCase())} · ${escapeHtml(reference.license || '')}</p>
        <code>${escapeHtml(lab.codePath || reference.path || '')}</code>
      </div>
      <a class="btn btn-dark" href="${escapeHtml(reference.url || '#')}" target="_blank" rel="noopener noreferrer" data-testid="lab-source-link">打开 GitHub 来源</a>
    </section>

    <div class="lab-doc-grid">
      <section class="lab-doc">
        <h3>要求</h3>
        <ul>${(lab.requirements || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
      </section>
      <section class="lab-doc">
        <h3>代码做了什么</h3>
        ${(lab.keyCode || []).map((item) => `<div class="code-explain"><strong>${escapeHtml(item.label)}</strong><pre class="code-block">${escapeHtml(item.code)}</pre><p>${escapeHtml(item.note || '')}</p></div>`).join('')}
      </section>
      <section class="lab-doc">
        <h3>可修改参数</h3>
        <ul>${(lab.modifiableParams || []).map((p) => `<li><code>${escapeHtml(p.name)}</code> — ${escapeHtml(p.change)}</li>`).join('')}</ul>
      </section>
      <section class="lab-doc">
        <h3>预期输出</h3>
        <ul>${(lab.expectedOutput || []).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
        <h3>验证标准</h3>
        <ul>${(lab.validation || []).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
      </section>
      <section class="lab-doc">
        <h3>常见错误 → 修复方法</h3>
        <ul>${(lab.commonErrors || []).map((error) => `<li><strong>${escapeHtml(error.error)}</strong><br>${escapeHtml(error.fix)}</li>`).join('')}</ul>
      </section>
      <section class="lab-doc lab-native">
        <div class="section-kicker">原生边界</div>
        <h3>${escapeHtml(lab.native?.title || '原始 Anthropic 实验')}</h3>
        <p class="callout-warn compact">本应用不会运行该实验。此页面不会向 Anthropic 发起请求。</p>
        <p>${escapeHtml(lab.native?.boundary || '')}</p>
        <details>
          <summary>原始要求与命令</summary>
          <ul>${(lab.native?.requires || []).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
          <pre class="code-block">${escapeHtml(lab.native?.command || '')}</pre>
          ${(lab.native?.notPortable || []).length ? `<p><strong>无法迁移到 DeepSeek：</strong></p><ul>${lab.native.notPortable.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>` : ''}
        </details>
      </section>
    </div>

    <section class="lab-runner">
      <div class="section-kicker">${escapeHtml(lab.simulation?.label || '本地模拟')}</div>
      <h3>运行模拟</h3>
      <p>${escapeHtml(lab.simulation?.description || '')}</p>
      <form class="lab-form" data-lab-form>
        ${(lab.simulation?.params || []).map(fieldForParam).join('')}
      </form>
      <div class="action-row">
        <button class="btn btn-primary btn-big" type="button" data-lab-run data-testid="lab-run">运行模拟</button>
        <span class="microcopy">下方输出是本地 Python 进程的真实响应。它被标记为模拟数据，并非模型 API 的结果。</span>
      </div>
      <div class="task-feedback" data-lab-feedback role="status" aria-live="polite"></div>
      <div class="lab-result-box" data-lab-result hidden>
        <div class="section-kicker">实际本地运行输出</div>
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
    runButton.textContent = '正在运行本地 Python…';
    feedback.innerHTML = '<div class="callout-neutral">正在运行本地模拟进程。不会调用外部 API。</div>';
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
        throw new Error('本地实验返回了非 JSON 响应。');
      }
      if (!response.ok || !data.ok) {
        feedback.innerHTML = `<div class="callout-warn"><strong>本地模拟未能完成。</strong><p>${escapeHtml(data.error || '未知的实验错误')}${data.stderr ? '</p><pre class="code-block">' + escapeHtml(String(data.stderr).slice(0, 1000)) + '</pre><p>' : ''}</p></div>`;
        runButton.disabled = false;
        runButton.textContent = '运行模拟';
        return;
      }
      resultBox.hidden = false;
      resultMeta.innerHTML = `<span class="result-stamp good">本地运行</span><span class="sim-pill">模拟数据</span><span>${escapeHtml(new Date(data.executedAt).toLocaleString())}</span><span>Python 退出状态 ${escapeHtml(data.result?.ok ? '成功' : '失败')}</span>`;
      resultJson.textContent = JSON.stringify(data.result, null, 2);
      if (data.result?.ok) {
        feedback.innerHTML = `<div class="callout-success"><strong>模拟已验证。</strong><p>${escapeHtml(lab.validation?.[0] || '验证检查已通过。')}</p></div>`;
        ctx.completeLabStage(chapter, { params, response: data });
      } else {
        feedback.innerHTML = `<div class="callout-warn"><strong>模拟已运行，但检查未通过。</strong><p>读取 JSON 中失败的字段，并调整参数。这是真实的本地输出，而不是 API 错误。</p></div>`;
        runButton.disabled = false;
        runButton.textContent = '运行模拟';
      }
    } catch (error) {
      feedback.innerHTML = `<div class="callout-warn"><strong>本地实验服务器不可用。</strong><p>${escapeHtml(error.message)} 请用 <code>./scripts/start.sh</code> 启动项目后重试。</p></div>`;
      runButton.disabled = false;
      runButton.textContent = '运行模拟';
    }
  });
}
