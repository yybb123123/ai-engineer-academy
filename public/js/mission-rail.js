import { escapeHtml } from './dom.js';
import { STAGE_ORDER, SKILLS, LEVELS, chapterUnlocked, stageUnlocked, stageCompleted, firstIncompleteStage, ensureChapter } from './progress.js';
import { STAGE_LABELS } from './mission-meta.js';

export function renderChapterRail(host, ctx, currentChapterId) {
  const { progress, chapters } = ctx;
  host.innerHTML = `
    <div class="rail-head">
      <div class="kicker">CHAPTER MAP</div>
      <h2>10 shifts</h2>
      <p>Evidence unlocks the next issue.</p>
    </div>
    <nav class="chapter-list" aria-label="Chapter map">
      ${chapters.map((chapter) => {
        const unlocked = chapterUnlocked(progress, chapter.id);
        const complete = stageCompleted(progress, chapter.id, 'review');
        const target = firstIncompleteStage(progress, chapter.id) || 'review';
        const pips = STAGE_ORDER.map((stage) => {
          const done = stageCompleted(progress, chapter.id, stage);
          const open = unlocked && stageUnlocked(progress, chapter.id, stage);
          const current = chapter.id === currentChapterId && stage === ctx.currentStage;
          return `<span class="stage-pip ${done ? 'done' : open ? 'open' : 'closed'} ${current ? 'current' : ''}" title="${escapeHtml(STAGE_LABELS[stage])}${done ? ' · complete' : open ? '' : ' · locked'}"></span>`;
        }).join('');
        const inner = `<span class="chapter-index">${escapeHtml(chapter.number)}</span>
          <span class="chapter-rail-text"><strong>${escapeHtml(chapter.title)}</strong><small>${escapeHtml(chapter.mechanism)}</small><span class="pips">${pips}</span></span>
          ${complete ? '<span class="rail-check" aria-label="Complete">✓</span>' : ''}${!unlocked ? '<span class="rail-lock" aria-label="Locked">▣</span>' : ''}`;
        if (!unlocked) {
          return `<div class="chapter-link locked" data-testid="chapter-link-${escapeHtml(chapter.id)}" aria-disabled="true" title="Finish the previous chapter review first.">${inner}</div>`;
        }
        return `<a class="chapter-link ${chapter.id === currentChapterId ? 'is-current' : ''}" href="#/chapter/${escapeHtml(chapter.id)}/${escapeHtml(target)}" data-testid="chapter-link-${escapeHtml(chapter.id)}" ${chapter.id === currentChapterId ? 'aria-current="page"' : ''}>${inner}</a>`;
      }).join('')}
    </nav>
    <div class="rail-foot">
      <div class="rail-progress"><span>LOCAL PROGRESS</span><strong>${Object.values(progress.chapters).filter((c) => c.stages?.review?.completed).length} / ${chapters.length} chapters</strong></div>
      <p>Saved in this browser only. No account, cloud, or paid database.</p>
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
        <div class="kicker">SHIFT BRIEF · ${escapeHtml(meta.stageLabel.toUpperCase())}</div>
        <h2>${escapeHtml(chapter.title)}</h2>
        <div class="rail-status-row">
          <span class="status-tag">${escapeHtml(meta.difficulty)}</span>
          <span class="status-tag">~${meta.minutes} min</span>
          ${completed ? '<span class="status-tag status-done">COMPLETE</span>' : ''}
        </div>
      </div>

      <section class="rail-section">
        <h3>Current Objective</h3>
        <p>${escapeHtml(meta.objective)}</p>
      </section>
      <section class="rail-section">
        <h3>Why This Matters</h3>
        <p>${escapeHtml(meta.why)}</p>
      </section>
      <section class="rail-section">
        <h3>What To Do</h3>
        <ol class="rail-steps">${(meta.whatToDo || []).map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
      </section>
      <section class="rail-section rail-done-when">
        <h3>Completion Criteria</h3>
        <p>${escapeHtml(meta.completion)}</p>
      </section>
      <section class="rail-section rail-skills">
        <h3>Skills on this shift</h3>
        <div class="skill-chips">${skillList.map((skill) => {
          const level = ctx.progress.skills[skill.id]?.level || 0;
          return `<span class="skill-chip">${escapeHtml(skill.name)} <b>L${level}</b></span>`;
        }).join('')}</div>
      </section>
      <section class="rail-section hints-box">
        <div class="hints-title"><h3>Available Hints</h3><span class="hint-count">${hintsUsed} / ${Math.min(4, hints.length)}</span></div>
        <p class="microcopy">Hints reveal progressively. Using hints is allowed; it reduces independence evidence.</p>
        <div class="revealed-hints">${hints.slice(0, hintsUsed).map((hint, i) => `<div class="revealed-hint"><span>${i + 1}</span><p>${escapeHtml(hint)}</p></div>`).join('')}</div>
        ${completed ? '<div class="callout-neutral compact">Hints are preserved from your run. Replay the stage to try independently.</div>' : `<button class="btn btn-quiet" type="button" data-testid="hint-button" ${hintsUsed >= 4 ? 'disabled' : ''}>${hintsUsed >= 4 ? 'All hints revealed' : `Reveal Hint ${hintsUsed + 1} / 4`}</button>`}
        ${meta.solution && hintsUsed >= 4 ? `<button class="btn btn-quiet" type="button" data-testid="solution-button" ${solutionShown || completed ? 'disabled' : ''}>${solutionShown || completed ? 'Solution shown' : 'Show full solution'}</button>` : ''}
        ${showSolution ? `<div class="solution-box"><strong>Full solution</strong><p>${escapeHtml(meta.solution)}</p></div>` : ''}
        ${meta.solution && hintsUsed < 4 ? '<p class="microcopy">The full solution unlocks after all four hints. Try the task before using it.</p>' : ''}
      </section>
      <section class="rail-tutor">
        <h3>AI Tutor</h3>
        <p>${ctx.progress.settings.mode === 'simulation' ? 'Simulation Tutor is available with no API call.' : ctx.progress.settings.mode === 'deepseek' ? 'DeepSeek Mode uses the optional local server proxy only after you confirm a paid API request.' : 'Native Claude Mode: this app does not proxy Anthropic; local Socratic guidance remains available.'} One main question at a time.</p>
        <button class="btn btn-dark" type="button" data-testid="ask-tutor">Ask Tutor</button>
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
