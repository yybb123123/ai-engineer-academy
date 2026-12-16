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
const STAGE_BADGE = { story: 'COMIC', learn: 'FIELD GUIDE', practice: 'GUIDED', challenge: 'INDEPENDENT', lab: 'CODE LAB', review: 'DEBRIEF' };

export function renderMissionView(view, ctx, chapterId, stage) {
  const chapter = ctx.chaptersById[chapterId];
  if (!chapter) {
    view.innerHTML = `<div class="locked-page"><div class="kicker">MISSING ISSUE</div><h1>Chapter not found.</h1><p>Return to the chapter map and choose an unlocked issue.</p><a class="btn btn-primary" href="#/">Back Home</a></div>`;
    return;
  }
  if (!chapterUnlocked(ctx.progress, chapterId)) {
    const prior = previousChapterOf(chapterId);
    const priorChapter = prior ? ctx.chaptersById[prior] : null;
    const priorReview = prior ? ctx.progress.chapters[prior]?.stages?.review?.completed : false;
    view.innerHTML = `<div class="locked-page"><div class="kicker">ACCESS GATE</div><h1>${escapeHtml(chapter.title)} is locked.</h1><p>${escapeHtml(chapter.id)} follows ${escapeHtml(priorChapter?.title || 'the previous chapter')}. Finish the previous Review to unlock this issue.</p>
      <div class="action-row">
        ${prior && priorReview
          ? `<a class="btn btn-primary" href="#/chapter/${escapeHtml(prior)}/review">Open Previous Review</a>`
          : prior ? `<a class="btn btn-primary" href="#/chapter/${escapeHtml(prior)}/${escapeHtml(firstIncompleteStage(ctx.progress, prior) || 'story')}">Continue Previous Chapter</a>` : ''}
        <a class="btn btn-quiet" href="#/">Home</a>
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
          <div class="kicker">ISSUE ${escapeHtml(chapter.number)} · ${escapeHtml(chapter.mechanism.toUpperCase())}</div>
          <h1>${escapeHtml(chapter.title)}</h1>
          <p>${escapeHtml(chapter.subtitle)}</p>
        </div>
        <div class="mission-head-actions">
          <span class="mechanism-badge">${escapeHtml(chapter.mechanism)}</span>
          <button class="btn btn-quiet btn-small" type="button" data-open-sources data-testid="sources-button">Sources</button>
        </div>
      </header>
      <nav class="stage-tabs" aria-label="Mission stages">
        ${STAGE_ORDER.map((s, index) => {
          const unlockedStage = stageUnlocked(ctx.progress, chapterId, s);
          const done = stageCompleted(ctx.progress, chapterId, s);
          return `<button class="stage-tab ${s === stage ? 'is-current' : ''} ${done ? 'is-done' : ''}" type="button" data-stage-tab="${escapeHtml(s)}" data-testid="stage-tab-${escapeHtml(s)}" ${unlockedStage ? '' : 'disabled'} ${s === stage ? 'aria-current="step"' : ''} title="${escapeHtml(STAGE_TAGLINES[s] || '')}">
            <span class="stage-number">${String(index).padStart(2, '0')}</span><span>${escapeHtml(STAGE_LABELS[s])}</span>${done ? '<span class="tab-check" aria-label="complete">✓</span>' : ''}
          </button>`;
        }).join('')}
      </nav>
      <div class="stage-main" id="stage-content" data-testid="stage-content" tabindex="-1"></div>
      <footer class="stage-footer">
        <button class="btn btn-quiet" type="button" data-stage-back data-testid="stage-back" ${STAGE_ORDER.indexOf(stage) === 0 ? 'disabled' : ''}>Back</button>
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
      <div class="kicker">STAGE LOCKED</div>
      <h2>${escapeHtml(STAGE_LABELS[stage])} is not open yet.</h2>
      <p>Complete ${escapeHtml(STAGE_LABELS[STAGE_ORDER[Math.max(0, STAGE_ORDER.indexOf(stage) - 1)]])} first. The mission order is Story → Learn → Practice → Challenge → Lab → Review.</p>
      <a class="btn btn-primary" href="#/chapter/${escapeHtml(chapterId)}/${escapeHtml(firstIncompleteStage(ctx.progress, chapterId) || 'story')}">Go to First Incomplete Stage</a>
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
  footerNext.textContent = nextInfo ? `Next: ${nextInfo.label}` : 'Next';
  footerNext.disabled = !nextInfo;
  lockNote.textContent = nextInfo ? '' : 'Complete this stage to unlock the next shift.';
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
  return { route: '#/portfolio', label: 'Portfolio' };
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
      ${accepted ? `<div class="completion-banner compact-banner"><span class="completion-check">✓</span><div><strong>Mission accepted.</strong> You learned the client problem and the mission. Next: Learn opens the concepts, then Practice unlocks.</div></div>` : ''}
      <div class="story-progress"><span class="kicker">ISSUE ${escapeHtml(chapter.number)} / COMIC</span><span class="panel-counter">Panel ${index + 1} of ${panels.length}</span></div>
      <div class="story-layout">
        <figure class="comic-panel">
          <div class="comic-frame">${portrait(speakerChar(panel), { accent: chapter.art.accent, label: `${panel.speaker} illustration` })}<span class="scene-stamp">${escapeHtml(sceneStamp(panel.art))}</span></div>
          <figcaption class="comic-caption"><span class="kicker">${escapeHtml(panel.caption)}</span></figcaption>
        </figure>
        <section class="dialogue-panel">
          <div class="speaker-tab"><strong>${escapeHtml(panel.speaker)}</strong><span>${escapeHtml(panel.role)}</span></div>
          <p class="dialogue-line">${escapeHtml(panel.line)}</p>
          <aside class="dialogue-aside">${escapeHtml(panel.aside || '')}</aside>
        </section>
      </div>
      <div class="panel-controls">
        <button class="btn btn-quiet" type="button" data-story-prev data-testid="story-prev" ${index === 0 ? 'disabled' : ''}>Previous panel</button>
        <div class="panel-dots">${panels.map((_, i) => `<span class="${i === index ? 'current' : i < index ? 'read' : ''}"></span>`).join('')}</div>
        ${index < panels.length - 1
          ? `<button class="btn btn-primary" type="button" data-story-next data-testid="story-next">Next panel</button>`
          : `<button class="btn btn-primary" type="button" data-story-accept data-testid="story-accept" ${accepted ? 'disabled' : ''}>${accepted ? 'Mission accepted' : 'Accept mission'}</button>`}
      </div>
      <section class="mission-brief-strip">
        <div><span class="kicker">CLIENT</span><strong>${escapeHtml(chapter.client)}</strong></div>
        <div><span class="kicker">MECHANISM</span><strong>${escapeHtml(chapter.mechanism)}</strong></div>
        <div><span class="kicker">DELIVERABLE</span><p>${escapeHtml(chapter.story.premise)}</p></div>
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
    id, term: id, zh: '', definition: 'Term definition unavailable.', example: ''
  });
  let conceptIndex = 0;
  const viewed = new Set(isComplete ? terms.map((_, i) => i) : [0]);
  let interactionDone = isComplete;
  const root = document.createElement('div');
  root.className = 'learn-view';
  host.appendChild(root);
  root.innerHTML = `
    ${isComplete ? `<div class="completion-banner compact-banner"><span class="completion-check">✓</span><div><strong>Learn complete.</strong> You learned the chapter vocabulary and visual model. Next: Practice turns them into a safe request.</div></div>` : ''}
    <div class="stage-head-card">
      <div class="section-kicker">Learn · ${escapeHtml(chapter.title)}</div>
      <h2>${escapeHtml(chapter.learn.title)}</h2>
      <p class="lead-copy">${escapeHtml(chapter.learn.bridge)}</p>
    </div>
    <section class="concept-deck">
      <div class="concept-tabs" data-concept-tabs aria-label="Concept cards"></div>
      <div class="concept-card" data-concept-card></div>
      <div class="concept-controls">
        <button class="btn btn-quiet" type="button" data-concept-prev data-testid="learn-prev-concept">Previous</button>
        <span class="concept-counter" data-concept-counter></span>
        <button class="btn btn-quiet" type="button" data-concept-next data-testid="learn-next-concept">Next</button>
      </div>
    </section>
    <section class="interactive-box">
      <div data-learn-interactive></div>
    </section>
    <section class="compare-grid">
      <article class="compare-card bad"><div class="compare-label">WRONG CASE</div><h3>${escapeHtml(chapter.learn.comparison.bad.title)}</h3><pre class="code-block">${escapeHtml(chapter.learn.comparison.bad.code)}</pre><p>${escapeHtml(chapter.learn.comparison.bad.note)}</p></article>
      <article class="compare-card good"><div class="compare-label">RIGHT CASE</div><h3>${escapeHtml(chapter.learn.comparison.good.title)}</h3><pre class="code-block">${escapeHtml(chapter.learn.comparison.good.code)}</pre><p>${escapeHtml(chapter.learn.comparison.good.note)}</p></article>
    </section>
    <section class="takeaways">
      <div class="section-kicker">Keep these</div>
      <ul>${chapter.learn.keyTakeaways.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
    </section>
    <div class="learn-finish-row">
      <button class="btn btn-primary btn-big" type="button" data-learn-finish data-testid="learn-finish" disabled>Finish Learn</button>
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
    finish.textContent = isComplete ? 'Learn complete' : 'Finish Learn';
    finishNote.textContent = isComplete ? 'All evidence is recorded.' : ready ? 'Concept deck and interactive are complete.' : `${viewed.size}/${terms.length} concepts opened · interactive ${interactionDone ? 'complete' : 'waiting'}`;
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
      <div class="concept-zh">${escapeHtml(term.zh || 'Technical term')}</div>
      <p class="concept-definition">${escapeHtml(term.definition)}</p>
      <div class="concept-example"><span class="kicker">EXAMPLE</span><p>${escapeHtml(term.example || '')}</p></div>`;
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
    host.innerHTML = '<div class="callout">No activity found.</div>';
    return;
  }
  host.innerHTML = `
    <div class="task-head">
      <div class="task-head-kicker"><span class="stage-badge">${escapeHtml(STAGE_BADGE[stage])}</span><span class="kicker">${escapeHtml(chapter.title)}</span></div>
      <h2 data-testid="task-title">${escapeHtml(task.title)}</h2>
      <p class="lead-copy">${escapeHtml(task.objective)}</p>
      ${replaying ? '<div class="callout-neutral compact">Replay mode: this stage is already complete. New evidence can improve your skill level.</div>' : ''}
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
    ? 'You checked your recall, updated your skill map, and scheduled spaced review.'
    : stage === 'lab'
      ? `You ran a local Python simulation and verified the expected behavior. ${chapter.lab.validation?.[0] || ''}`
      : (chapter.learnOutcomes || []).join(' · ');
  const replayLabel = stage === 'lab' ? 'Run the lab again' : stage === 'review' ? 'Review again' : 'Replay this task';
  const nextText = nextInfo ? nextInfo.label : 'Portfolio';
  host.innerHTML = `
    <div class="completed-stage">
      <div class="completion-banner">
        <span class="completion-check">✓</span>
        <div>
          <div class="kicker">STAGE COMPLETE</div>
          <h2>${escapeHtml(summary)}</h2>
          <p>This stage is recorded in your local progress. You can replay it, or continue when you are ready.</p>
        </div>
      </div>
      <div class="debrief-grid">
        <article class="debrief-card">
          <span class="kicker">WHAT YOU COMPLETED</span>
          <h3>${escapeHtml(completedTitle)}</h3>
          <p>${escapeHtml(meta.completion || '')}</p>
        </article>
        <article class="debrief-card">
          <span class="kicker">WHAT YOU PRACTICED</span>
          <h3>Evidence recorded</h3>
          <p>${escapeHtml(learned)}</p>
          <div class="score-row">
            ${state.score !== undefined ? `<span class="result-stamp good">SCORE ${state.score}%</span>` : ''}
            ${state.attempts ? `<span class="status-tag">ATTEMPTS ${state.attempts}</span>` : ''}
            ${state.hintLevel ? `<span class="status-tag">HINTS ${state.hintLevel}/4</span>` : ''}
          </div>
        </article>
        <article class="debrief-card">
          <span class="kicker">NEXT</span>
          <h3>${escapeHtml(nextText)}</h3>
          <p>${nextInfo ? `Continue to ${escapeHtml(nextInfo.label)} when the evidence is clear.` : 'Open your portfolio to export the work you have accumulated.'}</p>
        </article>
      </div>
      ${stage === 'review' ? renderReviewSummary(ctx, chapter) : ''}
      ${stage === 'lab' && artifact?.result ? `<details class="last-run"><summary>View the last local lab output</summary><pre class="code-block">${escapeHtml(JSON.stringify(artifact.result, null, 2))}</pre></details>` : ''}
      <div class="completion-actions">
        <button class="btn btn-quiet" type="button" data-replay-stage data-testid="replay-stage">${escapeHtml(replayLabel)}</button>
        ${nextInfo ? `<a class="btn btn-primary btn-big" href="${escapeHtml(nextInfo.route)}" data-testid="completion-next">Next: ${escapeHtml(nextInfo.label)}</a>` : `<a class="btn btn-primary btn-big" href="#/portfolio" data-testid="completion-next">Open Portfolio</a>`}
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
    return `${skill?.name || skillId} L${level}`;
  });
  const schedule = ctx.progress.skills[chapter.skills?.[0]]?.nextReviewAt;
  const stages = ctx.progress.chapters?.[chapter.id]?.stages || {};
  const maxHints = ['practice', 'challenge', 'lab', 'review']
    .reduce((max, stage) => Math.max(max, Number(stages[stage]?.hintLevel ?? stages[stage]?.hintsUsed) || 0), 0);
  const weak = (chapter.skills || [])
    .filter((skillId) => (ctx.progress.skills[skillId]?.level || 0) < 4)
    .map((skillId) => ctx.skillsById?.[skillId]?.name || skillId);
  const adaptive = maxHints > 0 || weak.length
    ? `Adaptive adjustment: ${maxHints > 0 ? 'hints were used' : 'some skills still have limited evidence'}; the next review is scheduled sooner.`
    : 'Adaptive check: all chapter evidence was independent; the next review is scheduled at the longer interval.';
  return `<div class="review-summary-card">
    <div class="section-kicker">Skill map update</div>
    <p>${escapeHtml(levels.join(' · '))}</p>
    <p class="microcopy">${schedule ? `Next spaced review scheduled for ${escapeHtml(new Date(schedule).toLocaleDateString())}.` : 'Spaced review is scheduled when the review is completed.'}</p>
    <p class="microcopy">${escapeHtml(adaptive)}</p>
  </div>`;
}
