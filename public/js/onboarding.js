import { escapeHtml } from './dom.js';
import { portrait } from './art.js';
import {
  SKILLS, LEVELS, ONBOARDING_STEPS, profileComplete, applyDiagnostic,
  introduceSkills, setOnboardingStep, nextAction
} from './progress.js';

function onboardingShell(ctx, body, activeStep) {
  const steps = ['welcome', 'profile', 'assessment', 'tutorial'];
  const activeIndex = Math.max(0, steps.indexOf(activeStep));
  const activeLabel = activeStep ? (ONBOARDING_STEPS.find((step) => step.id === activeStep)?.label || '现场') : '现场';
  return `<div class="onboarding-view">
    <div class="onboarding-shell">
      <div class="onboarding-topline"><div class="kicker">第一天 · AI ENGINEER ACADEMY</div><span>${escapeHtml(activeLabel)} · 本地模拟优先</span></div>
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
        <div class="kicker">新的阶段开始</div>
        <h1>你是新来的<em>学徒</em>。</h1>
        <p class="lead-copy">欢迎来到 AI Engineer Academy。你会在一间漫画化的工作室中，通过真实工程任务，逐步掌握从 LLM 调用到最终 AI 产品的完整能力。</p>
        <p>没有选择题模板，也没有只有“下一步”的假游戏。每一章都包含剧情、学习、练习、挑战、实验和复盘；你要搭建系统、读日志、跑实验、做取舍。</p>
        <div class="welcome-points">
          <div><strong>01 · 学习</strong><span>概念精炼、直观，并立即投入使用。</span></div>
          <div><strong>02 · 构建</strong><span>卡牌、节点式工作流、评测、安全审查和一个可运行的原型。</span></div>
          <div><strong>03 · 证明</strong><span>技能分为 0–5 级。等级来自证据，而不是点击。</span></div>
        </div>
        <div class="action-row"><button class="btn btn-primary btn-huge" type="button" data-start-onboarding data-testid="start-onboarding">开始 <span aria-hidden="true">→</span></button></div>
        <p class="microcopy">你的进度保存在这台 Mac 上。无需账号、云服务或 API 密钥。新手引导约需 15 分钟。</p>
      </div>
      <div class="welcome-art">
        <div class="art-pair">
          <figure class="art-card">${portrait('ward', { accent: '#2E6C71', label: 'Dr. Elias Ward 插画' })}<figcaption><strong>Dr. Ward</strong><span>你的资深工程师</span></figcaption></figure>
          <figure class="art-card art-card-offset">${portrait('kilo', { accent: '#D9552F', label: 'Kilo 实验台机器人插画' })}<figcaption><strong>Kilo</strong><span>工作室实验台机器人</span></figcaption></figure>
        </div>
        <div class="welcome-note"><strong>工作室守则</strong><p>“拿不准时，读执行记录。”</p></div>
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
    { id: 'new', label: '刚开始接触', desc: '我熟悉电脑操作，但还没有写过代码。' },
    { id: 'some', label: '写过一些代码', desc: '我跟着教程做过练习，或写过小脚本。' },
    { id: 'working', label: '在职程序员', desc: '我能构建项目并阅读代码，但 AI 工程对我来说还是新领域。' },
    { id: 'ai-curious', label: '用过 AI API', desc: '我之前调用过模型 API；我想要一条系统的学习路径。' }
  ];
  view.innerHTML = onboardingShell(ctx, `
    <div class="onboarding-card">
      <div class="kicker">档案</div>
      <h1>工作室该怎么称呼你？</h1>
      <p class="lead-copy">这些回答只用于调整你的学习背景。它们保存在本地，绝不会发送给导师或任何 API。</p>
      <form class="profile-form" data-profile-form novalidate>
        <label class="field"><span>姓名（可选）</span><input type="text" maxlength="60" data-testid="profile-name" name="name" value="${escapeHtml(learner.name || '')}" placeholder="学徒"></label>
        <fieldset class="profile-fieldset"><legend>你之前写过多少代码？</legend>
          <div class="radio-cards">${experienceOptions.map((option) => `<label class="radio-card"><input type="radio" name="codingExperience" value="${escapeHtml(option.id)}" data-testid="profile-experience-${escapeHtml(option.id)}" ${learner.codingExperience === option.id ? 'checked' : ''}><span><strong>${escapeHtml(option.label)}</strong><small>${escapeHtml(option.desc)}</small></span></label>`).join('')}</div>
        </fieldset>
        <label class="field"><span>你希望自己能够做什么？（可选）</span><input type="text" maxlength="160" name="goal" data-testid="profile-goal" value="${escapeHtml(learner.goal || '')}" placeholder="例如：构建一个安全的客户支持助手"></label>
        <div class="task-feedback" data-profile-feedback role="status"></div>
        <div class="action-row">
          <button class="btn btn-primary btn-big" type="submit" data-testid="profile-continue">继续到技能检查</button>
          <button class="btn btn-quiet" type="button" data-profile-back>返回</button>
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
      view.querySelector('[data-profile-feedback]').innerHTML = '<div class="callout-warn">请选择最符合你的编程经验选项。这不是考试，只用于确定学习路径。</div>';
      return;
    }
    profileComplete(ctx.progress, {
      name: String(data.get('name') || '').trim() || '学徒',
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
      <div class="assessment-progress"><span>快速技能定位</span><strong>${draft.index + 1} / ${questions.length}</strong></div>
      <h1>一次只问一个问题。</h1>
      <p class="lead-copy">${escapeHtml(ctx.diagnostic.intro)}</p>
      <div class="assessment-question">
        <div class="kicker">问题 ${draft.index + 1}</div>
        <h2>${escapeHtml(question.prompt)}</h2>
        <div class="choice-list" role="group" aria-label="答案选项">
          ${question.options.map((option) => `<button class="option-card ${selected === option.id ? 'is-selected' : ''}" type="button" data-assessment-option="${escapeHtml(option.id)}" data-testid="assessment-option-${escapeHtml(question.id)}-${escapeHtml(option.id)}" ${checked ? 'disabled' : ''}><span class="option-marker">${selected === option.id ? '●' : '○'}</span><span>${escapeHtml(option.text)}</span></button>`).join('')}
          <button class="option-card option-unsure ${selected === 'unsure' ? 'is-selected' : ''}" type="button" data-assessment-option="unsure" data-testid="assessment-option-${escapeHtml(question.id)}-unsure" ${checked ? 'disabled' : ''}><span class="option-marker">${selected === 'unsure' ? '●' : '○'}</span><span>还不太确定——这一项先停留在较低等级。</span></button>
        </div>
      </div>
      ${checked ? `<div class="callout-neutral"><strong>已记录。</strong><p>${selected === 'unsure' ? '这很有用。该主题将从较低等级开始。' : '这是定位估计，不是定论。后续证据可以将其调高或调低。'}</p></div>` : ''}
      <div class="action-row">
        <button class="btn btn-primary" type="button" data-assessment-check data-testid="assessment-check" ${!selected || checked ? 'disabled' : ''}>检查答案</button>
        ${checked ? `<button class="btn btn-primary" type="button" data-assessment-next data-testid="assessment-next">${draft.index === questions.length - 1 ? '查看我的起始地图' : '下一题'}</button>` : ''}
        <button class="btn btn-quiet" type="button" data-assessment-back>返回档案</button>
      </div>
      <p class="microcopy">你可以选择“还不太确定”。这是信息，不是惩罚。</p>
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
    return `<div class="placement-row"><div><strong>${escapeHtml(skill.name)}</strong><small>${escapeHtml(skill.zh)}</small></div><span class="placement-level level-${level}">等级 ${level}</span><span class="placement-label">${escapeHtml(LEVELS[level].code)}</span></div>`;
  }).join('');
  view.innerHTML = onboardingShell(ctx, `
    <div class="placement-card">
      <div class="kicker">起始地图</div>
      <h1>你的起点基于证据，而不是标签。</h1>
      <p class="lead-copy">这些是基于五道题的定位估计。没有证据的技能从 0 级开始。等级之后通过练习、挑战、实验和复盘来赢得。</p>
      <div class="placement-grid">${rows}</div>
      <div class="action-row"><button class="btn btn-primary btn-big" type="button" data-start-tutorial data-testid="start-tutorial">开始互动教程 <span aria-hidden="true">→</span></button></div>
      <p class="microcopy">你可以随时在设置中重新查看技能掌握地图。</p>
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
    { id: 'model', label: '模型', value: request.model },
    { id: 'system', label: 'System Prompt', value: request.system },
    { id: 'user', label: 'User Message', value: request.user },
    { id: 'keyLocation', label: '密钥位置', value: request.keyLocation }
  ];
  const clickable = step.kind === 'click-part';
  const options = step.kind === 'choice' ? step.options : [];
  let feedback = '';
  if (draft.checked && draft.lastCorrect) feedback = `<div class="callout-success"><strong>正确。</strong><p>${escapeHtml(step.success)}</p></div>`;
  else if (draft.lastCorrect === false) {
    const selectedOption = options.find((o) => o.id === draft.selected);
    feedback = `<div class="callout-warn"><strong>还不太对。</strong><p>${escapeHtml(selectedOption?.feedback || step.retry || '再看一遍请求，换一个部分试试。')}</p></div>`;
  }
  view.innerHTML = onboardingShell(ctx, `
    <div class="tutorial-card">
      <div class="assessment-progress"><span>${escapeHtml(tutorial.title.toUpperCase())}</span><strong>${draft.index + 1} / ${tutorial.steps.length}</strong></div>
      <h1>${escapeHtml(tutorial.title)}</h1>
      <p class="lead-copy">${escapeHtml(tutorial.intro)}</p>
      <div class="tutorial-request ${clickable ? 'is-clickable' : ''}">
        <div class="tutorial-request-head"><span class="kicker">请求检查台 · 模拟数据</span><span class="sim-pill">不调用 API</span></div>
        <div class="request-field-grid">${fields.map((field) => clickable
          ? `<button class="request-field ${draft.selected === field.id ? 'is-selected' : ''}" type="button" data-tutorial-part="${escapeHtml(field.id)}" data-testid="tutorial-part-${escapeHtml(field.id)}" ${draft.checked ? 'disabled' : ''} aria-pressed="${draft.selected === field.id}"><span>${escapeHtml(field.label)}</span><code>${escapeHtml(field.value)}</code>${draft.selected === field.id ? '<span class="field-marker">已选中</span>' : ''}</button>`
          : `<div class="request-field static"><span>${escapeHtml(field.label)}</span><code>${escapeHtml(field.value)}</code></div>`).join('')}</div>
      </div>
      <div class="tutorial-step">
        <div class="kicker">任务 ${draft.index + 1}</div>
        <h2>${escapeHtml(step.prompt)}</h2>
        ${clickable ? '<p class="microcopy">点击上方请求中的一个字段，然后按“检查”。</p>' : `<div class="choice-list">${options.map((option) => `<button class="option-card ${draft.selected === option.id ? 'is-selected' : ''}" type="button" data-tutorial-choice="${escapeHtml(option.id)}" data-testid="tutorial-choice-${escapeHtml(option.id)}" ${draft.checked ? 'disabled' : ''}><span class="option-marker">${draft.selected === option.id ? '●' : '○'}</span><span>${escapeHtml(option.label)}</span></button>`).join('')}</div>`}
      </div>
      ${feedback}
      <div class="action-row">
        ${!draft.checked ? `<button class="btn btn-primary" type="button" data-tutorial-check data-testid="tutorial-check" ${!draft.selected ? 'disabled' : ''}>检查</button>` : ''}
        ${draft.checked ? `<button class="btn btn-primary btn-big" type="button" ${draft.index === tutorial.steps.length - 1 ? 'data-begin-mission data-testid="begin-mission"' : 'data-tutorial-next data-testid="tutorial-next"'}>${draft.index === tutorial.steps.length - 1 ? '开始任务 00' : '下一步教程'}</button>` : ''}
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
    <div class="onboarding-topline"><div class="kicker">第一天 · 现场训练</div><span>${done ? '新手引导已完成' : '任务 00 进行中'}</span></div>
    <div class="field-return-card">
      <div class="kicker">${done ? '你已进入现场' : '你的第一个阶段'}</div>
      <h1>${done ? '这间工作室属于你了。' : '继续推进任务。'}</h1>
      <p class="lead-copy">${done ? "你已完成新手引导路径。可以选择章节、回访复盘，或查看学习成果。" : '你正在进行任务 00。继续学习按钮会回到你当前应该完成的确切阶段；不需要自己猜下一步。'}</p>
      <div class="path-mini">${ONBOARDING_STEPS.map((s) => {
        const idx = ONBOARDING_STEPS.findIndex((x) => x.id === ctx.progress.onboarding.step);
        const j = ONBOARDING_STEPS.findIndex((x) => x.id === s.id);
        return `<div class="${j < idx ? 'done' : j === idx ? 'current' : ''}"><span>${j < idx ? '✓' : String(j + 1).padStart(2, '0')}</span>${escapeHtml(s.label)}</div>`;
      }).join('')}</div>
      <div class="action-row"><a class="btn btn-primary btn-big" href="${escapeHtml(next.route)}" data-testid="onboarding-continue">继续学习 <span aria-hidden="true">→</span></a><a class="btn btn-quiet" href="#/">首页</a></div>
    </div>
  </div></div>`;
}
