import { escapeHtml, bar } from './dom.js';
import { SKILLS, LEVELS } from './progress.js';

function skillRow(skillId, progress) {
  const skill = SKILLS.find((s) => s.id === skillId);
  if (!skill) return '';
  const level = progress.skills[skillId]?.level || 0;
  return `<div class="review-skill-row"><div><strong>${escapeHtml(skill.name)}</strong><small>${escapeHtml(skill.zh)} · ${escapeHtml(LEVELS[level].code)}</small></div>${bar(level, 5, 'bar-teal')}<span class="level-number">L${level}</span></div>`;
}

export function renderReviewView(host, ctx, chapter, meta, { replaying = false } = {}) {
  const { progress } = ctx;
  const questions = chapter.review.knowledgeCheck || [];
  let index = 0;
  let selected = null;
  let checked = false;
  let answers = [];
  let finished = false;

  const root = document.createElement('div');
  root.className = 'review-view';
  host.appendChild(root);

  function render() {
    if (finished) return;
    const question = questions[index];
    if (!question) {
      renderResult();
      return;
    }
    const stageRows = Object.entries(progress.chapters[chapter.id]?.stages || {}).map(([stage, state]) => {
      if (!state || !state.completed) return null;
      return `<div class="review-evidence-row"><span>${escapeHtml(stage.toUpperCase())}</span><strong>${state.score !== undefined ? state.score + '%' : 'DONE'}</strong></div>`;
    }).filter(Boolean);
    root.innerHTML = `
      <div class="stage-head-card review-head">
        <div class="section-kicker">Review · ${escapeHtml(chapter.review.title)}</div>
        <h2>What survived the shift?</h2>
        <p class="lead-copy">You are not here to prove you memorized terms. You are here to name evidence, spot a gap, and decide what to review next.</p>
        ${replaying ? '<div class="callout-neutral compact">Replay mode: this review is already complete. Another review can change your skill evidence.</div>' : ''}
      </div>
      <div class="review-top-grid">
        <section class="review-card">
          <div class="section-kicker">Chapter skills</div>
          ${(chapter.skills || []).map((skillId) => skillRow(skillId, progress)).join('')}
          <div class="section-kicker spaced">Evidence from this chapter</div>
          ${stageRows.length ? stageRows.join('') : '<p class="microcopy">No completed stages recorded yet.</p>'}
        </section>
        <section class="review-card">
          <div class="section-kicker">Reflection prompts</div>
          ${(chapter.review.reflectionPrompts || []).map((prompt) => `<blockquote class="reflection-question">${escapeHtml(prompt)}</blockquote>`).join('')}
        </section>
      </div>
      <section class="knowledge-check">
        <div class="check-progress"><span>KNOWLEDGE CHECK</span><strong>${index + 1} / ${questions.length}</strong></div>
        <h3>${escapeHtml(question.prompt)}</h3>
        <div class="choice-list">${question.options.map((option) => `<button class="option-card ${selected === option.id ? 'is-selected' : ''} ${checked && option.correct ? 'is-correct' : ''}" type="button" data-review-option="${escapeHtml(option.id)}" data-testid="review-option-${escapeHtml(question.id)}-${escapeHtml(option.id)}" ${checked ? 'disabled' : ''}><span class="option-marker">${selected === option.id ? '●' : '○'}</span><span>${escapeHtml(option.text)}</span></button>`).join('')}</div>
        <div class="action-row">
          <button class="btn btn-primary" type="button" data-review-check data-testid="review-check" ${!selected || checked ? 'disabled' : ''}>Check answer</button>
          ${checked ? `<button class="btn btn-primary" type="button" data-review-next data-testid="review-next">${index === questions.length - 1 ? 'See the review result' : 'Next question'}</button>` : ''}
        </div>
        <div class="task-feedback" data-review-feedback role="status"></div>
      </section>`;
    root.querySelectorAll('[data-review-option]').forEach((button) => button.addEventListener('click', () => {
      if (checked) return;
      selected = button.dataset.reviewOption;
      render();
    }));
    root.querySelector('[data-review-check]').addEventListener('click', () => {
      const option = question.options.find((o) => o.id === selected);
      if (!option) return;
      checked = true;
      answers[index] = { questionId: question.id, selected: option.id, correct: Boolean(option.correct) };
      render();
      root.querySelector('[data-review-feedback]').innerHTML = `<span class="result-stamp ${option.correct ? 'good' : 'bad'}">${option.correct ? 'CORRECT' : 'NOT QUITE'}</span><p>${escapeHtml(question.explanation)}</p>`;
    });
    const next = root.querySelector('[data-review-next]');
    if (next) next.addEventListener('click', () => {
      if (index < questions.length - 1) {
        index += 1;
        selected = null;
        checked = false;
        render();
      } else {
        renderResult();
      }
    });
  }

  function renderResult() {
    const total = questions.length;
    const correct = answers.filter((answer) => answer && answer.correct).length;
    const score = total ? Math.round((correct / total) * 100) : 0;
    root.innerHTML = `
      <div class="stage-head-card review-head">
        <div class="section-kicker">Review result</div>
        <h2>${correct} / ${total} correct · ${score}%</h2>
        <p class="lead-copy">${score >= 90 ? 'Strong recall. Only evidence across independent work should move you to mastery.' : score >= 70 ? 'The core idea is within reach; the gaps below are useful, not shameful.' : 'This is a signal to revisit the chapter using a hint-guided replay. Mastery is earned over more than one check.'}</p>
      </div>
      <div class="review-top-grid">
        <section class="review-card">
          <div class="section-kicker">Your answers</div>
          ${answers.map((answer) => {
            const q = questions.find((x) => x.id === answer.questionId);
            return `<div class="review-answer ${answer.correct ? 'ok' : 'bad'}"><span>${answer.correct ? '✓' : '×'}</span><p><strong>${escapeHtml(q?.prompt)}</strong><br>${escapeHtml(q?.explanation)}</p></div>`;
          }).join('')}
        </section>
        <section class="review-card">
          <div class="section-kicker">Skill map before update</div>
          ${(chapter.skills || []).map((skillId) => skillRow(skillId, progress)).join('')}
          <p class="microcopy">Updating records evidence, may lower a level after a failed review, and schedules an interval review.</p>
        </section>
      </div>
      <div class="action-row">
        <button class="btn btn-primary btn-big" type="button" data-review-finish data-testid="review-finish">Update Skill Map & Schedule Review</button>
      </div>
      <div class="task-feedback" data-review-final role="status"></div>`;
    root.querySelector('[data-review-finish]').addEventListener('click', () => {
      if (finished) return;
      finished = true;
      ctx.completeReviewStage(chapter, { score, correct, total, answers });
    });
  }

  render();
}
