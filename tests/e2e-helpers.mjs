import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createProgress, markStageComplete, introduceSkills, applyOutcome, setOnboardingStep,
  firstIncompleteStage
} from '../public/js/progress.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CH_IDS = ['ch00', 'ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07', 'ch08', 'ch09'];
export const chapterById = Object.fromEntries(CH_IDS.map((id) => [
  id,
  JSON.parse(fs.readFileSync(path.join(ROOT, 'curriculum/chapters', `${id}.json`), 'utf8'))
]));

export function pause(page, ms = 40) {
  return page.waitForTimeout(ms);
}

export const touchPages = new WeakSet();

async function activate(page, locator) {
  if (touchPages.has(page)) await locator.tap();
  else await locator.click();
}

export async function click(page, selector) {
  await activate(page, page.locator(selector).first());
  await pause(page, 35);
}

export function seedForChapter(targetId, currentStages = []) {
  const p = createProgress();
  p.learner = { name: '测试学员', codingExperience: 'some', goal: '构建安全的 AI 系统' };
  p.onboarding = { step: 'done', profileDone: true, assessmentDone: true, tutorialDone: true, completedAt: Date.now() };
  for (const id of CH_IDS) {
    if (id === targetId) break;
    for (const stage of ['story', 'learn', 'practice', 'challenge', 'lab', 'review']) {
      markStageComplete(p, id, stage, { score: 100, summary: '测试种子' });
    }
  }
  const target = chapterById[targetId];
  if (currentStages.includes('story')) markStageComplete(p, targetId, 'story', { summary: target.story.premise });
  if (currentStages.includes('learn')) {
    introduceSkills(p, target.skills);
    markStageComplete(p, targetId, 'learn', { summary: target.learnOutcomes.join(' · ') });
  }
  for (const stage of ['practice', 'challenge', 'lab', 'review']) {
    if (currentStages.includes(stage)) markStageComplete(p, targetId, stage, { score: 100, summary: '测试种子' });
  }
  return p;
}

export function seedAllChapters() {
  const p = createProgress();
  p.learner = { name: '测试学员', codingExperience: 'some', goal: '构建安全的 AI 系统' };
  p.onboarding = { step: 'done', profileDone: true, assessmentDone: true, tutorialDone: true, completedAt: Date.now() };
  for (const id of CH_IDS) {
    for (const stage of ['story', 'learn', 'practice', 'challenge', 'lab', 'review']) {
      markStageComplete(p, id, stage, { score: 100, summary: '测试种子' });
    }
  }
  return p;
}

export async function injectProgress(page, progress) {
  await page.addInitScript(([key, value]) => {
    localStorage.setItem(key, value);
  }, ['aie-academy-progress-v1', JSON.stringify(progress)]);
}

export async function gotoHash(page, hash) {
  await page.evaluate((value) => { location.hash = value; }, hash);
}

export async function waitStage(page, stage) {
  await page.waitForSelector(`[data-testid="stage-tab-${stage}"].is-current`, { timeout: 12000 });
}

export async function nextStage(page, next) {
  const button = page.locator('[data-testid="stage-next"]');
  await button.waitFor({ state: 'visible' });
  await activate(page, button);
  if (next) await waitStage(page, next);
  await pause(page);
}

export async function completeOnboarding(page) {
  await page.waitForSelector('[data-testid="start-onboarding"]');
  await click(page, '[data-testid="start-onboarding"]');
  await page.waitForSelector('[data-testid="profile-name"]');
  await page.fill('[data-testid="profile-name"]', '测试学员');
  await click(page, '[data-testid="profile-experience-new"]');
  await click(page, '[data-testid="profile-continue"]');
  await page.waitForSelector('[data-testid="assessment-option-d1-b"]');
  const correct = { d1: 'b', d2: 'b', d3: 'a', d4: 'b', d5: 'b' };
  for (const [q, opt] of Object.entries(correct)) {
    await click(page, `[data-testid="assessment-option-${q}-${opt}"]`);
    await click(page, '[data-testid="assessment-check"]');
    await click(page, '[data-testid="assessment-next"]');
  }
  await page.waitForSelector('[data-testid="start-tutorial"]');
  await click(page, '[data-testid="start-tutorial"]');
  await page.waitForSelector('[data-testid="tutorial-part-system"]');
  await click(page, '[data-testid="tutorial-part-system"]');
  await click(page, '[data-testid="tutorial-check"]');
  await click(page, '[data-testid="tutorial-next"]');
  await page.waitForSelector('[data-testid="tutorial-part-user"]');
  await click(page, '[data-testid="tutorial-part-user"]');
  await click(page, '[data-testid="tutorial-check"]');
  await click(page, '[data-testid="tutorial-next"]');
  await page.waitForSelector('[data-testid="tutorial-choice-server"]');
  await click(page, '[data-testid="tutorial-choice-server"]');
  await click(page, '[data-testid="tutorial-check"]');
  await click(page, '[data-testid="begin-mission"]');
  await page.waitForSelector('[data-testid="story-next"]');
}

export async function completeStory(page, chapter) {
  await page.waitForSelector('.story-stage');
  for (let i = 0; i < chapter.story.panels.length - 1; i += 1) {
    await click(page, '[data-testid="story-next"]');
  }
  await click(page, '[data-testid="story-accept"]');
  await page.waitForSelector('.story-stage .completion-banner');
}

export async function completeLearn(page, chapter) {
  await page.waitForSelector('.learn-view');
  for (const id of chapter.learn.conceptIds) {
    await click(page, `[data-testid="learn-concept-${id}"]`);
  }
  const interactive = chapter.learn.interactive;
  if (interactive.type === 'requestXray') {
    for (const part of interactive.parts) await click(page, `[data-testid="xray-${part.id}"]`);
  } else if (interactive.type === 'loopStepper') {
    for (let i = 0; i < interactive.steps.length - 1; i += 1) await click(page, '[data-testid="loop-step"]');
  } else if (interactive.type === 'tradeoffDials') {
    for (const task of interactive.tasks) await click(page, `[data-testid="tradeoff-task-${task.id}"]`);
  } else if (interactive.type === 'schemaXray') {
    for (const sample of interactive.samples) await click(page, `[data-testid="schema-sample-${sample.id}"]`);
  } else if (interactive.type === 'contextBar') {
    await click(page, '[data-testid="context-add"]');
    await click(page, '[data-testid="context-pin"]');
    await click(page, '[data-testid="context-summarize"]');
    await click(page, '[data-testid="context-test"]');
  } else if (interactive.type === 'miniChoice') {
    const correct = interactive.options.find((o) => o.correct);
    await click(page, `[data-testid="mini-choice-${correct.id}"]`);
  } else if (interactive.type === 'archMini') {
    await click(page, '[data-testid="arch-single"]');
    await click(page, '[data-testid="arch-multi"]');
  } else if (interactive.type === 'permissionLadder') {
    for (const permission of interactive.permissions.filter((p) => p.needed)) {
      await page.locator(`[data-testid="permission-${permission.id}"]`).check();
    }
    await click(page, '[data-testid="permission-test"]');
  } else if (interactive.type === 'projectTimeline') {
    for (const stage of interactive.stages) await click(page, `[data-testid="node-${stage.id}"]`);
  } else if (interactive.type === 'moduleMap') {
    for (const module of interactive.modules) await click(page, `[data-testid="node-${module.id}"]`);
  } else {
    throw new Error(`Unsupported interactive type: ${interactive.type}`);
  }
  await click(page, '[data-testid="learn-finish"]');
  await page.waitForSelector('.learn-view .completion-banner');
}

function choosePassingResource(data) {
  const settingKeys = data.settings.map((s) => s.id);
  const combos = [{}];
  for (const setting of data.settings) {
    const next = [];
    for (const combo of combos) {
      for (const option of setting.options) next.push({ ...combo, [setting.id]: option.id });
    }
    combos.splice(0, combos.length, ...next);
  }
  for (const model of data.models) {
    for (const combo of combos) {
      const chosen = data.settings.map((s) => s.options.find((o) => o.id === combo[s.id]));
      const quality = Math.min(100, model.quality + chosen.reduce((sum, o) => sum + (o.qualityDelta || 0), 0));
      const cost = Math.max(0, model.cost + chosen.reduce((sum, o) => sum + (o.costDelta || 0), 0));
      const latency = Math.max(0, model.latency + chosen.reduce((sum, o) => sum + (o.latencyDelta || 0), 0));
      if (quality >= data.constraints.minQuality && cost <= data.constraints.budget && latency <= data.constraints.maxLatency) {
        return { model, settings: combo, settingKeys };
      }
    }
  }
  throw new Error('No passing simulated configuration found');
}

function solveSimulatorChoices(data) {
  const chosen = {};
  const required = new Set(data.checks.map((check) => check.id));
  function walk(index, fixed) {
    if (index === data.controls.length) return fixed ? { ...chosen } : null;
    const control = data.controls[index];
    for (const option of control.options) {
      chosen[control.id] = option.id;
      const nextFixed = new Set([...fixed, ...(option.fixes || [])]);
      const res = walk(index + 1, nextFixed);
      if (res) return res;
    }
    delete chosen[control.id];
    return null;
  }
  // Find a combination covering all check IDs.
  function search(index, fixed) {
    if (index === data.controls.length) {
      return [...required].every((id) => fixed.has(id)) ? { ...chosen } : null;
    }
    const control = data.controls[index];
    for (const option of control.options) {
      chosen[control.id] = option.id;
      const res = search(index + 1, new Set([...fixed, ...(option.fixes || [])]));
      if (res) return res;
    }
    return null;
  }
  const found = search(0, new Set());
  if (!found) throw new Error('No simulator combination covers all checks');
  return found;
}

export async function solveTask(page, chapter, task, isChallenge) {
  if (task.type === 'requestComposer') {
    await page.waitForSelector('.activity-request-composer');
    for (const step of task.data.steps) {
      const correct = step.options.find((o) => o.correct);
      await click(page, `[data-testid="request-option-${correct.id}"]`);
      await click(page, '[data-testid="request-check"]');
      await click(page, '[data-testid="request-next"]');
    }
  } else if (task.type === 'codePuzzle') {
    await page.waitForSelector('.activity-code-puzzle');
    for (let i = 0; i < task.data.correctOrder.length; i += 1) {
      for (;;) {
        const upIds = await page.locator('.code-line [data-testid^="puzzle-up-"]').evaluateAll((els) => els.map((e) => e.dataset.testid.replace('puzzle-up-', '')));
        const at = upIds.indexOf(task.data.correctOrder[i]);
        if (at <= i) break;
        await click(page, `[data-testid="puzzle-up-${task.data.correctOrder[i]}"]`);
      }
    }
    for (const fix of task.data.fixes) {
      const correct = fix.options.find((o) => o.correct);
      await click(page, `[data-testid="puzzle-fix-${fix.id}-${correct.id}"]`);
    }
    await click(page, '[data-testid="puzzle-submit"]');
  } else if (task.type === 'cardBuilder') {
    await page.waitForSelector('.activity-card-builder');
    const required = [...new Set(task.data.rules.filter((r) => r.type === 'require').flatMap((r) => r.cards))];
    for (const id of required) await click(page, `[data-testid="card-add-${id}"]`);
    await click(page, '[data-testid="builder-check"]');
  } else if (task.type === 'resourceSelect') {
    await page.waitForSelector('.activity-resource');
    const choice = choosePassingResource(task.data);
    await click(page, `[data-testid="resource-model-${choice.model.id}"]`);
    for (const [settingId, optionId] of Object.entries(choice.settings)) {
      await click(page, `[data-testid="resource-setting-${settingId}-${optionId}"]`);
    }
    await click(page, '[data-testid="resource-run"]');
    await click(page, '[data-testid="resource-submit"]');
  } else if (task.type === 'nodeBuilder') {
    await page.waitForSelector('.activity-node-builder');
    for (const slot of task.data.slots) {
      await click(page, `[data-testid="node-part-${slot.expected}"]`);
      await click(page, `[data-testid="node-slot-${slot.id}"]`);
    }
    for (const choice of task.data.extraChoices) {
      const option = choice.options.find((o) => o.correct);
      await click(page, `[data-testid="node-extra-${choice.id}-${option.id}"]`);
    }
    await click(page, '[data-testid="node-check"]');
  } else if (task.type === 'triage') {
    await page.waitForSelector('.activity-triage');
    for (const c of task.data.cases) {
      await click(page, `[data-testid="triage-case-${c.id}"]`);
      const cause = c.causeOptions.find((o) => o.correct);
      const fix = c.fixOptions.find((o) => o.correct);
      await click(page, `[data-testid="triage-cause-${c.id}-${cause.id}"]`);
      await click(page, `[data-testid="triage-fix-${c.id}-${fix.id}"]`);
      await click(page, '[data-testid="triage-replay"]');
    }
  } else if (task.type === 'simulator') {
    await page.waitForSelector('.activity-simulator');
    const chosen = solveSimulatorChoices(task.data);
    for (const [control, option] of Object.entries(chosen)) {
      await click(page, `[data-testid="sim-${control}-${option}"]`);
    }
    await click(page, '[data-testid="sim-run"]');
  } else if (task.type === 'datasetAudit') {
    await page.waitForSelector('.activity-dataset-audit');
    for (const c of task.data.cases.filter((x) => x.flawed)) await click(page, `[data-testid="audit-reject-${c.id}"]`);
    await click(page, '[data-testid="audit-submit"]');
  } else if (task.type === 'evalWorkbench') {
    await page.waitForSelector('.activity-eval-workbench');
    for (const c of task.data.candidates.filter((x) => x.valid)) await click(page, `[data-testid="eval-case-${c.id}"]`);
    await click(page, '[data-testid="eval-validate-dataset"]');
    await click(page, '[data-testid="eval-run-baseline"]');
    for (const optionDef of task.data.configOptions) {
      const option = optionDef.options[optionDef.options.length - 1];
      await click(page, `[data-testid="eval-config-${optionDef.id}-${option.id}"]`);
    }
    await click(page, '[data-testid="eval-run-improved"]');
    await click(page, '[data-testid="eval-submit"]');
  } else if (task.type === 'archCompare') {
    await page.waitForSelector('.activity-arch-compare');
    for (const t of task.data.tasks) await click(page, `[data-testid="arch-choice-${t.id}-${t.best}"]`);
    await click(page, '[data-testid="arch-run"]');
  } else if (task.type === 'securityInvestigation') {
    await page.waitForSelector('.activity-security');
    for (const e of task.data.evidence.filter((x) => x.risky)) await click(page, `[data-testid="evidence-${e.id}"]`);
    await click(page, '[data-testid="investigation-submit"]');
    for (const r of task.data.remediation.filter((x) => x.correct)) await click(page, `[data-testid="remediation-${r.id}"]`);
    await click(page, '[data-testid="remediation-submit"]');
  } else if (task.type === 'interview') {
    await page.waitForSelector('.activity-interview');
    const required = new Set(task.data.requiredInsights);
    for (const q of task.data.questions) {
      if (q.insight && required.has(q.insight.id)) await click(page, `[data-testid="interview-question-${q.id}"]`);
    }
    for (const option of task.data.synthesis.options.filter((o) => o.correct)) {
      await click(page, `[data-testid="interview-synthesis-${option.id}"]`);
    }
    await click(page, '[data-testid="interview-finish"]');
  } else if (task.type === 'projectStudio') {
    await page.waitForSelector('.activity-project-studio');
    for (const phase of task.data.phases) {
      for (const option of phase.options.filter((o) => o.correct)) {
        await click(page, `[data-testid="project-${phase.id}-${option.id}"]`);
      }
    }
    await click(page, '[data-testid="project-submit"]');
  } else if (task.type === 'capstone') {
    await solveCapstone(page, task);
  } else {
    throw new Error(`Unsupported task type: ${task.type}`);
  }
  await page.waitForSelector('.completed-stage', { timeout: 12000 });
}

async function solveCapstone(page, task) {
  await page.waitForSelector('.activity-capstone');
  for (const module of task.data.riskyModules) await page.locator(`[data-testid="cap-module-${module.id}"]`).uncheck();
  for (const control of task.data.controls) {
    if (control.expected) await page.locator(`[data-testid="cap-control-${control.id}"]`).check();
  }
  await pause(page);
  for (const a of task.data.operations.enrollment.applicants) await click(page, `[data-testid="cap-enroll-${a.id}-${a.expected}"]`);
  await click(page, '[data-testid="cap-tab-parent"]');
  for (const d of task.data.operations.parent.drafts) await click(page, `[data-testid="cap-parent-${d.id}-${d.expected}"]`);
  await click(page, '[data-testid="cap-tab-schedule"]');
  await click(page, `[data-testid="cap-schedule-${task.data.operations.schedule.options.find((o) => o.correct).id}"]`);
  await click(page, '[data-testid="cap-tab-compliance"]');
  for (const item of task.data.operations.compliance.items.filter((i) => i.needsReminder)) await click(page, `[data-testid="cap-compliance-${item.id}"]`);
  await click(page, '[data-testid="cap-compliance-run"]');
  await click(page, '[data-testid="cap-tab-documents"]');
  await click(page, `[data-testid="cap-doc-${task.data.operations.documents.options.find((o) => o.correct).id}"]`);
  await click(page, '[data-testid="cap-doc-apply"]');
  await click(page, '[data-testid="cap-tab-security"]');
  await click(page, '[data-testid="cap-security-run"]');
  await click(page, '[data-testid="cap-tab-evaluation"]');
  await click(page, '[data-testid="cap-eval-run"]');
  await click(page, '[data-testid="cap-final"]');
}

export async function completeLab(page, chapter) {
  await page.waitForSelector('[data-testid="lab-run"]');
  if (chapter.id === 'ch05') {
    await page.selectOption('[data-testid="lab-param-prompt_version"]', 'v2');
    for (const name of ['lookup', 'validation', 'approval']) await page.locator(`[data-testid="lab-param-${name}"]`).check();
  }
  await click(page, '[data-testid="lab-run"]');
  await page.waitForSelector('.completed-stage', { timeout: 15000 });
}

export async function completeReview(page, chapter) {
  await page.waitForSelector('.review-view');
  for (const q of chapter.review.knowledgeCheck) {
    const correct = q.options.find((o) => o.correct);
    await click(page, `[data-testid="review-option-${q.id}-${correct.id}"]`);
    await click(page, '[data-testid="review-check"]');
    await click(page, '[data-testid="review-next"]');
  }
  await page.waitForSelector('[data-testid="review-finish"]');
  await click(page, '[data-testid="review-finish"]');
  await page.waitForSelector('.completed-stage', { timeout: 10000 });
}

export async function completeChapter(page, chapter) {
  await completeStory(page, chapter);
  await nextStage(page, 'learn');
  await completeLearn(page, chapter);
  await nextStage(page, 'practice');
  await solveTask(page, chapter, chapter.practice, false);
  await nextStage(page, 'challenge');
  await solveTask(page, chapter, chapter.challenge, true);
  await nextStage(page, 'lab');
  await completeLab(page, chapter);
  await nextStage(page, 'review');
  await completeReview(page, chapter);
}
