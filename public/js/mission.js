import { escapeHtml, qsa } from './dom.js';
import { portrait, sceneStamp, icon } from './art.js';
import { renderLearnInteractive } from './learn.js';
import { renderActivity } from './activities.js';
import { STAGE_ORDER, stageCompleted, stageUnlocked, chapterUnlocked, nextChapterOf, previousChapterOf, firstIncompleteStage } from './progress.js';
import { STAGE_LABELS, STAGE_TAGLINES, buildStageMeta, taskForStage } from './mission-meta.js';
import { renderChapterRail, renderMissionRail } from './mission-rail.js';
import { renderLabView } from './mission-labs.js';
import { renderReviewView } from './mission-review.js';

const SPEAKER_TO_CHAR = {
  Mira: 'mira', 'Dr. Ward': 'ward', Kilo: 'kilo', Devon: 'devon', Priya: 'priya',
  Luis: 'luis', Aiko: 'aiko', Wen: 'wen', Sasha: 'sasha', Amara: 'amara', Jonah: 'jonah', Elaine: 'elaine'
};
const SPEAKER_TO_NAME = {
  Mira: 'Mira Solis', 'Dr. Ward': 'Dr. Elias Ward', Kilo: 'Kilo', Devon: 'Devon Hale', Priya: 'Priya Nandakumar',
  Luis: 'Luis Ortega', Aiko: 'Aiko Tanabe', Wen: 'Wen Zhou', Sasha: 'Sasha Miller', Amara: 'Amara Osei', Jonah: 'Jonah Reyes', Elaine: 'Principal Elaine Brooks'
};
const STAGE_BADGE = { story: '漫画', learn: '学习手册', practice: '引导练习', challenge: '独立任务', lab: '代码实验', review: '复盘' };

export function renderMissionView(view, ctx, chapterId, stage) {
  const chapter = ctx.chaptersById[chapterId];
  if (!chapter) {
    view.innerHTML = `<div class="locked-page"><div class="kicker">章节缺失</div><h1>未找到该章节。</h1><p>返回章节地图，选择一个已解锁的章节。</p><a class="btn btn-primary" href="#/">返回首页</a></div>`;
    return;
  }
  if (!chapterUnlocked(ctx.progress, chapterId)) {
    const prior = previousChapterOf(chapterId);
    const priorChapter = prior ? ctx.chaptersById[prior] : null;
    const priorReview = prior ? ctx.progress.chapters[prior]?.stages?.review?.completed : false;
    view.innerHTML = `<div class="locked-page"><div class="kicker">访问限制</div><h1>《${escapeHtml(chapter.title)}》尚未解锁。</h1><p>${escapeHtml(chapter.id)} 在《${escapeHtml(priorChapter?.title || '上一章')}》之后。完成上一章的复盘即可解锁本章。</p>
      <div class="action-row">
        ${prior && priorReview
          ? `<a class="btn btn-primary" href="#/chapter/${escapeHtml(prior)}/review">打开上一章复盘</a>`
          : prior ? `<a class="btn btn-primary" href="#/chapter/${escapeHtml(prior)}/${escapeHtml(firstIncompleteStage(ctx.progress, prior) || 'story')}">继续上一章</a>` : ''}
        <a class="btn btn-quiet" href="#/">首页</a>
      </div></div>`;
    return;
  }
  if (!STAGE_ORDER.includes(stage)) stage = firstIncompleteStage(ctx.progress, chapterId) || 'story';

  ctx.currentStage = stage;
  ctx.currentChapterId = chapterId;
  const meta = buildStageMeta(chapter, stage);
  const isComplete = stageCompleted(ctx.progress, chapterId, stage);
  const replaying = ctx.ui.replay && ctx.ui.replay.chapterId === chapterId && ctx.ui.replay.stage === stage;
  const unlocked = stageUnlocked(ctx.progress, chapterId, stage);

  view.innerHTML = `<div class="mission-layout">
    <aside class="chapter-rail" id="chapter-rail" data-testid="chapter-rail"></aside>
    <main class="mission-center">
      <header class="mission-head">
        <div class="mission-head-copy">
          <div class="kicker">章节 ${escapeHtml(chapter.number)} · ${escapeHtml(chapter.mechanism.toUpperCase())}</div>
          <h1>${escapeHtml(chapter.title)}</h1>
          <p>${escapeHtml(chapter.subtitle)}</p>
        </div>
        <div class="mission-head-actions">
          <span class="mechanism-badge">${escapeHtml(chapter.mechanism)}</span>
          <button class="btn btn-quiet btn-small" type="button" data-open-sources data-testid="sources-button">教材来源</button>
        </div>
      </header>
      <nav class="stage-tabs" aria-label="任务阶段">
        ${STAGE_ORDER.map((s, index) => {
          const unlockedStage = stageUnlocked(ctx.progress, chapterId, s);
          const done = stageCompleted(ctx.progress, chapterId, s);
          return `<button class="stage-tab ${s === stage ? 'is-current' : ''} ${done ? 'is-done' : ''}" type="button" data-stage-tab="${escapeHtml(s)}" data-testid="stage-tab-${escapeHtml(s)}" ${unlockedStage ? '' : 'disabled'} ${s === stage ? 'aria-current="step"' : ''} title="${escapeHtml(STAGE_TAGLINES[s] || '')}">
            <span class="stage-number">${String(index).padStart(2, '0')}</span><span>${escapeHtml(STAGE_LABELS[s])}</span>${done ? '<span class="tab-check" aria-label="已完成">✓</span>' : ''}
          </button>`;
        }).join('')}
      </nav>
      <div class="stage-main" id="stage-content" data-testid="stage-content" tabindex="-1"></div>
      <footer class="stage-footer">
        <button class="btn btn-quiet" type="button" data-stage-back data-testid="stage-back" ${STAGE_ORDER.indexOf(stage) === 0 ? 'disabled' : ''}>返回</button>
        <div class="stage-footer-note" data-stage-lock-note></div>
        <button class="btn btn-primary" type="button" data-stage-next data-testid="stage-next"></button>
      </footer>
    </main>
    <aside class="mission-rail" id="mission-rail" data-testid="mission-rail"></aside>
  </div>`;

  renderChapterRail(view.querySelector('#chapter-rail'), ctx, chapterId);
  renderMissionRail(view.querySelector('#mission-rail'), ctx, chapter, stage, meta, isComplete);

  const content = view.querySelector('#stage-content');
  if (!unlocked) {
    content.innerHTML = `<div class="stage-locked-card">
      <div class="kicker">阶段未解锁</div>
      <h2>${escapeHtml(STAGE_LABELS[stage])}阶段尚未开放。</h2>
      <p>请先完成${escapeHtml(STAGE_LABELS[STAGE_ORDER[Math.max(0, STAGE_ORDER.indexOf(stage) - 1)]])}。任务顺序为：剧情 → 学习 → 练习 → 挑战 → 实验 → 复盘。</p>
      <a class="btn btn-primary" href="#/chapter/${escapeHtml(chapterId)}/${escapeHtml(firstIncompleteStage(ctx.progress, chapterId) || 'story')}">前往首个未完成阶段</a>
    </div>`;
  } else if (!isComplete || replaying || stage === 'story' || stage === 'learn') {
    renderStageContent(content, ctx, chapter, stage, meta, { isComplete, replaying });
  } else {
    renderCompletedStageSummary(content, ctx, chapter, stage, meta);
  }

  view.querySelectorAll('[data-stage-tab]').forEach((button) => button.addEventListener('click', () => {
    if (button.disabled) return;
    ctx.navigate(`#/chapter/${chapterId}/${button.dataset.stageTab}`);
  }));
  view.querySelector('[data-open-sources]').addEventListener('click', () => ctx.openSources(chapterId));
  const footerNext = view.querySelector('[data-stage-next]');
  const footerBack = view.querySelector('[data-stage-back]');
  const lockNote = view.querySelector('[data-stage-lock-note]');
  const nextInfo = nextInfoFor(ctx, chapter, stage, isComplete, unlocked);
  footerNext.textContent = nextInfo ? `下一步：${nextInfo.label}` : '下一步';
  footerNext.disabled = !nextInfo;
  lockNote.textContent = nextInfo ? '' : '完成本阶段后解锁下一阶段。';
  footerNext.addEventListener('click', () => {
    if (nextInfo) ctx.navigate(nextInfo.route);
  });
  footerBack.addEventListener('click', () => {
    const idx = STAGE_ORDER.indexOf(stage);
    if (idx > 0) ctx.navigate(`#/chapter/${chapterId}/${STAGE_ORDER[idx - 1]}`);
  });
}

function nextInfoFor(ctx, chapter, stage, isComplete, unlocked) {
  if (!isComplete || !unlocked) return null;
  const idx = STAGE_ORDER.indexOf(stage);
  if (idx >= 0 && idx < STAGE_ORDER.length - 1) {
    const nextStage = STAGE_ORDER[idx + 1];
    return { route: `#/chapter/${chapter.id}/${nextStage}`, label: STAGE_LABELS[nextStage] };
  }
  const nextChapterId = nextChapterOf(chapter.id);
  if (nextChapterId && ctx.chaptersById[nextChapterId]) {
    const next = ctx.chaptersById[nextChapterId];
    return { route: `#/chapter/${nextChapterId}/story`, label: `${next.number} · ${next.title}` };
  }
  return { route: '#/portfolio', label: "学习成果" };
}

function renderStageContent(host, ctx, chapter, stage, meta, { isComplete, replaying }) {
  if (stage === 'story') return renderStoryStage(host, ctx, chapter, meta, { isComplete });
  if (stage === 'learn') return renderLearnStage(host, ctx, chapter, meta, { isComplete });
  if (stage === 'lab') return renderLabView(host, ctx, chapter, meta, { replaying });
  if (stage === 'review') return renderReviewView(host, ctx, chapter, meta, { replaying });
  return renderTaskStage(host, ctx, chapter, stage, meta, { replaying });
}

/* ------------------------------------------------------------------ */
/* Story                                                               */
/* ------------------------------------------------------------------ */
function renderStoryStage(host, ctx, chapter, meta, { isComplete }) {
  const panels = chapter.story.panels;
  let index = isComplete ? panels.length - 1 : 0;
  const accepted = isComplete;
  const root = document.createElement('div');
  root.className = 'story-stage';
  host.appendChild(root);

  function speakerChar(panel) {
    return SPEAKER_TO_CHAR[panel.speaker] || chapter.art.character || 'mira';
  }
  function paint() {
    const panel = panels[index];
    root.innerHTML = `
      ${accepted ? `<div class="completion-banner compact-banner"><span class="completion-check">✓</span><div><strong>任务已接受。</strong>你已了解客户的问题和任务目标。下一步：学习会打开相关概念，随后解锁练习。</div></div>` : ''}
      <div class="story-progress"><span class="kicker">章节 ${escapeHtml(chapter.number)} / 漫画</span><span class="panel-counter">第 ${index + 1} 幅，共 ${panels.length} 幅</span></div>
      <div class="story-layout">
        <figure class="comic-panel">
          <div class="comic-frame">${portrait(speakerChar(panel), { accent: chapter.art.accent, label: `${panel.speaker} 插画` })}<span class="scene-stamp">${escapeHtml(sceneStamp(panel.art))}</span></div>
          <figcaption class="comic-caption"><span class="kicker">${escapeHtml(panel.caption)}</span></figcaption>
        </figure>
        <section class="dialogue-panel">
          <div class="speaker-tab"><strong>${escapeHtml(panel.speaker)}</strong><span>${escapeHtml(panel.role)}</span></div>
          <p class="dialogue-line">${escapeHtml(panel.line)}</p>
          <aside class="dialogue-aside">${escapeHtml(panel.aside || '')}</aside>
        </section>
      </div>
      <div class="panel-controls">
        <button class="btn btn-quiet" type="button" data-story-prev data-testid="story-prev" ${index === 0 ? 'disabled' : ''}>上一幅</button>
        <div class="panel-dots">${panels.map((_, i) => `<span class="${i === index ? 'current' : i < index ? 'read' : ''}"></span>`).join('')}</div>
        ${index < panels.length - 1
          ? `<button class="btn btn-primary" type="button" data-story-next data-testid="story-next">下一幅</button>`
          : `<button class="btn btn-primary" type="button" data-story-accept data-testid="story-accept" ${accepted ? 'disabled' : ''}>${accepted ? '任务已接受' : '接受任务'}</button>`}
      </div>
      <section class="mission-brief-strip">
        <div><span class="kicker">客户</span><strong>${escapeHtml(chapter.client)}</strong></div>
        <div><span class="kicker">机制</span><strong>${escapeHtml(chapter.mechanism)}</strong></div>
        <div><span class="kicker">交付成果</span><p>${escapeHtml(chapter.story.premise)}</p></div>
      </section>`;
    const prev = root.querySelector('[data-story-prev]');
    if (prev) prev.addEventListener('click', () => {
      if (index > 0) { index -= 1; paint(); }
    });
    const next = root.querySelector('[data-story-next]');
    if (next) next.addEventListener('click', () => {
      if (index < panels.length - 1) { index += 1; paint(); }
    });
    const accept = root.querySelector('[data-story-accept]');
    if (accept) accept.addEventListener('click', () => {
      if (!accepted) ctx.completeStoryStage(chapter);
    });
  }
  paint();
}

/* ------------------------------------------------------------------ */
/* Learn                                                               */
/* ------------------------------------------------------------------ */
function renderLearnStage(host, ctx, chapter, meta, { isComplete }) {
  const terms = (chapter.learn.conceptIds || []).map((id) => ctx.termsById[id] || {
    id, term: id, zh: '', definition: '暂无术语定义。', example: ''
  });
  let conceptIndex = 0;
  const viewed = new Set(isComplete ? terms.map((_, i) => i) : [0]);
  let interactionDone = isComplete;
  const root = document.createElement('div');
  root.className = 'learn-view';
  host.appendChild(root);
  root.innerHTML = `
    ${isComplete ? `<div class="completion-banner compact-banner"><span class="completion-check">✓</span><div><strong>学习完成。</strong>你已掌握本章词汇与可视化模型。下一步：练习会把这些知识转化为一次安全的请求。</div></div>` : ''}
    <div class="stage-head-card">
      <div class="section-kicker">学习 · ${escapeHtml(chapter.title)}</div>
      <h2>${escapeHtml(chapter.learn.title)}</h2>
      <p class="lead-copy">${escapeHtml(chapter.learn.bridge)}</p>
    </div>
    <section class="concept-deck">
      <div class="concept-tabs" data-concept-tabs aria-label="概念卡牌"></div>
      <div class="concept-card" data-concept-card></div>
      <div class="concept-controls">
        <button class="btn btn-quiet" type="button" data-concept-prev data-testid="learn-prev-concept">上一个</button>
        <span class="concept-counter" data-concept-counter></span>
        <button class="btn btn-quiet" type="button" data-concept-next data-testid="learn-next-concept">下一个</button>
      </div>
    </section>
    <section class="interactive-box">
      <div data-learn-interactive></div>
    </section>
    <section class="compare-grid">
      <article class="compare-card bad"><div class="compare-label">错误示例</div><h3>${escapeHtml(chapter.learn.comparison.bad.title)}</h3><pre class="code-block">${escapeHtml(chapter.learn.comparison.bad.code)}</pre><p>${escapeHtml(chapter.learn.comparison.bad.note)}</p></article>
      <article class="compare-card good"><div class="compare-label">正确示例</div><h3>${escapeHtml(chapter.learn.comparison.good.title)}</h3><pre class="code-block">${escapeHtml(chapter.learn.comparison.good.code)}</pre><p>${escapeHtml(chapter.learn.comparison.good.note)}</p></article>
    </section>
    <section class="takeaways">
      <div class="section-kicker">记住这些</div>
      <ul>${chapter.learn.keyTakeaways.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
    </section>
    <div class="learn-finish-row">
      <button class="btn btn-primary btn-big" type="button" data-learn-finish data-testid="learn-finish" disabled>完成学习</button>
      <span class="finish-note" data-learn-finish-note></span>
    </div>`;

  const tabs = root.querySelector('[data-concept-tabs]');
  const card = root.querySelector('[data-concept-card]');
  const counter = root.querySelector('[data-concept-counter]');
  const finish = root.querySelector('[data-learn-finish]');
  const finishNote = root.querySelector('[data-learn-finish-note]');

  function updateFinish() {
    const ready = viewed.size === terms.length && interactionDone;
    finish.disabled = !ready || isComplete;
    finish.textContent = isComplete ? '学习已完成' : '完成学习';
    finishNote.textContent = isComplete ? '所有证据已记录。' : ready ? '概念组与互动演示均已完成。' : `${viewed.size}/${terms.length} 个概念已打开 · 互动演示${interactionDone ? '已完成' : '待完成'}`;
  }
  function paintDeck() {
    const term = terms[conceptIndex];
    tabs.innerHTML = terms.map((item, i) => `<button class="concept-tab ${i === conceptIndex ? 'is-current' : ''} ${viewed.has(i) ? 'is-viewed' : ''}" type="button" data-concept-tab="${i}" data-testid="learn-concept-${escapeHtml(item.id)}" aria-pressed="${i === conceptIndex}">${escapeHtml(item.term)}</button>`).join('');
    tabs.querySelectorAll('[data-concept-tab]').forEach((button) => button.addEventListener('click', () => {
      conceptIndex = Number(button.dataset.conceptTab);
      viewed.add(conceptIndex);
      paintDeck();
      updateFinish();
    }));
    card.innerHTML = `<div class="concept-order">${String(conceptIndex + 1).padStart(2, '0')} / ${String(terms.length).padStart(2, '0')}</div>
      <h3>${escapeHtml(term.term)}</h3>
      <div class="concept-zh">${escapeHtml(term.zh || '技术术语')}</div>
      <p class="concept-definition">${escapeHtml(term.definition)}</p>
      <div class="concept-example"><span class="kicker">示例</span><p>${escapeHtml(term.example || '')}</p></div>`;
    counter.textContent = `${conceptIndex + 1} / ${terms.length}`;
    root.querySelector('[data-concept-prev]').disabled = conceptIndex === 0;
    root.querySelector('[data-concept-next]').disabled = conceptIndex === terms.length - 1;
  }
  root.querySelector('[data-concept-prev]').addEventListener('click', () => {
    if (conceptIndex > 0) {
      conceptIndex -= 1;
      viewed.add(conceptIndex);
      paintDeck();
      updateFinish();
    }
  });
  root.querySelector('[data-concept-next]').addEventListener('click', () => {
    if (conceptIndex < terms.length - 1) {
      conceptIndex += 1;
      viewed.add(conceptIndex);
      paintDeck();
      updateFinish();
    }
  });
  finish.addEventListener('click', () => {
    if (!isComplete && viewed.size === terms.length && interactionDone) ctx.completeLearnStage(chapter);
  });
  const interactiveHost = root.querySelector('[data-learn-interactive]');
  renderLearnInteractive(interactiveHost, chapter.learn.interactive, () => {
    interactionDone = true;
    updateFinish();
  });
  if (isComplete) interactionDone = true;
  paintDeck();
  updateFinish();
}

/* ------------------------------------------------------------------ */
/* Practice / Challenge                                                */
/* ------------------------------------------------------------------ */
function renderTaskStage(host, ctx, chapter, stage, meta, { replaying }) {
  const task = taskForStage(chapter, stage);
  if (!task) {
    host.innerHTML = '<div class="callout">未找到活动。</div>';
    return;
  }
  host.innerHTML = `
    <div class="task-head">
      <div class="task-head-kicker"><span class="stage-badge">${escapeHtml(STAGE_BADGE[stage])}</span><span class="kicker">${escapeHtml(chapter.title)}</span></div>
      <h2 data-testid="task-title">${escapeHtml(task.title)}</h2>
      <p class="lead-copy">${escapeHtml(task.objective)}</p>
      ${replaying ? '<div class="callout-neutral compact">重玩模式：本阶段已完成。新的证据可以提升你的技能等级。</div>' : ''}
    </div>
    <div class="activity-mount" data-activity-mount></div>`;
  const mount = host.querySelector('[data-activity-mount]');
  renderActivity(mount, chapter, task, {
    cardsById: ctx.cardsById,
    openCardLibrary: ctx.openCardLibrary,
    onSuccess: (payload) => ctx.completeTaskStage({
      chapterId: chapter.id,
      stage,
      task,
      score: payload.score,
      artifact: payload.artifact,
      summary: payload.summary,
      attempts: payload.attempts
    })
  });
}

/* ------------------------------------------------------------------ */
/* Completed stage summary                                             */
/* ------------------------------------------------------------------ */
function renderCompletedStageSummary(host, ctx, chapter, stage, meta) {
  const state = ctx.progress.chapters[chapter.id]?.stages?.[stage] || {};
  const nextInfo = nextInfoFor(ctx, chapter, stage, true, true);
  const task = taskForStage(chapter, stage);
  const artifact = ctx.progress.artifacts?.[`${chapter.id}-${stage}`] || null;
  const summary = state.summary || (task ? task.objective : meta.completion);
  const completedTitle = stage === 'review' ? chapter.review.title : stage === 'lab' ? chapter.lab.title : (task?.title || meta.completion);
  const learned = stage === 'review'
    ? "你检查了记忆，更新了技能掌握地图，并安排了间隔复习。"
    : stage === 'lab'
      ? `你在本地运行了 Python 模拟，并验证了预期行为。${chapter.lab.validation?.[0] || ''}`
      : (chapter.learnOutcomes || []).join(' · ');
  const replayLabel = stage === 'lab' ? '再次运行实验' : stage === 'review' ? '再次复盘' : '重玩本任务';
  const nextText = nextInfo ? nextInfo.label : "学习成果";
  host.innerHTML = `
    <div class="completed-stage">
      <div class="completion-banner">
        <span class="completion-check">✓</span>
        <div>
          <div class="kicker">阶段完成</div>
          <h2>${escapeHtml(summary)}</h2>
          <p>本阶段已记录到你的本地学习进度。你可以重玩，也可在准备好后继续。</p>
        </div>
      </div>
      <div class="debrief-grid">
        <article class="debrief-card">
          <span class="kicker">你完成了什么</span>
          <h3>${escapeHtml(completedTitle)}</h3>
          <p>${escapeHtml(meta.completion || '')}</p>
        </article>
        <article class="debrief-card">
          <span class="kicker">你练习了什么</span>
          <h3>已记录证据</h3>
          <p>${escapeHtml(learned)}</p>
          <div class="score-row">
            ${state.score !== undefined ? `<span class="result-stamp good">得分 ${state.score}%</span>` : ''}
            ${state.attempts ? `<span class="status-tag">尝试次数 ${state.attempts}</span>` : ''}
            ${state.hintLevel ? `<span class="status-tag">提示 ${state.hintLevel}/4</span>` : ''}
          </div>
        </article>
        <article class="debrief-card">
          <span class="kicker">下一步</span>
          <h3>${escapeHtml(nextText)}</h3>
          <p>${nextInfo ? `证据清晰后，继续前往${escapeHtml(nextInfo.label)}。` : "打开学习成果，导出你积累的成果。"}</p>
        </article>
      </div>
      ${stage === 'review' ? renderReviewSummary(ctx, chapter) : ''}
      ${stage === 'lab' && artifact?.result ? `<details class="last-run"><summary>查看上次本地实验输出</summary><pre class="code-block">${escapeHtml(JSON.stringify(artifact.result, null, 2))}</pre></details>` : ''}
      <div class="completion-actions">
        <button class="btn btn-quiet" type="button" data-replay-stage data-testid="replay-stage">${escapeHtml(replayLabel)}</button>
        ${nextInfo ? `<a class="btn btn-primary btn-big" href="${escapeHtml(nextInfo.route)}" data-testid="completion-next">下一步：${escapeHtml(nextInfo.label)}</a>` : `<a class="btn btn-primary btn-big" href="#/portfolio" data-testid="completion-next">打开学习成果</a>`}
      </div>
    </div>`;
  host.querySelector('[data-replay-stage]').addEventListener('click', () => {
    ctx.ui.replay = { chapterId: chapter.id, stage };
    ctx.rerender();
  });
}

function renderReviewSummary(ctx, chapter) {
  const levels = (chapter.skills || []).map((skillId) => {
    const skill = ctx.skillsById?.[skillId];
    const level = ctx.progress.skills[skillId]?.level || 0;
    return `${skill?.name || skillId} 等级 ${level}`;
  });
  const schedule = ctx.progress.skills[chapter.skills?.[0]]?.nextReviewAt;
  const stages = ctx.progress.chapters?.[chapter.id]?.stages || {};
  const maxHints = ['practice', 'challenge', 'lab', 'review']
    .reduce((max, stage) => Math.max(max, Number(stages[stage]?.hintLevel ?? stages[stage]?.hintsUsed) || 0), 0);
  const weak = (chapter.skills || [])
    .filter((skillId) => (ctx.progress.skills[skillId]?.level || 0) < 4)
    .map((skillId) => ctx.skillsById?.[skillId]?.name || skillId);
  const adaptive = maxHints > 0 || weak.length
    ? `自适应调整：${maxHints > 0 ? '使用了提示' : '部分技能的掌握依据仍然有限'}；下次复盘会安排得更早。`
    : '自适应检查：本章所有证据均为独立完成；下次复盘按更长的间隔安排。';
  return `<div class="review-summary-card">
    <div class="section-kicker">技能掌握地图更新</div>
    <p>${escapeHtml(levels.join(' · '))}</p>
    <p class="microcopy">${schedule ? `下次间隔复习安排在 ${escapeHtml(new Date(schedule).toLocaleDateString())}。` : '复盘完成后会安排间隔复习。'}</p>
    <p class="microcopy">${escapeHtml(adaptive)}</p>
  </div>`;
}
