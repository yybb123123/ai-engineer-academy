import { escapeHtml, bar } from './dom.js';
import { SKILLS, LEVELS } from './progress.js';
import { STAGE_LABELS } from './mission-meta.js';

function skillRow(skillId, progress) {
  const skill = SKILLS.find((s) => s.id === skillId);
  if (!skill) return '';
  const level = progress.skills[skillId]?.level || 0;
  return `<div class="review-skill-row"><div><strong>${escapeHtml(skill.name)}</strong><small>${escapeHtml(skill.zh)} · ${escapeHtml(LEVELS[level].code)}</small></div>${bar(level, 5, 'bar-teal')}<span class="level-number">等级 ${level}</span></div>`;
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
      return `<div class="review-evidence-row"><span>${escapeHtml(STAGE_LABELS[stage] || stage.toUpperCase())}</span><strong>${state.score !== undefined ? state.score + '%' : '已完成'}</strong></div>`;
    }).filter(Boolean);
    root.innerHTML = `
      <div class="stage-head-card review-head">
        <div class="section-kicker">复盘 · ${escapeHtml(chapter.review.title)}</div>
        <h2>这次任务让你掌握了什么？</h2>
        <p class="lead-copy">你来这里不是证明自己背下了术语，而是说出证据、发现缺口，并决定下一步复习什么。</p>
        ${replaying ? '<div class="callout-neutral compact">重玩模式：本次复盘已完成。再次复盘会改变你的技能证据。</div>' : ''}
      </div>
      <div class="review-top-grid">
        <section class="review-card">
          <div class="section-kicker">本章技能</div>
          ${(chapter.skills || []).map((skillId) => skillRow(skillId, progress)).join('')}
          <div class="section-kicker spaced">本章学习记录</div>
          ${stageRows.length ? stageRows.join('') : '<p class="microcopy">尚未记录已完成阶段。</p>'}
        </section>
        <section class="review-card">
          <div class="section-kicker">复盘问题</div>
          ${(chapter.review.reflectionPrompts || []).map((prompt) => `<blockquote class="reflection-question">${escapeHtml(prompt)}</blockquote>`).join('')}
        </section>
      </div>
      <section class="knowledge-check">
        <div class="check-progress"><span>知识测验</span><strong>${index + 1} / ${questions.length}</strong></div>
        <h3>${escapeHtml(question.prompt)}</h3>
        <div class="choice-list">${question.options.map((option) => `<button class="option-card ${selected === option.id ? 'is-selected' : ''} ${checked && option.correct ? 'is-correct' : ''}" type="button" data-review-option="${escapeHtml(option.id)}" data-testid="review-option-${escapeHtml(question.id)}-${escapeHtml(option.id)}" ${checked ? 'disabled' : ''}><span class="option-marker">${selected === option.id ? '●' : '○'}</span><span>${escapeHtml(option.text)}</span></button>`).join('')}</div>
        <div class="action-row">
          <button class="btn btn-primary" type="button" data-review-check data-testid="review-check" ${!selected || checked ? 'disabled' : ''}>检查答案</button>
          ${checked ? `<button class="btn btn-primary" type="button" data-review-next data-testid="review-next">${index === questions.length - 1 ? '查看复盘结果' : '下一题'}</button>` : ''}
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
      root.querySelector('[data-review-feedback]').innerHTML = `<span class="result-stamp ${option.correct ? 'good' : 'bad'}">${option.correct ? '正确' : '不太对'}</span><p>${escapeHtml(question.explanation)}</p>`;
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
        <div class="section-kicker">复盘结果</div>
        <h2>${correct} / ${total} 正确 · ${score}%</h2>
        <p class="lead-copy">${score >= 90 ? "你已能较好地回忆核心知识。达到掌握级别还需要在不同独立任务中证明应用能力。" : score >= 70 ? "你已经接近正确理解。下面列出的知识缺口可以帮助你确定接下来的复习重点。" : "这是一个信号：借助提示重玩来重新学习本章。熟练掌握需要通过不止一次检查来获得。"}</p>
      </div>
      <div class="review-top-grid">
        <section class="review-card">
          <div class="section-kicker">你的答案</div>
          ${answers.map((answer) => {
            const q = questions.find((x) => x.id === answer.questionId);
            return `<div class="review-answer ${answer.correct ? 'ok' : 'bad'}"><span>${answer.correct ? '✓' : '×'}</span><p><strong>${escapeHtml(q?.prompt)}</strong><br>${escapeHtml(q?.explanation)}</p></div>`;
          }).join('')}
        </section>
        <section class="review-card">
          <div class="section-kicker">更新前的技能掌握地图</div>
          ${(chapter.skills || []).map((skillId) => skillRow(skillId, progress)).join('')}
          <p class="microcopy">更新会记录证据，复盘未通过时可能降低等级，并安排一次间隔复习。</p>
        </section>
      </div>
      <div class="action-row">
        <button class="btn btn-primary btn-big" type="button" data-review-finish data-testid="review-finish">更新技能地图并安排复盘</button>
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
