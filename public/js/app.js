import { escapeHtml, openModal, toast, downloadText } from './dom.js';
import { logoMark, icon } from './art.js';
import {
  STORAGE_KEY, CHAPTER_IDS, SKILLS, LEVELS, ONBOARDING_STEPS, STAGE_ORDER,
  createProgress, normalizeProgress, markStageComplete, introduceSkills, applyOutcome,
  recordSkillCheck, scheduleReviews, stageCompleted, firstIncompleteStage, nextAction
} from './progress.js';
import { renderHomeView, renderCardsView, renderGlossaryView, renderSourcesView, renderPortfolioView, renderSettingsView } from './library.js';
import { renderOnboardingView } from './onboarding.js';
import { renderMissionView } from './mission.js';
import { buildStageMeta } from './mission-meta.js';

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
  if (!response.ok) throw new Error(`Could not load ${url} (HTTP ${response.status}).`);
  return response.json();
}

function loadStoredProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { progress: createProgress(), warning: null };
    return { progress: normalizeProgress(JSON.parse(raw)), warning: null };
  } catch (error) {
    return { progress: createProgress(), warning: 'Saved progress could not be read. Started a new local profile.' };
  }
}

function modeLabel(mode) {
  return mode === 'deepseek' ? 'DeepSeek Mode' : mode === 'native_claude' ? 'Native Claude Mode' : 'Simulation Mode';
}

function modeClass(mode) {
  return mode === 'deepseek' ? 'mode-deepseek' : mode === 'native_claude' ? 'mode-native' : 'mode-simulation';
}

function saveProgress(ctx) {
  try {
    ctx.progress.updatedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ctx.progress));
  } catch (error) {
    toast('Could not save progress in localStorage. Export a backup from Settings.', 'bad');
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
    ['#/', 'Home', 'home'],
    ['#/cards', 'Cards', 'cards'],
    ['#/glossary', 'Glossary', 'glossary'],
    ['#/sources', 'Sources', 'sources'],
    ['#/portfolio', 'Portfolio', 'portfolio'],
    ['#/settings', 'Settings', 'settings']
  ];
  return `<header class="topbar">
    <a class="brand" href="#/" aria-label="AI Engineer Academy home">
      ${logoMark()}
      <span class="brand-text"><strong>AI Engineer <em>Academy</em></strong><small>From Apprentice to AI Engineer</small></span>
    </a>
    <nav class="main-nav" aria-label="Global navigation">
      ${nav.map(([href, label, id]) => `<a class="nav-link ${active === id ? 'is-active' : ''}" href="${href}" ${active === id ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
    </nav>
    <a class="mode-badge ${modeClass(ctx.progress.settings.mode)}" href="#/settings" data-testid="mode-badge" title="Open settings to switch mode">${escapeHtml(modeLabel(ctx.progress.settings.mode))}</a>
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
    mount.innerHTML = `<div class="locked-page"><div class="kicker">404</div><h1>This page is not in the studio.</h1><p>The link may be wrong or the chapter route may be malformed.</p><div class="action-row"><a class="btn btn-primary" href="#/">Back Home</a><a class="btn btn-quiet" href="#/onboarding">Onboarding</a></div></div>`;
  }
  if (route.page !== 'chapter') window.scrollTo({ top: 0, behavior: 'auto' });
  document.title = route.page === 'chapter' && ctx.chaptersById[route.chapterId]
    ? `${ctx.chaptersById[route.chapterId].title} · AI Engineer Academy`
    : 'AI Engineer Academy — From Apprentice to AI Engineer';
}

function sourceModal(chapterId) {
  const ctx = APP;
  const chapter = ctx.chaptersById[chapterId];
  if (!chapter) return;
  const sourceMap = Object.fromEntries((ctx.sources.sources || []).map((source) => [source.id, source]));
  const refs = chapter.provenance?.refs || [];
  const body = `<div class="modal-rich source-modal">
    <p class="lead-copy">${escapeHtml(chapter.provenance?.summary || '')}</p>
    <div class="callout-neutral compact">Independent educational adaptation. It is not presented as an official Anthropic training product.</div>
    ${refs.map((ref) => {
      const source = sourceMap[ref.source] || {};
      return `<article class="source-ref-card">
        <div class="source-ref-head"><div><div class="kicker">${escapeHtml(source.repo || ref.source)} · OFFICIAL SOURCE</div><h3>${escapeHtml(ref.officialTitle)}</h3></div><span class="license-tag">${escapeHtml(source.license || ref.license || 'see source')}</span></div>
        <div class="source-path"><code>${escapeHtml(ref.path)}</code><a class="btn btn-quiet btn-small" href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">Open original on GitHub ↗</a></div>
        <dl class="source-detail-list">
          <div><dt>Used knowledge points</dt><dd>${escapeHtml((ref.points || []).join(' · '))}</dd></div>
          <div><dt>What is official</dt><dd>${escapeHtml(ref.official || '')}</dd></div>
          <div><dt>What the game adapted</dt><dd>${escapeHtml(ref.adaptation || '')}</dd></div>
          <div><dt>What we added</dt><dd>${escapeHtml(ref.supplement || '')}</dd></div>
        </dl>
      </article>`;
    }).join('')}
    <p class="microcopy">License and attribution notes are also listed on the Sources page. Official workshop material is not maintained by Anthropic and is not a certification.</p>
  </div>`;
  openModal({ title: `Sources · ${chapter.title}`, wide: true, testId: 'sources-modal', body });
}

function cardDetailModal(cardId) {
  const card = APP.cardsById[cardId];
  if (!card) return;
  openModal({
    title: `${card.name} · ${card.zh}`,
    testId: 'card-modal',
    body: `<div class="modal-rich card-modal">
      <div class="card-modal-head"><div class="card-art">${iconFor(card.icon)}</div><div><span class="kicker">${escapeHtml(card.category)}</span><p>${escapeHtml(card.definition)}</p></div></div>
      <dl class="card-fields"><div><dt>Function</dt><dd>${escapeHtml(card.function)}</dd></div><div><dt>Input</dt><dd>${escapeHtml(card.input)}</dd></div><div><dt>Output</dt><dd>${escapeHtml(card.output)}</dd></div><div><dt>Limitations</dt><dd>${escapeHtml(card.limitations)}</dd></div><div><dt>Cost / Complexity</dt><dd>${escapeHtml(card.cost)}</dd></div><div><dt>Usage Example</dt><dd>${escapeHtml(card.example)}</dd></div></dl>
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
    <div class="tutor-mode-line"><span class="mode-badge ${modeClass(mode)}">${escapeHtml(modeLabel(mode))}</span><span>One main question at a time. AI Tutor never replaces running the lab.</span></div>
    <div class="tutor-log" data-tutor-log aria-live="polite"></div>
    <label class="field"><span>Your message to the tutor</span><textarea rows="3" data-tutor-input data-testid="tutor-input" placeholder="Describe what you tried or what you find confusing…"></textarea></label>
    <div class="tutor-local-row">
      <button class="btn btn-primary" type="button" data-tutor-local data-testid="tutor-ask-simulation">Ask Simulation Tutor</button>
      <span class="microcopy">Offline script · no API call.</span>
    </div>
    <div class="tutor-deepseek-box ${mode === 'deepseek' ? '' : 'is-hidden'}">
      <div class="section-kicker">DeepSeek Mode · optional paid API</div>
      ${deepseekAvailable
        ? `<label class="option-row tutor-consent"><input type="checkbox" data-tutor-consent data-testid="tutor-consent"><span>I understand this sends my message to DeepSeek's API through the local server and may use paid tokens.</span></label>
           <button class="btn btn-dark" type="button" data-tutor-deepseek data-testid="tutor-ask-deepseek" disabled>Ask DeepSeek (one request)</button>`
        : `<div class="callout-warn compact">DEEPSEEK_API_KEY is not configured in the local server. Add it to .env and restart the server before using DeepSeek Mode.</div>`}
    </div>
    ${mode === 'native_claude' ? '<div class="callout-neutral compact">Native Claude Mode: this app does not proxy Anthropic. Use the original labs outside the game. Local Socratic guidance remains available.</div>' : ''}
    <p class="microcopy">DeepSeek cannot replace Claude Agent SDK or Claude Managed Agents. Those original labs keep their own requirements and are not executed here.</p>
  </div>`;
  openModal({
    title: `AI Tutor · ${chapter.title}`,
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
        el.innerHTML = `<span class="tutor-role">${escapeHtml(badge || (role === 'user' ? 'YOU' : role === 'system' ? 'SYSTEM' : 'SIMULATION TUTOR'))}</span><p>${escapeHtml(text)}</p>`;
        log.appendChild(el);
        log.scrollTop = log.scrollHeight;
      };
      add('tutor', opener);
      localButton.addEventListener('click', () => {
        const message = input.value.trim();
        if (!message) {
          add('system', 'Write a short message first — for example what you tried or where you are stuck.');
          return;
        }
        turn += 1;
        add('user', message, 'YOU');
        add('tutor', localTutorQuestion(chapter, stage, concept, message, turn));
        input.value = '';
      });
      if (consent && deepseekButton) {
        consent.addEventListener('change', () => { deepseekButton.disabled = !consent.checked || busy; });
        deepseekButton.addEventListener('click', async () => {
          const message = input.value.trim();
          if (!message) {
            add('system', 'Write a short message first. The tutor will not send an empty request.');
            return;
          }
          if (!consent.checked) return;
          busy = true;
          deepseekButton.disabled = true;
          add('user', message, 'YOU');
          add('system', 'Sending one request to DeepSeek through the local server. Waiting for a response…', 'DEEPSEEK');
          try {
            const response = await fetch('/api/tutor', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ mode: 'deepseek', intent: 'tutor', message, context })
            });
            let data;
            try { data = await response.json(); } catch { throw new Error('The server returned non-JSON.'); }
            if (!response.ok || !data.ok) throw new Error(data.message || data.error || `HTTP ${response.status}`);
            add('tutor', data.text, `DEEPSEEK · LIVE API${data.model ? ' · ' + data.model : ''}`);
            input.value = '';
          } catch (error) {
            add('system', `DeepSeek request failed: ${error.message}. No answer was invented. Simulation Tutor is still available.`, 'DEEPSEEK');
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
      learn: `先看 ${focus}：在进入 Practice 之前，你认为它最关键的限制是什么？`,
      practice: `从 Practice 的第一步开始：在动手前，你认为哪一个输入或约束最容易被忽略？`,
      challenge: `Challenge 是一个新场景。先问自己：它和 Practice 的哪一个假设不同？`,
      lab: `先不要改参数。这次 Lab 里，哪一条验证标准最能证明模拟真的按预期工作？`,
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
    summary: `Local simulation completed: ${chapter.lab.title}.`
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
    summary: `Ran the local simulation: ${chapter.lab.title}.`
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
    summary: `Knowledge check ${correct}/${total} (${score}%).`,
    createdAt: now
  };
  markStageComplete(ctx.progress, chapter.id, 'review', {
    score,
    hintLevel,
    attempts: 1,
    summary: `Knowledge check ${correct}/${total} (${score}%).`
  }, now);
  ctx.ui.replay = null;
  ctx.save();
  render();
}

function resetProgress() {
  const ctx = APP;
  ctx.progress = createProgress(Date.now());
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
      toast('Downloaded the local Python simulation prototype.');
    })
    .catch((error) => toast(`Could not download the Python prototype: ${error.message}`, 'bad'));
}

async function refreshStatus() {
  const ctx = APP;
  try {
    const response = await fetch('/api/status', { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    ctx.status = data;
    render();
    toast(`Server status refreshed: DeepSeek ${data.modes?.deepseek ? 'configured' : 'not configured'}.`);
  } catch (error) {
    toast(`Could not read server status: ${error.message}`, 'bad');
  }
}

function setMode(mode) {
  const ctx = APP;
  if (!['simulation', 'deepseek', 'native_claude'].includes(mode)) return;
  if (mode === 'deepseek' && !ctx.status.modes?.deepseek) {
    toast('DeepSeek Mode needs DEEPSEEK_API_KEY in .env, then restart the local server.', 'bad');
    return;
  }
  ctx.progress.settings.mode = mode;
  ctx.save();
  render();
  toast(mode === 'simulation'
    ? 'Simulation Mode active. No external API will be called.'
    : mode === 'deepseek'
      ? 'DeepSeek Mode active. No paid call is made until you explicitly confirm one in the tutor.'
      : 'Native Claude Mode active for guidance. This app still will not proxy Anthropic calls.');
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
  ctx.resetProgress = resetProgress;
  ctx.downloadPythonPrototype = downloadPythonPrototype;
  return ctx;
}

async function boot() {
  const app = document.getElementById('app');
  app.innerHTML = `<div class="boot-screen"><div class="kicker">AI ENGINEER ACADEMY</div><h1>Opening the studio…</h1><p>Loading local curriculum and checking which modes are available.</p></div>`;
  let storedWarning = null;
  try {
    const statusPromise = fetchJson('/api/status').catch(() => ({
      modes: { simulation: true, deepseek: false, nativeClaude: false },
      note: 'Local status endpoint unavailable. Simulation-only defaults are shown.'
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
    app.innerHTML = `<div class="locked-page"><div class="kicker">BOOT ERROR</div><h1>The studio could not load.</h1><p>${escapeHtml(error.message)}</p><p>Start the local server with <code>./scripts/start.sh</code>, open the printed 127.0.0.1 address, and make sure the curriculum files are present.</p><div class="action-row"><button class="btn btn-primary" type="button" data-retry-boot>Retry</button></div></div>`;
    const retry = app.querySelector('[data-retry-boot]');
    if (retry) retry.addEventListener('click', () => location.reload());
  }
}

if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
else boot();
