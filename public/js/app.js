import { escapeHtml, openModal, toast, downloadText } from './dom.js';
import { logoMark, icon } from './art.js';
import {
  STORAGE_KEY, CHAPTER_IDS, SKILLS, LEVELS, ONBOARDING_STEPS, STAGE_ORDER,
  createProgress, normalizeProgress, markStageComplete, introduceSkills, applyOutcome,
  recordSkillCheck, scheduleReviews, stageCompleted, firstIncompleteStage, nextAction,
  clampFontScale, normalizeFontFamily
} from './progress.js';
import { renderHomeView, renderCardsView, renderGlossaryView, renderSourcesView, renderPortfolioView, renderSettingsView } from './library.js';
import { renderOnboardingView } from './onboarding.js';
import { renderMissionView } from './mission.js';
import { buildStageMeta } from './mission-meta.js';
import { cardCategoryLabel } from './activity-helpers.js';

let APP = null;

const DATA_FILES = {
  diagnostic: '/curriculum/diagnostic.json',
  tutorial: '/curriculum/tutorial.json',
  cards: '/curriculum/cards.json',
  glossary: '/curriculum/glossary.json',
  sources: '/curriculum/sources.json'
};

async function fetchJson(url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`无法加载 ${url}（HTTP ${response.status}）。`);
  return response.json();
}

function loadStoredProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { progress: createProgress(), warning: null };
    return { progress: normalizeProgress(JSON.parse(raw)), warning: null };
  } catch (error) {
    return { progress: createProgress(), warning: '无法读取已保存的进度，已新建本地档案。' };
  }
}

function modeLabel(mode) {
  return mode === 'deepseek' ? 'DeepSeek 模式' : mode === 'native_claude' ? '原生 Claude 模式' : '模拟模式';
}

function modeClass(mode) {
  return mode === 'deepseek' ? 'mode-deepseek' : mode === 'native_claude' ? 'mode-native' : 'mode-simulation';
}

function applyFontScale(scale) {
  const value = clampFontScale(scale);
  document.documentElement.style.setProperty('--font-scale', String(value));
  document.documentElement.dataset.fontScale = String(value);
}

function applyFontFamily(family) {
  document.documentElement.dataset.fontFamily = normalizeFontFamily(family);
}

function saveProgress(ctx) {
  try {
    ctx.progress.updatedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ctx.progress));
  } catch (error) {
    toast('无法在 localStorage 中保存进度。请前往设置导出备份。', 'bad');
  }
}

function currentHints(ctx, chapterId, stage) {
  const state = ctx.progress.chapters?.[chapterId]?.stages?.[stage] || {};
  return Math.max(0, Math.min(4, Number(state.hintsUsed ?? state.hintLevel) || 0));
}

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  const parts = raw.split('/').filter(Boolean).map((part) => {
    try { return decodeURIComponent(part); } catch { return part; }
  });
  if (!parts.length) return { page: 'home' };
  if (parts[0] === 'chapter') return { page: 'chapter', chapterId: parts[1] || '', stage: parts[2] || null };
  if (['onboarding', 'cards', 'glossary', 'sources', 'portfolio', 'settings'].includes(parts[0])) {
    return { page: parts[0] };
  }
  return { page: 'not-found' };
}

function topbar(ctx, route) {
  const active = route.page;
  const nav = [
    ['#/', '首页', 'home'],
    ['#/cards', '卡牌', 'cards'],
    ['#/glossary', '术语表', 'glossary'],
    ['#/sources', '来源', 'sources'],
    ['#/portfolio', '作品集', 'portfolio'],
    ['#/settings', '设置', 'settings']
  ];
  return `<header class="topbar">
    <a class="brand" href="#/" aria-label="AI Engineer Academy 首页">
      ${logoMark()}
      <span class="brand-text"><strong>AI Engineer <em>Academy</em></strong><small>从学徒到 AI 工程师</small></span>
    </a>
    <nav class="main-nav" aria-label="全局导航">
      ${nav.map(([href, label, id]) => `<a class="nav-link ${active === id ? 'is-active' : ''}" href="${href}" ${active === id ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
    </nav>
    <a class="mode-badge ${modeClass(ctx.progress.settings.mode)}" href="#/settings" data-testid="mode-badge" title="打开设置以切换模式">${escapeHtml(modeLabel(ctx.progress.settings.mode))}</a>
  </header>`;
}

function render() {
  if (!APP) return;
  const ctx = APP;
  const route = parseRoute();
  const view = document.getElementById('app');
  if (!view) return;
  document.body.classList.toggle('mission-mode', route.page === 'chapter');
  view.innerHTML = `${topbar(ctx, route)}<main class="view-root" id="view" tabindex="-1"></main>`;
  const mount = view.querySelector('#view');

  if (route.page === 'home') {
    renderHomeView(mount, ctx);
  } else if (route.page === 'onboarding') {
    renderOnboardingView(mount, ctx);
  } else if (route.page === 'cards') {
    renderCardsView(mount, ctx);
  } else if (route.page === 'glossary') {
    renderGlossaryView(mount, ctx);
  } else if (route.page === 'sources') {
    renderSourcesView(mount, ctx);
  } else if (route.page === 'portfolio') {
    renderPortfolioView(mount, ctx);
  } else if (route.page === 'settings') {
    renderSettingsView(mount, ctx);
  } else if (route.page === 'chapter') {
    const chapterId = route.chapterId;
    const chapter = ctx.chaptersById[chapterId];
    let stage = route.stage;
    if (chapter && (!stage || !STAGE_ORDER.includes(stage))) {
      stage = firstIncompleteStage(ctx.progress, chapterId) || 'story';
    }
    renderMissionView(mount, ctx, chapterId, stage || 'story');
    const content = mount.querySelector('#stage-content');
    if (content) content.scrollTop = 0;
  } else {
    mount.innerHTML = `<div class="locked-page"><div class="kicker">404</div><h1>此页面不在工作室中。</h1><p>链接可能有误，或章节路由格式不正确。</p><div class="action-row"><a class="btn btn-primary" href="#/">返回首页</a><a class="btn btn-quiet" href="#/onboarding">新手引导</a></div></div>`;
  }
  if (route.page !== 'chapter') window.scrollTo({ top: 0, behavior: 'auto' });
  document.title = route.page === 'chapter' && ctx.chaptersById[route.chapterId]
    ? `${ctx.chaptersById[route.chapterId].title} · AI Engineer Academy`
    : 'AI Engineer Academy — 从学徒到 AI 工程师';
}

function sourceModal(chapterId) {
  const ctx = APP;
  const chapter = ctx.chaptersById[chapterId];
  if (!chapter) return;
  const sourceMap = Object.fromEntries((ctx.sources.sources || []).map((source) => [source.id, source]));
  const refs = chapter.provenance?.refs || [];
  const body = `<div class="modal-rich source-modal">
    <p class="lead-copy">${escapeHtml(chapter.provenance?.summary || '')}</p>
    <div class="callout-neutral compact">独立教育改编作品，并非 Anthropic 官方培训产品。</div>
    ${refs.map((ref) => {
      const source = sourceMap[ref.source] || {};
      return `<article class="source-ref-card">
        <div class="source-ref-head"><div><div class="kicker">${escapeHtml(source.repo || ref.source)} · 官方来源</div><h3>${escapeHtml(ref.officialTitle)}</h3></div><span class="license-tag">${escapeHtml(source.license || ref.license || '见来源')}</span></div>
        <div class="source-path"><code>${escapeHtml(ref.path)}</code><a class="btn btn-quiet btn-small" href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">在 GitHub 打开原文 ↗</a></div>
        <dl class="source-detail-list">
          <div><dt>使用的知识点</dt><dd>${escapeHtml((ref.points || []).join(' · '))}</dd></div>
          <div><dt>官方内容</dt><dd>${escapeHtml(ref.official || '')}</dd></div>
          <div><dt>游戏改编内容</dt><dd>${escapeHtml(ref.adaptation || '')}</dd></div>
          <div><dt>我们补充的内容</dt><dd>${escapeHtml(ref.supplement || '')}</dd></div>
        </dl>
      </article>`;
    }).join('')}
    <p class="microcopy">许可证与署名说明也列在来源页面。官方工作坊材料不由 Anthropic 维护，也不构成认证。</p>
  </div>`;
  openModal({ title: `来源 · ${chapter.title}`, wide: true, testId: 'sources-modal', body });
}

function cardDetailModal(cardId) {
  const card = APP.cardsById[cardId];
  if (!card) return;
  openModal({
    title: `${card.zh} · ${card.name}`,
    testId: 'card-modal',
    body: `<div class="modal-rich card-modal">
      <div class="card-modal-head"><div class="card-art">${iconFor(card.icon)}</div><div><span class="kicker">${escapeHtml(cardCategoryLabel(card.category))}</span><p>${escapeHtml(card.definition)}</p></div></div>
      <dl class="card-fields"><div><dt>功能</dt><dd>${escapeHtml(card.function)}</dd></div><div><dt>输入</dt><dd>${escapeHtml(card.input)}</dd></div><div><dt>输出</dt><dd>${escapeHtml(card.output)}</dd></div><div><dt>局限</dt><dd>${escapeHtml(card.limitations)}</dd></div><div><dt>成本 / 复杂度</dt><dd>${escapeHtml(card.cost)}</dd></div><div><dt>使用示例</dt><dd>${escapeHtml(card.example)}</dd></div></dl>
    </div>`
  });
}

function iconFor(name) {
  return icon(name, { size: 42 });
}

function openTutor(chapterId, stage) {
  const ctx = APP;
  const chapter = ctx.chaptersById[chapterId];
  if (!chapter) return;
  const meta = buildStageMeta(chapter, stage);
  const concept = chapter.learn?.conceptIds?.map((id) => ctx.termsById[id]).find(Boolean);
  const context = `Chapter ${chapter.number}: ${chapter.title}. Stage: ${meta.stageLabel}. Objective: ${meta.objective}. Focus term: ${concept?.term || chapter.mechanism}. Scenario: ${chapter.story.premise}.`;
  const mode = ctx.progress.settings.mode;
  const deepseekAvailable = Boolean(ctx.status.modes?.deepseek);
  const opener = localTutorQuestion(chapter, stage, concept);
  const body = `<div class="tutor-dialog">
    <div class="tutor-mode-line"><span class="mode-badge ${modeClass(mode)}">${escapeHtml(modeLabel(mode))}</span><span>一次只问一个主要问题。AI 导师不能替代亲自运行实验。</span></div>
    <div class="tutor-log" data-tutor-log aria-live="polite"></div>
    <label class="field"><span>给导师的消息</span><textarea rows="3" data-tutor-input data-testid="tutor-input" placeholder="描述你尝试过什么，或哪里让你困惑……"></textarea></label>
    <div class="tutor-local-row">
      <button class="btn btn-primary" type="button" data-tutor-local data-testid="tutor-ask-simulation">询问模拟导师</button>
      <span class="microcopy">离线脚本 · 不调用 API。</span>
    </div>
    <div class="tutor-deepseek-box ${mode === 'deepseek' ? '' : 'is-hidden'}">
      <div class="section-kicker">DeepSeek 模式 · 可选付费 API</div>
      ${deepseekAvailable
        ? `<label class="option-row tutor-consent"><input type="checkbox" data-tutor-consent data-testid="tutor-consent"><span>我了解这会通过本地服务器把我的消息发送到 DeepSeek 的 API，并可能消耗付费 Token。</span></label>
           <button class="btn btn-dark" type="button" data-tutor-deepseek data-testid="tutor-ask-deepseek" disabled>询问 DeepSeek（单次请求）</button>`
        : `<div class="callout-warn compact">本地服务器未配置 DEEPSEEK_API_KEY。请将其添加到 .env 并重启服务器，再使用 DeepSeek 模式。</div>`}
    </div>
    ${mode === 'native_claude' ? '<div class="callout-neutral compact">原生 Claude 模式：本应用不代理 Anthropic。请在游戏之外使用原始实验。本地苏格拉底式引导仍然可用。</div>' : ''}
    <p class="microcopy">DeepSeek 无法替代 Claude Agent SDK 或 Claude Managed Agents。这些原始实验保留各自的要求，不在此应用中执行。</p>
  </div>`;
  openModal({
    title: `AI 导师 · ${chapter.title}`,
    wide: true,
    testId: 'tutor-modal',
    body,
    onMount: (panel) => {
      const log = panel.querySelector('[data-tutor-log]');
      const input = panel.querySelector('[data-tutor-input]');
      const localButton = panel.querySelector('[data-tutor-local]');
      const deepseekButton = panel.querySelector('[data-tutor-deepseek]');
      const consent = panel.querySelector('[data-tutor-consent]');
      let busy = false;
      let turn = 0;
      const add = (role, text, badge = '') => {
        const el = document.createElement('div');
        el.className = `tutor-message ${role}`;
        el.innerHTML = `<span class="tutor-role">${escapeHtml(badge || (role === 'user' ? '你' : role === 'system' ? '系统' : '模拟导师'))}</span><p>${escapeHtml(text)}</p>`;
        log.appendChild(el);
        log.scrollTop = log.scrollHeight;
      };
      add('tutor', opener);
      localButton.addEventListener('click', () => {
        const message = input.value.trim();
        if (!message) {
          add('system', '请先写一条简短消息——例如你尝试过什么，或卡在哪里。');
          return;
        }
        turn += 1;
        add('user', message, '你');
        add('tutor', localTutorQuestion(chapter, stage, concept, message, turn));
        input.value = '';
      });
      if (consent && deepseekButton) {
        consent.addEventListener('change', () => { deepseekButton.disabled = !consent.checked || busy; });
        deepseekButton.addEventListener('click', async () => {
          const message = input.value.trim();
          if (!message) {
            add('system', '请先写一条简短消息。导师不会发送空请求。');
            return;
          }
          if (!consent.checked) return;
          busy = true;
          deepseekButton.disabled = true;
          add('user', message, '你');
          add('system', '正在通过本地服务器向 DeepSeek 发送一次请求。等待响应……', 'DEEPSEEK');
          try {
            const response = await fetch('/api/tutor', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ mode: 'deepseek', intent: 'tutor', message, context })
            });
            let data;
            try { data = await response.json(); } catch { throw new Error('服务器返回的内容不是 JSON。'); }
            if (!response.ok || !data.ok) throw new Error(data.message || data.error || `HTTP ${response.status}`);
            add('tutor', data.text, `DEEPSEEK · 实时 API${data.model ? ' · ' + data.model : ''}`);
            input.value = '';
          } catch (error) {
            add('system', `DeepSeek 请求失败：${error.message}。没有编造答案。模拟导师仍然可用。`, 'DEEPSEEK');
          } finally {
            busy = false;
            if (consent && deepseekButton) deepseekButton.disabled = !consent.checked;
          }
        });
      }
    }
  });
}

function localTutorQuestion(chapter, stage, concept, message = '', turn = 0) {
  const focus = concept ? `${concept.term}（${concept.zh}）` : chapter.mechanism;
  if (!message) {
    const intros = {
      story: `先别急着设计方案。当前客户描述的失败现象里，你认为哪一条事实最适合拿来当作问题的起点？`,
      learn: `先看 ${focus}：在进入练习之前，你认为它最关键的限制是什么？`,
      practice: `从练习的第一步开始：在动手前，你认为哪一个输入或约束最容易被忽略？`,
      challenge: `挑战是一个新场景。先问自己：它和练习的哪一个假设不同？`,
      lab: `先不要改参数。这次实验里，哪一条验证标准最能证明模拟真的按预期工作？`,
      review: `回看这章：你现在能用例子解释 ${focus}，还是只能重复术语？`
    };
    return intros[stage] || `先看 ${focus}：你认为哪一个可观察的结果能证明你理解了它？`;
  }
  if (/答案|answer|直接告诉|solution|which is correct/i.test(message)) {
    return `先不直接给答案。回到当前证据：在 ${focus} 上，你观察到的第一个可验证现象是什么？`;
  }
  if (/不懂|confused|错了|wrong|不知道|not sure/i.test(message)) {
    return `没关系，我们缩小范围。只取第一个输入，它必须先满足什么条件，后面的步骤才能安全进行？`;
  }
  if (/因为|所以|我想|我认为|because|i think/i.test(message)) {
    return `你把理由说出来了。现在找一个反例：什么情况下这个判断会失效？`;
  }
  return `把这句话变成一个预测：如果改变 ${focus} 的一个条件，你预计输出会先发生什么变化？`;
}

function completeStoryStage(chapter) {
  const ctx = APP;
  markStageComplete(ctx.progress, chapter.id, 'story', { summary: chapter.story.premise }, Date.now());
  ctx.save();
  render();
}

function completeLearnStage(chapter) {
  const ctx = APP;
  introduceSkills(ctx.progress, chapter.skills);
  markStageComplete(ctx.progress, chapter.id, 'learn', { summary: (chapter.learnOutcomes || []).join(' · ') }, Date.now());
  ctx.save();
  render();
}

function completeTaskStage({ chapterId, stage, task, score, artifact, summary, attempts }) {
  const ctx = APP;
  const hintLevel = currentHints(ctx, chapterId, stage);
  applyOutcome(ctx.progress, {
    chapterId,
    stage,
    task,
    score: Math.round(Number(score) || 0),
    hintLevel,
    attempts: Math.max(1, Number(attempts) || 1),
    passed: true,
    artifact,
    summary
  }, Date.now());
  ctx.ui.replay = null;
  ctx.save();
  render();
}

function completeLabStage(chapter, { params, response }) {
  const ctx = APP;
  const hintLevel = currentHints(ctx, chapter.id, 'lab');
  const artifact = {
    type: 'lab-run',
    labId: chapter.lab.id,
    title: chapter.lab.title,
    scenario: chapter.lab.title,
    params,
    result: response.result,
    executedAt: response.executedAt,
    simulated: true,
    summary: `本地模拟已完成：${chapter.lab.title}。`
  };
  applyOutcome(ctx.progress, {
    chapterId: chapter.id,
    stage: 'lab',
    task: { skills: chapter.skills || [] },
    score: 100,
    hintLevel,
    attempts: 1,
    passed: true,
    artifact,
    summary: `已运行本地模拟：${chapter.lab.title}。`
  }, Date.now());
  ctx.ui.replay = null;
  ctx.save();
  render();
}

function completeReviewStage(chapter, { score, correct, total, answers }) {
  const ctx = APP;
  const now = Date.now();
  const hintLevel = currentHints(ctx, chapter.id, 'review');
  const maxHints = ['practice', 'challenge', 'lab', 'review']
    .reduce((max, stage) => Math.max(max, currentHints(ctx, chapter.id, stage)), 0);
  const stageScores = ['practice', 'challenge', 'lab']
    .map((stage) => ctx.progress.chapters?.[chapter.id]?.stages?.[stage]?.score)
    .filter((value) => Number.isFinite(Number(value)));
  const weakEvidence = maxHints > 0 || stageScores.some((value) => Number(value) < 80);
  for (const skillId of chapter.skills || []) {
    recordSkillCheck(ctx.progress, skillId, {
      id: `review-${chapter.id}-${skillId}-${now}`,
      stage: 'review',
      score,
      hintLevel,
      attempts: 1,
      passScore: 60,
      at: now
    });
  }
  scheduleReviews(ctx.progress, chapter, score, now, { hintLevel: maxHints, weakEvidence });
  ctx.progress.artifacts[`${chapter.id}-review`] = {
    type: 'review-summary',
    scenario: chapter.title,
    score,
    correct,
    total,
    answers,
    summary: `知识检查 ${correct}/${total}（${score}%）。`,
    createdAt: now
  };
  markStageComplete(ctx.progress, chapter.id, 'review', {
    score,
    hintLevel,
    attempts: 1,
    summary: `知识检查 ${correct}/${total}（${score}%）。`
  }, now);
  ctx.ui.replay = null;
  ctx.save();
  render();
}

function resetProgress() {
  const ctx = APP;
  ctx.progress = createProgress(Date.now());
  applyFontScale(ctx.progress.settings.fontScale);
  applyFontFamily(ctx.progress.settings.fontFamily);
  ctx.ui = { replay: null, assessmentResult: null };
  saveProgress(ctx);
  const modalRoot = document.getElementById('modal-root');
  if (modalRoot) modalRoot.innerHTML = '';
  if (location.hash === '#/onboarding') render();
  else location.hash = '#/onboarding';
}

function downloadPythonPrototype() {
  fetch('/labs/ch09/simulate.py', { cache: 'no-store' })
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    })
    .then((text) => {
      downloadText('afterschool_ai_os_simulation.py', text, 'text/x-python;charset=utf-8');
      toast('已下载本地 Python 模拟原型。');
    })
    .catch((error) => toast(`无法下载 Python 原型：${error.message}`, 'bad'));
}

async function refreshStatus() {
  const ctx = APP;
  try {
    const response = await fetch('/api/status', { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    ctx.status = data;
    render();
    toast(`服务器状态已刷新：DeepSeek ${data.modes?.deepseek ? '已配置' : '未配置'}。`);
  } catch (error) {
    toast(`无法读取服务器状态：${error.message}`, 'bad');
  }
}

function setMode(mode) {
  const ctx = APP;
  if (!['simulation', 'deepseek', 'native_claude'].includes(mode)) return;
  if (mode === 'deepseek' && !ctx.status.modes?.deepseek) {
    toast('DeepSeek 模式需要在 .env 中配置 DEEPSEEK_API_KEY，然后重启本地服务器。', 'bad');
    return;
  }
  ctx.progress.settings.mode = mode;
  ctx.save();
  render();
  toast(mode === 'simulation'
    ? '模拟模式已启用。不会调用任何外部 API。'
    : mode === 'deepseek'
      ? 'DeepSeek 模式已启用。在你于导师中明确确认之前，不会发起付费调用。'
      : '原生 Claude 模式已启用（用于引导）。本应用仍不会代理 Anthropic 调用。');
}

function setFontScale(scale) {
  const ctx = APP;
  const value = clampFontScale(scale);
  ctx.progress.settings.fontScale = value;
  ctx.save();
  applyFontScale(value);
  return value;
}

function setFontFamily(family) {
  const ctx = APP;
  const value = normalizeFontFamily(family);
  ctx.progress.settings.fontFamily = value;
  ctx.save();
  applyFontFamily(value);
  return value;
}

function createAppContext(data, progress) {
  const ctx = {
    progress,
    status: data.status,
    chapters: data.chapters,
    chaptersById: Object.fromEntries(data.chapters.map((chapter) => [chapter.id, chapter])),
    cards: data.cards.cards,
    cardsById: Object.fromEntries(data.cards.cards.map((card) => [card.id, card])),
    cardCategories: data.cards.categories,
    glossary: data.glossary.terms,
    termsById: Object.fromEntries(data.glossary.terms.map((term) => [term.id, term])),
    diagnostic: data.diagnostic,
    tutorial: data.tutorial,
    sources: data.sources,
    skillsById: Object.fromEntries(SKILLS.map((skill) => [skill.id, skill])),
    ui: { replay: null, assessmentResult: null },
    currentChapterId: null,
    currentStage: null
  };
  ctx.modeLabel = () => modeLabel(ctx.progress.settings.mode);
  ctx.save = () => saveProgress(ctx);
  ctx.rerender = () => render();
  ctx.navigate = (hash) => {
    if (location.hash === hash) render();
    else location.hash = hash;
  };
  ctx.openCardLibrary = () => ctx.navigate('#/cards');
  ctx.openCardDetail = cardDetailModal;
  ctx.openSources = sourceModal;
  ctx.openTutor = openTutor;
  ctx.completeStoryStage = completeStoryStage;
  ctx.completeLearnStage = completeLearnStage;
  ctx.completeTaskStage = completeTaskStage;
  ctx.completeLabStage = completeLabStage;
  ctx.completeReviewStage = completeReviewStage;
  ctx.refreshStatus = refreshStatus;
  ctx.setMode = setMode;
  ctx.setFontScale = setFontScale;
  ctx.setFontFamily = setFontFamily;
  ctx.resetProgress = resetProgress;
  ctx.downloadPythonPrototype = downloadPythonPrototype;
  return ctx;
}

async function boot() {
  const app = document.getElementById('app');
  app.innerHTML = `<div class="boot-screen"><div class="kicker">AI ENGINEER ACADEMY</div><h1>正在打开工作室……</h1><p>正在加载本地课程并检查可用模式。</p></div>`;
  let storedWarning = null;
  try {
    const statusPromise = fetchJson('/api/status').catch(() => ({
      modes: { simulation: true, deepseek: false, nativeClaude: false },
      note: '本地状态端点不可用。当前显示仅模拟模式的默认配置。'
    }));
    const [status, diagnostic, tutorial, cards, glossary, sources, ...chapters] = await Promise.all([
      statusPromise,
      fetchJson(DATA_FILES.diagnostic),
      fetchJson(DATA_FILES.tutorial),
      fetchJson(DATA_FILES.cards),
      fetchJson(DATA_FILES.glossary),
      fetchJson(DATA_FILES.sources),
      ...CHAPTER_IDS.map((id) => fetchJson(`/curriculum/chapters/${id}.json`))
    ]);
    const loaded = loadStoredProgress();
    storedWarning = loaded.warning;
    APP = createAppContext({ status, diagnostic, tutorial, cards, glossary, sources, chapters }, loaded.progress);
    applyFontScale(APP.progress.settings.fontScale);
    applyFontFamily(APP.progress.settings.fontFamily);
    if (!APP.initialized) {
      APP.initialized = true;
      window.addEventListener('hashchange', () => {
        const modal = document.getElementById('modal-root');
        if (modal) modal.innerHTML = '';
        render();
      });
    }
    if (!location.hash) {
      const initialHash = APP.progress.onboarding.step === 'welcome' ? '#/onboarding' : '#/';
      window.history.replaceState(null, '', initialHash);
    }
    render();
    if (storedWarning) toast(storedWarning, 'bad');
  } catch (error) {
    app.innerHTML = `<div class="locked-page"><div class="kicker">启动错误</div><h1>工作室无法加载。</h1><p>${escapeHtml(error.message)}</p><p>请使用 <code>./scripts/start.sh</code> 启动本地服务器，打开终端打印的 127.0.0.1 地址，并确认课程文件齐全。</p><div class="action-row"><button class="btn btn-primary" type="button" data-retry-boot>重试</button></div></div>`;
    const retry = app.querySelector('[data-retry-boot]');
    if (retry) retry.addEventListener('click', () => location.reload());
  }
}

if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
else boot();
