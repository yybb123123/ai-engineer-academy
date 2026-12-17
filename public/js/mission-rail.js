import { escapeHtml } from './dom.js';
import { STAGE_ORDER, SKILLS, LEVELS, chapterUnlocked, stageUnlocked, stageCompleted, firstIncompleteStage, ensureChapter } from './progress.js';
import { STAGE_LABELS } from './mission-meta.js';

export function renderChapterRail(host, ctx, currentChapterId) {
  const { progress, chapters } = ctx;
  host.innerHTML = `
    <div class="rail-head">
      <div class="kicker">章节地图</div>
      <h2>10 个章节</h2>
      <p>完成当前章的学习与复盘，即可解锁下一章。</p>
    </div>
    <nav class="chapter-list" aria-label="章节地图">
      ${chapters.map((chapter) => {
        const unlocked = chapterUnlocked(progress, chapter.id);
        const complete = stageCompleted(progress, chapter.id, 'review');
        const target = firstIncompleteStage(progress, chapter.id) || 'review';
        const pips = STAGE_ORDER.map((stage) => {
          const done = stageCompleted(progress, chapter.id, stage);
          const open = unlocked && stageUnlocked(progress, chapter.id, stage);
          const current = chapter.id === currentChapterId && stage === ctx.currentStage;
          return `<span class="stage-pip ${done ? 'done' : open ? 'open' : 'closed'} ${current ? 'current' : ''}" title="${escapeHtml(STAGE_LABELS[stage])}${done ? ' · 已完成' : open ? '' : ' · 未解锁'}"></span>`;
        }).join('');
        const inner = `<span class="chapter-index">${escapeHtml(chapter.number)}</span>
          <span class="chapter-rail-text"><strong>${escapeHtml(chapter.title)}</strong><small>${escapeHtml(chapter.mechanism)}</small><span class="pips">${pips}</span></span>
          ${complete ? '<span class="rail-check" aria-label="已完成">✓</span>' : ''}${!unlocked ? '<span class="rail-lock" aria-label="已锁定">▣</span>' : ''}`;
        if (!unlocked) {
          return `<div class="chapter-link locked" data-testid="chapter-link-${escapeHtml(chapter.id)}" aria-disabled="true" title="请先完成上一章的复盘。">${inner}</div>`;
        }
        return `<a class="chapter-link ${chapter.id === currentChapterId ? 'is-current' : ''}" href="#/chapter/${escapeHtml(chapter.id)}/${escapeHtml(target)}" data-testid="chapter-link-${escapeHtml(chapter.id)}" ${chapter.id === currentChapterId ? 'aria-current="page"' : ''}>${inner}</a>`;
      }).join('')}
    </nav>
    <div class="rail-foot">
      <div class="rail-progress"><span>本地学习进度</span><strong>${Object.values(progress.chapters).filter((c) => c.stages?.review?.completed).length} / ${chapters.length} 个章节</strong></div>
      <p>仅保存在此浏览器中。无需账号、云端或付费数据库。</p>
    </div>`;
}

export function renderMissionRail(host, ctx, chapter, stage, meta, completed) {
  const hints = meta.hints || [];
  const task = stage === 'practice' ? chapter.practice : stage === 'challenge' ? chapter.challenge : null;
  const skillList = (task?.skills || chapter.skills || []).map((id) => SKILLS.find((s) => s.id === id)).filter(Boolean);

  function getState() {
    const chapterState = ctx.progress.chapters[chapter.id];
    const stageState = chapterState?.stages?.[stage] || {};
    return {
      hintsUsed: Math.max(0, Math.min(4, Number(stageState.hintsUsed ?? stageState.hintLevel) || 0)),
      solutionShown: Boolean(stageState.solutionShown)
    };
  }

  function paint() {
    const { hintsUsed, solutionShown } = getState();
    const showSolution = Boolean(meta.solution) && hintsUsed >= 4 && (solutionShown || completed);
    host.innerHTML = `
      <div class="rail-brief-head">
        <div class="kicker">任务说明 · ${escapeHtml(meta.stageLabel.toUpperCase())}</div>
        <h2>${escapeHtml(chapter.title)}</h2>
        <div class="rail-status-row">
          <span class="status-tag">${escapeHtml(meta.difficulty)}</span>
          <span class="status-tag">约 ${meta.minutes} 分钟</span>
          ${completed ? '<span class="status-tag status-done">已完成</span>' : ''}
        </div>
      </div>

      <section class="rail-section">
        <h3>当前任务</h3>
        <p>${escapeHtml(meta.objective)}</p>
      </section>
      <section class="rail-section">
        <h3>为什么要学习这个知识</h3>
        <p>${escapeHtml(meta.why)}</p>
      </section>
      <section class="rail-section">
        <h3>操作步骤</h3>
        <ol class="rail-steps">${(meta.whatToDo || []).map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
      </section>
      <section class="rail-section rail-done-when">
        <h3>任务完成标准</h3>
        <p>${escapeHtml(meta.completion)}</p>
      </section>
      <section class="rail-section rail-skills">
        <h3>本阶段技能</h3>
        <div class="skill-chips">${skillList.map((skill) => {
          const level = ctx.progress.skills[skill.id]?.level || 0;
          return `<span class="skill-chip">${escapeHtml(skill.name)} <b>等级 ${level}</b></span>`;
        }).join('')}</div>
      </section>
      <section class="rail-section hints-box">
        <div class="hints-title"><h3>可用提示</h3><span class="hint-count">${hintsUsed} / ${Math.min(4, hints.length)}</span></div>
        <p class="microcopy">提示将逐级解锁。遇到困难时可以查看提示，但系统会据此调整对你独立解决问题能力的评估。</p>
        <div class="revealed-hints">${hints.slice(0, hintsUsed).map((hint, i) => `<div class="revealed-hint"><span>${i + 1}</span><p>${escapeHtml(hint)}</p></div>`).join('')}</div>
        ${completed ? "<div class=\"callout-neutral compact\">本次使用的提示已记录。你可以重新完成本阶段，尝试独立解决问题。</div>" : `<button class="btn btn-quiet" type="button" data-testid="hint-button" ${hintsUsed >= 4 ? 'disabled' : ''}>${hintsUsed >= 4 ? "已展开全部提示" : `显示提示 ${hintsUsed + 1} / 4`}</button>`}
        ${meta.solution && hintsUsed >= 4 ? `<button class="btn btn-quiet" type="button" data-testid="solution-button" ${solutionShown || completed ? 'disabled' : ''}>${solutionShown || completed ? '已显示完整解答' : "查看解答"}</button>` : ''}
        ${showSolution ? `<div class="solution-box"><strong>完整解答</strong><p>${escapeHtml(meta.solution)}</p></div>` : ''}
        ${meta.solution && hintsUsed < 4 ? '<p class="microcopy">使用完全部四个提示后才会解锁完整解答。请先尝试完成任务。</p>' : ''}
      </section>
      <section class="rail-tutor">
        <h3>AI 导师</h3>
        <p>${ctx.progress.settings.mode === 'simulation' ? "可使用离线导师，不会发起 API 请求。" : ctx.progress.settings.mode === 'deepseek' ? 'DeepSeek 模式仅在你确认付费 API 请求后，才会使用可选的本地服务器代理。' : '原生 Claude 模式：本应用不代理 Anthropic；本地苏格拉底式引导仍然可用。'}每次只问一个主要问题。</p>
        <button class="btn btn-dark" type="button" data-testid="ask-tutor">向导师提问</button>
      </section>
    `;
    const hintButton = host.querySelector('[data-testid="hint-button"]');
    if (hintButton) hintButton.addEventListener('click', () => {
      const state = getState();
      if (state.hintsUsed >= 4 || completed) return;
      const chapterState = ensureChapter(ctx.progress, chapter.id);
      const stageState = chapterState.stages[stage] || {};
      chapterState.stages[stage] = { ...stageState, hintsUsed: state.hintsUsed + 1 };
      ctx.save();
      paint();
    });
    const solutionButton = host.querySelector('[data-testid="solution-button"]');
    if (solutionButton) solutionButton.addEventListener('click', () => {
      const state = getState();
      if (state.hintsUsed < 4 || completed) return;
      const chapterState = ensureChapter(ctx.progress, chapter.id);
      const stageState = chapterState.stages[stage] || {};
      chapterState.stages[stage] = { ...stageState, solutionShown: true };
      ctx.save();
      paint();
    });
    host.querySelector('[data-testid="ask-tutor"]').addEventListener('click', () => ctx.openTutor(chapter.id, stage));
  }
  paint();
}
