import { escapeHtml } from './dom.js';
import { portrait } from './art.js';
import {
  SKILLS, LEVELS, ONBOARDING_STEPS, profileComplete, applyDiagnostic,
  introduceSkills, setOnboardingStep, nextAction
} from './progress.js';

function onboardingShell(ctx, body, activeStep) {
  const steps = ['welcome', 'profile', 'assessment', 'tutorial'];
  const activeIndex = Math.max(0, steps.indexOf(activeStep));
  return `<div class="onboarding-view">
    <div class="onboarding-shell">
      <div class="onboarding-topline"><div class="kicker">FIRST DAY · AI ENGINEER ACADEMY</div><span>${escapeHtml(activeStep || 'field')} · local simulation first</span></div>
      <ol class="onboarding-steps">${steps.map((id, i) => {
        const label = ONBOARDING_STEPS.find((s) => s.id === id)?.label || id;
        return `<li class="${i < activeIndex ? 'done' : i === activeIndex ? 'current' : ''}"><span>${i < activeIndex ? '✓' : String(i + 1).padStart(2, '0')}</span>${escapeHtml(label)}</li>`;
      }).join('')}</ol>
      ${body}
    </div>
  </div>`;
}

export function renderOnboardingView(view, ctx) {
  const { progress } = ctx;
  const step = progress.onboarding.step;
  if (ctx.ui.assessmentResult && step === 'tutorial') {
    renderPlacement(view, ctx);
    return;
  }
  if (step === 'welcome') renderWelcome(view, ctx);
  else if (step === 'profile') renderProfile(view, ctx);
  else if (step === 'assessment') renderAssessment(view, ctx);
  else if (step === 'tutorial') renderTutorial(view, ctx);
  else renderFieldPath(view, ctx);
}

function renderWelcome(view, ctx) {
  view.innerHTML = onboardingShell(ctx, `
    <div class="welcome-grid">
      <div class="welcome-copy">
        <div class="kicker">A NEW SHIFT BEGINS</div>
        <h1>You are the new <em>apprentice</em>.</h1>
        <p class="lead-copy">欢迎来到 AI Engineer Academy。你会在一间漫画化的工作室中，通过真实工程任务，逐步掌握从 LLM 调用到最终 AI 产品的完整能力。</p>
        <p>没有选择题模板，也没有只有“Next”的假游戏。每一章都包含 Story、Learn、Practice、Challenge、Lab 和 Review；你要搭建系统、读日志、跑实验、做取舍。</p>
        <div class="welcome-points">
          <div><strong>01 · Learn</strong><span>Concepts are small, visual, and immediately used.</span></div>
          <div><strong>02 · Build</strong><span>Cards, node rigs, evals, security reviews, and a working prototype.</span></div>
          <div><strong>03 · Prove</strong><span>Skills are levels 0–5. Levels come from evidence, not clicks.</span></div>
        </div>
        <div class="action-row"><button class="btn btn-primary btn-huge" type="button" data-start-onboarding data-testid="start-onboarding">Start <span aria-hidden="true">→</span></button></div>
        <p class="microcopy">Your progress stays on this Mac. No account, cloud, or API key is required. About 15 minutes of onboarding.</p>
      </div>
      <div class="welcome-art">
        <div class="art-pair">
          <figure class="art-card">${portrait('ward', { accent: '#2E6C71', label: 'Dr. Elias Ward illustration' })}<figcaption><strong>Dr. Ward</strong><span>Your senior engineer</span></figcaption></figure>
          <figure class="art-card art-card-offset">${portrait('kilo', { accent: '#D9552F', label: 'Kilo bench bot illustration' })}<figcaption><strong>Kilo</strong><span>Studio bench bot</span></figcaption></figure>
        </div>
        <div class="welcome-note"><strong>Studio rule</strong><p>“When unsure, read the trace.”</p></div>
      </div>
    </div>`, 'welcome');
  view.querySelector('[data-start-onboarding]').addEventListener('click', () => {
    setOnboardingStep(ctx.progress, 'profile');
    ctx.save();
    ctx.rerender();
  });
}

function renderProfile(view, ctx) {
  const learner = ctx.progress.learner || {};
  const experienceOptions = [
    { id: 'new', label: 'New to this', desc: 'I am comfortable using a computer, but have not written code yet.' },
    { id: 'some', label: 'Some coding', desc: 'I have followed tutorials or written small scripts.' },
    { id: 'working', label: 'Working programmer', desc: 'I can build projects and read code, but AI engineering is new.' },
    { id: 'ai-curious', label: 'I have used AI APIs', desc: 'I have called a model API before; I want a systematic path.' }
  ];
  view.innerHTML = onboardingShell(ctx, `
    <div class="onboarding-card">
      <div class="kicker">PROFILE</div>
      <h1>What should the studio call you?</h1>
      <p class="lead-copy">These answers only shape your learning context. They are stored locally and are never sent to the tutor or any API.</p>
      <form class="profile-form" data-profile-form novalidate>
        <label class="field"><span>Name (optional)</span><input type="text" maxlength="60" data-testid="profile-name" name="name" value="${escapeHtml(learner.name || '')}" placeholder="Apprentice"></label>
        <fieldset class="profile-fieldset"><legend>How much coding have you done before?</legend>
          <div class="radio-cards">${experienceOptions.map((option) => `<label class="radio-card"><input type="radio" name="codingExperience" value="${escapeHtml(option.id)}" data-testid="profile-experience-${escapeHtml(option.id)}" ${learner.codingExperience === option.id ? 'checked' : ''}><span><strong>${escapeHtml(option.label)}</strong><small>${escapeHtml(option.desc)}</small></span></label>`).join('')}</div>
        </fieldset>
        <label class="field"><span>What do you want to be able to do? (optional)</span><input type="text" maxlength="160" name="goal" data-testid="profile-goal" value="${escapeHtml(learner.goal || '')}" placeholder="Example: build a safe customer-support assistant"></label>
        <div class="task-feedback" data-profile-feedback role="status"></div>
        <div class="action-row">
          <button class="btn btn-primary btn-big" type="submit" data-testid="profile-continue">Continue to Skill Check</button>
          <button class="btn btn-quiet" type="button" data-profile-back>Back</button>
        </div>
      </form>
    </div>`, 'profile');
  view.querySelector('[data-profile-back]').addEventListener('click', () => {
    setOnboardingStep(ctx.progress, 'welcome');
    ctx.save();
    ctx.rerender();
  });
  view.querySelector('[data-profile-form]').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const experience = String(data.get('codingExperience') || '');
    if (!experience) {
      view.querySelector('[data-profile-feedback]').innerHTML = '<div class="callout-warn">Choose the coding-experience option that best fits you. This is not a test; it only sets the path.</div>';
      return;
    }
    profileComplete(ctx.progress, {
      name: String(data.get('name') || '').trim() || 'Apprentice',
      codingExperience: experience,
      goal: String(data.get('goal') || '').trim()
    });
    ctx.save();
    ctx.rerender();
  });
}

function currentAssessmentDraft(progress) {
  if (!progress.onboarding.assessmentDraft || typeof progress.onboarding.assessmentDraft.index !== 'number') {
    progress.onboarding.assessmentDraft = { index: 0, answers: {}, checked: false };
  }
  return progress.onboarding.assessmentDraft;
}

function renderAssessment(view, ctx) {
  const questions = ctx.diagnostic.questions;
  const draft = currentAssessmentDraft(ctx.progress);
  const question = questions[Math.min(draft.index, questions.length - 1)];
  const selected = draft.answers[question.id] || null;
  const checked = Boolean(draft.checked);
  view.innerHTML = onboardingShell(ctx, `
    <div class="assessment-card">
      <div class="assessment-progress"><span>QUICK SKILL PLACEMENT</span><strong>${draft.index + 1} / ${questions.length}</strong></div>
      <h1>One question at a time.</h1>
      <p class="lead-copy">${escapeHtml(ctx.diagnostic.intro)}</p>
      <div class="assessment-question">
        <div class="kicker">QUESTION ${draft.index + 1}</div>
        <h2>${escapeHtml(question.prompt)}</h2>
        <div class="choice-list" role="group" aria-label="Answer options">
          ${question.options.map((option) => `<button class="option-card ${selected === option.id ? 'is-selected' : ''}" type="button" data-assessment-option="${escapeHtml(option.id)}" data-testid="assessment-option-${escapeHtml(question.id)}-${escapeHtml(option.id)}" ${checked ? 'disabled' : ''}><span class="option-marker">${selected === option.id ? '●' : '○'}</span><span>${escapeHtml(option.text)}</span></button>`).join('')}
          <button class="option-card option-unsure ${selected === 'unsure' ? 'is-selected' : ''}" type="button" data-assessment-option="unsure" data-testid="assessment-option-${escapeHtml(question.id)}-unsure" ${checked ? 'disabled' : ''}><span class="option-marker">${selected === 'unsure' ? '●' : '○'}</span><span>Not sure yet — leave this one at an earlier level.</span></button>
        </div>
      </div>
      ${checked ? `<div class="callout-neutral"><strong>Recorded.</strong><p>${selected === 'unsure' ? 'That is useful. This topic will start at an earlier level.' : 'This is a placement estimate, not a verdict. Later evidence can raise or lower it.'}</p></div>` : ''}
      <div class="action-row">
        <button class="btn btn-primary" type="button" data-assessment-check data-testid="assessment-check" ${!selected || checked ? 'disabled' : ''}>Check answer</button>
        ${checked ? `<button class="btn btn-primary" type="button" data-assessment-next data-testid="assessment-next">${draft.index === questions.length - 1 ? 'See my starting map' : 'Next question'}</button>` : ''}
        <button class="btn btn-quiet" type="button" data-assessment-back>Back to profile</button>
      </div>
      <p class="microcopy">You can answer “Not sure yet”. It is information, not a penalty.</p>
    </div>`, 'assessment');
  view.querySelectorAll('[data-assessment-option]').forEach((button) => button.addEventListener('click', () => {
    if (checked) return;
    draft.answers[question.id] = button.dataset.assessmentOption;
    draft.checked = false;
    ctx.save();
    ctx.rerender();
  }));
  view.querySelector('[data-assessment-check]').addEventListener('click', () => {
    if (!selected) return;
    draft.checked = true;
    ctx.save();
    ctx.rerender();
  });
  const next = view.querySelector('[data-assessment-next]');
  if (next) next.addEventListener('click', () => {
    if (draft.index >= questions.length - 1) {
      const answers = { ...draft.answers };
      applyDiagnostic(ctx.progress, ctx.diagnostic, answers, Date.now());
      delete ctx.progress.onboarding.assessmentDraft;
      ctx.save();
      ctx.ui.assessmentResult = { applied: true };
      ctx.rerender();
    } else {
      draft.index += 1;
      draft.checked = false;
      ctx.save();
      ctx.rerender();
    }
  });
  view.querySelector('[data-assessment-back]').addEventListener('click', () => {
    setOnboardingStep(ctx.progress, 'profile');
    ctx.save();
    ctx.rerender();
  });
}

function renderPlacement(view, ctx) {
  const rows = SKILLS.map((skill) => {
    const level = ctx.progress.skills[skill.id]?.level || 0;
    return `<div class="placement-row"><div><strong>${escapeHtml(skill.name)}</strong><small>${escapeHtml(skill.zh)}</small></div><span class="placement-level level-${level}">L${level}</span><span class="placement-label">${escapeHtml(LEVELS[level].code)}</span></div>`;
  }).join('');
  view.innerHTML = onboardingShell(ctx, `
    <div class="placement-card">
      <div class="kicker">STARTING MAP</div>
      <h1>Your starting point is evidence, not a label.</h1>
      <p class="lead-copy">These are placement estimates from five questions. Skills with no evidence start at Level 0. Levels are later earned by practice, challenges, labs, and reviews.</p>
      <div class="placement-grid">${rows}</div>
      <div class="action-row"><button class="btn btn-primary btn-big" type="button" data-start-tutorial data-testid="start-tutorial">Start Interactive Tutorial <span aria-hidden="true">→</span></button></div>
      <p class="microcopy">You can revisit your skill map any time from Settings.</p>
    </div>`, 'tutorial');
  view.querySelector('[data-start-tutorial]').addEventListener('click', () => {
    ctx.ui.assessmentResult = null;
    ctx.rerender();
  });
}

function renderTutorial(view, ctx) {
  const tutorial = ctx.tutorial;
  let draft = ctx.progress.onboarding.tutorialDraft;
  if (!draft || typeof draft.index !== 'number') {
    draft = { index: 0, selected: null, checked: false, lastCorrect: null };
    ctx.progress.onboarding.tutorialDraft = draft;
  }
  const step = tutorial.steps[draft.index];
  const request = tutorial.request;
  const fields = [
    { id: 'model', label: 'Model', value: request.model },
    { id: 'system', label: 'System Prompt', value: request.system },
    { id: 'user', label: 'User Message', value: request.user },
    { id: 'keyLocation', label: 'Key Location', value: request.keyLocation }
  ];
  const clickable = step.kind === 'click-part';
  const options = step.kind === 'choice' ? step.options : [];
  let feedback = '';
  if (draft.checked && draft.lastCorrect) feedback = `<div class="callout-success"><strong>Correct.</strong><p>${escapeHtml(step.success)}</p></div>`;
  else if (draft.lastCorrect === false) {
    const selectedOption = options.find((o) => o.id === draft.selected);
    feedback = `<div class="callout-warn"><strong>Not quite yet.</strong><p>${escapeHtml(selectedOption?.feedback || step.retry || 'Look at the request again and try a different part.')}</p></div>`;
  }
  view.innerHTML = onboardingShell(ctx, `
    <div class="tutorial-card">
      <div class="assessment-progress"><span>${escapeHtml(tutorial.title.toUpperCase())}</span><strong>${draft.index + 1} / ${tutorial.steps.length}</strong></div>
      <h1>${escapeHtml(tutorial.title)}</h1>
      <p class="lead-copy">${escapeHtml(tutorial.intro)}</p>
      <div class="tutorial-request ${clickable ? 'is-clickable' : ''}">
        <div class="tutorial-request-head"><span class="kicker">REQUEST BENCH · SIMULATED</span><span class="sim-pill">NO API CALL</span></div>
        <div class="request-field-grid">${fields.map((field) => clickable
          ? `<button class="request-field ${draft.selected === field.id ? 'is-selected' : ''}" type="button" data-tutorial-part="${escapeHtml(field.id)}" data-testid="tutorial-part-${escapeHtml(field.id)}" ${draft.checked ? 'disabled' : ''} aria-pressed="${draft.selected === field.id}"><span>${escapeHtml(field.label)}</span><code>${escapeHtml(field.value)}</code>${draft.selected === field.id ? '<span class="field-marker">SELECTED</span>' : ''}</button>`
          : `<div class="request-field static"><span>${escapeHtml(field.label)}</span><code>${escapeHtml(field.value)}</code></div>`).join('')}</div>
      </div>
      <div class="tutorial-step">
        <div class="kicker">TASK ${draft.index + 1}</div>
        <h2>${escapeHtml(step.prompt)}</h2>
        ${clickable ? '<p class="microcopy">Click one field in the request above, then press Check.</p>' : `<div class="choice-list">${options.map((option) => `<button class="option-card ${draft.selected === option.id ? 'is-selected' : ''}" type="button" data-tutorial-choice="${escapeHtml(option.id)}" data-testid="tutorial-choice-${escapeHtml(option.id)}" ${draft.checked ? 'disabled' : ''}><span class="option-marker">${draft.selected === option.id ? '●' : '○'}</span><span>${escapeHtml(option.label)}</span></button>`).join('')}</div>`}
      </div>
      ${feedback}
      <div class="action-row">
        ${!draft.checked ? `<button class="btn btn-primary" type="button" data-tutorial-check data-testid="tutorial-check" ${!draft.selected ? 'disabled' : ''}>Check</button>` : ''}
        ${draft.checked ? `<button class="btn btn-primary btn-big" type="button" ${draft.index === tutorial.steps.length - 1 ? 'data-begin-mission data-testid="begin-mission"' : 'data-tutorial-next data-testid="tutorial-next"'}>${draft.index === tutorial.steps.length - 1 ? 'Begin Mission 00' : 'Next Tutorial Step'}</button>` : ''}
      </div>
    </div>`, 'tutorial');
  view.querySelectorAll('[data-tutorial-part], [data-tutorial-choice]').forEach((button) => button.addEventListener('click', () => {
    if (draft.checked) return;
    draft.selected = button.dataset.tutorialPart || button.dataset.tutorialChoice;
    draft.lastCorrect = null;
    ctx.save();
    ctx.rerender();
  }));
  const check = view.querySelector('[data-tutorial-check]');
  if (check) check.addEventListener('click', () => {
    const correct = clickable
      ? draft.selected === step.target
      : Boolean(options.find((o) => o.id === draft.selected)?.correct);
    draft.lastCorrect = correct;
    draft.checked = correct;
    ctx.save();
    ctx.rerender();
  });
  const next = view.querySelector('[data-tutorial-next]');
  if (next) next.addEventListener('click', () => {
    draft.index += 1;
    draft.selected = null;
    draft.checked = false;
    draft.lastCorrect = null;
    ctx.save();
    ctx.rerender();
  });
  const begin = view.querySelector('[data-begin-mission]');
  if (begin) begin.addEventListener('click', () => {
    ctx.progress.onboarding.tutorialDone = true;
    delete ctx.progress.onboarding.tutorialDraft;
    introduceSkills(ctx.progress, ['llm_fundamentals', 'api_prompting']);
    setOnboardingStep(ctx.progress, 'firstMission');
    ctx.save();
    ctx.navigate('#/chapter/ch00/story');
  });
}

function renderFieldPath(view, ctx) {
  const next = nextAction(ctx.progress, ctx.chapters);
  const done = ctx.progress.onboarding.step === 'done';
  view.innerHTML = `<div class="onboarding-view"><div class="onboarding-shell">
    <div class="onboarding-topline"><div class="kicker">FIRST DAY · FIELD TRAINING</div><span>${done ? 'Onboarding complete' : 'Mission 00 in progress'}</span></div>
    <div class="field-return-card">
      <div class="kicker">${done ? 'YOU ARE IN THE FIELD' : 'YOUR FIRST SHIFT'}</div>
      <h1>${done ? 'The studio is yours.' : 'Keep the mission moving.'}</h1>
      <p class="lead-copy">${done ? 'You have completed the onboarding path. Choose a chapter, revisit a review, or open your portfolio.' : '你正在进行 Mission 00。继续学习按钮会回到你当前应该完成的确切阶段；不需要自己猜下一步。'}</p>
      <div class="path-mini">${ONBOARDING_STEPS.map((s) => {
        const idx = ONBOARDING_STEPS.findIndex((x) => x.id === ctx.progress.onboarding.step);
        const j = ONBOARDING_STEPS.findIndex((x) => x.id === s.id);
        return `<div class="${j < idx ? 'done' : j === idx ? 'current' : ''}"><span>${j < idx ? '✓' : String(j + 1).padStart(2, '0')}</span>${escapeHtml(s.label)}</div>`;
      }).join('')}</div>
      <div class="action-row"><a class="btn btn-primary btn-big" href="${escapeHtml(next.route)}" data-testid="onboarding-continue">Continue Learning <span aria-hidden="true">→</span></a><a class="btn btn-quiet" href="#/">Home</a></div>
    </div>
  </div></div>`;
}
