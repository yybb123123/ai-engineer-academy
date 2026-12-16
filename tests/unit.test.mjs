import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createProgress, normalizeProgress, applyDiagnostic, introduceSkills, recordSkillCheck,
  markStageComplete, chapterUnlocked, stageUnlocked, stageCompleted, scheduleReviews,
  getDueReviews, nextAction, applyOutcome, STAGE_ORDER, firstIncompleteStage,
  clampFontScale, FONT_SCALE_MIN, FONT_SCALE_MAX, FONT_SCALE_DEFAULT,
  normalizeFontFamily, FONT_FAMILY_DEFAULT
} from '../public/js/progress.js';

const DAY = 24 * 60 * 60 * 1000;
const diagnostic = {
  questions: [
    { id: 'q1', skillLevels: { agent_loops: 2, llm_fundamentals: 1 }, options: [{ id: 'a', correct: false }, { id: 'b', correct: true }] },
    { id: 'q2', skillLevels: { api_prompting: 2 }, options: [{ id: 'a', correct: false }, { id: 'b', correct: true }] }
  ]
};

test('new progress starts with zero skills and welcome onboarding', () => {
  const p = createProgress(1000);
  assert.equal(p.onboarding.step, 'welcome');
  assert.equal(Object.keys(p.skills).length, 11);
  assert.equal(p.settings.fontScale, FONT_SCALE_DEFAULT);
  for (const skill of Object.values(p.skills)) {
    assert.equal(skill.level, 0);
    assert.equal(skill.checks.length, 0);
  }
  assert.equal(p.chapters.ch00, undefined);
});

test('font scale setting is clamped and repaired during normalization', () => {
  assert.equal(clampFontScale(0.1), FONT_SCALE_MIN);
  assert.equal(clampFontScale(99), FONT_SCALE_MAX);
  assert.equal(clampFontScale('not-a-number'), FONT_SCALE_DEFAULT);
  assert.equal(normalizeFontFamily('sans'), 'sans');
  assert.equal(normalizeFontFamily('not-a-family'), FONT_FAMILY_DEFAULT);
  const p = createProgress();
  p.settings.fontScale = 9;
  const normalized = normalizeProgress(p);
  assert.equal(normalized.settings.fontScale, FONT_SCALE_MAX);
  const repaired = normalizeProgress({ ...p, settings: { ...p.settings, fontScale: 'bad' } });
  assert.equal(repaired.settings.fontScale, FONT_SCALE_DEFAULT);
  assert.equal(normalizeProgress(createProgress()).settings.fontScale, FONT_SCALE_DEFAULT);
  const repairedFamily = normalizeProgress({ ...p, settings: { ...p.settings, fontFamily: 'bogus' } });
  assert.equal(repairedFamily.settings.fontFamily, FONT_FAMILY_DEFAULT);
  assert.equal(normalizeProgress(createProgress()).settings.fontFamily, FONT_FAMILY_DEFAULT);
});

test('diagnostic places only answered skills and leaves unsure at zero', () => {
  const p = createProgress();
  applyDiagnostic(p, diagnostic, { q1: 'b', q2: 'unsure' }, 1000);
  assert.equal(p.skills.agent_loops.level, 2);
  assert.equal(p.skills.llm_fundamentals.level, 1);
  assert.equal(p.skills.api_prompting.level, 0);
  assert.equal(p.skills.evaluation.level, 0);
  assert.equal(p.onboarding.assessmentDone, true);
  assert.equal(p.onboarding.step, 'tutorial');
});

test('one guided practice or one multiple-choice check cannot reach mastery', () => {
  const p = createProgress();
  introduceSkills(p, ['agent_loops']);
  assert.equal(p.skills.agent_loops.level, 1);
  recordSkillCheck(p, 'agent_loops', { stage: 'practice', score: 90, hintLevel: 2 });
  assert.equal(p.skills.agent_loops.level, 2);
  recordSkillCheck(p, 'agent_loops', { stage: 'learn', score: 100, hintLevel: 0 });
  assert.equal(p.skills.agent_loops.level, 2);
  recordSkillCheck(p, 'agent_loops', { stage: 'challenge', score: 85, hintLevel: 1 });
  assert.equal(p.skills.agent_loops.level, 2);
});

test('independent practice plus independent challenge plus lab plus review can earn level 5', () => {
  const p = createProgress();
  recordSkillCheck(p, 'agent_loops', { stage: 'practice', score: 95, hintLevel: 0 });
  assert.equal(p.skills.agent_loops.level, 2);
  recordSkillCheck(p, 'agent_loops', { stage: 'challenge', score: 95, hintLevel: 0 });
  assert.equal(p.skills.agent_loops.level, 4);
  recordSkillCheck(p, 'agent_loops', { stage: 'lab', score: 95, hintLevel: 0 });
  assert.equal(p.skills.agent_loops.level, 4);
  recordSkillCheck(p, 'agent_loops', { stage: 'review', score: 95, hintLevel: 0 });
  assert.equal(p.skills.agent_loops.level, 5);
});

test('level 4 needs evidence in two different stages, not two checks in one stage', () => {
  const p = createProgress();
  recordSkillCheck(p, 'evaluation', { stage: 'practice', score: 90, hintLevel: 0 });
  recordSkillCheck(p, 'evaluation', { stage: 'practice', score: 95, hintLevel: 0 });
  assert.equal(p.skills.evaluation.level, 2);
  recordSkillCheck(p, 'evaluation', { stage: 'challenge', score: 90, hintLevel: 0 });
  assert.equal(p.skills.evaluation.level, 4);
  recordSkillCheck(p, 'evaluation', { stage: 'lab', score: 90, hintLevel: 0 });
  assert.equal(p.skills.evaluation.level, 4);
});

test('a failed review lowers a level and schedules review sooner', () => {
  const p = createProgress();
  applyDiagnostic(p, diagnostic, { q1: 'b', q2: 'b' }, 1000);
  assert.equal(p.skills.agent_loops.level, 2);
  const now = 5_000;
  recordSkillCheck(p, 'agent_loops', { stage: 'review', score: 40, hintLevel: 0, at: now });
  assert.equal(p.skills.agent_loops.level, 1);
  assert.equal(p.skills.agent_loops.nextReviewAt, now + DAY);
  assert.equal(p.skills.agent_loops.lastReviewScore, 40);
});

test('spaced review intervals are earned from review performance', () => {
  const p = createProgress();
  const chapter = { skills: ['api_prompting'] };
  const now = 10000;
  assert.equal(scheduleReviews(p, chapter, 95, now).days, 7);
  assert.equal(p.skills.api_prompting.nextReviewAt, now + 7 * DAY);
  scheduleReviews(p, chapter, 82, now);
  assert.equal(p.skills.api_prompting.nextReviewAt, now + 3 * DAY);
  scheduleReviews(p, chapter, 71, now);
  assert.equal(p.skills.api_prompting.nextReviewAt, now + DAY);
  assert.equal(getDueReviews(p, now + DAY).length, 1);
});

test('hint use or weak stage evidence shortens the adaptive review interval', () => {
  const p = createProgress();
  const chapter = { skills: ['api_prompting'] };
  const now = 10000;
  const withHints = scheduleReviews(p, chapter, 95, now, { hintLevel: 2 });
  assert.equal(withHints.days, 1);
  assert.equal(p.skills.api_prompting.nextReviewAt, now + DAY);
  const weak = scheduleReviews(p, chapter, 95, now, { weakEvidence: true });
  assert.equal(weak.days, 1);
  const mildHints = scheduleReviews(p, chapter, 95, now, { hintLevel: 1 });
  assert.equal(mildHints.days, 3);
});

test('stage order locks until the previous stage is complete', () => {
  const p = createProgress();
  assert.equal(chapterUnlocked(p, 'ch00'), true);
  assert.equal(chapterUnlocked(p, 'ch01'), false);
  assert.equal(stageUnlocked(p, 'ch00', 'story'), true);
  assert.equal(stageUnlocked(p, 'ch00', 'learn'), false);
  markStageComplete(p, 'ch00', 'story', {}, 1000);
  assert.equal(stageUnlocked(p, 'ch00', 'learn'), true);
  assert.equal(stageUnlocked(p, 'ch00', 'practice'), false);
  for (const stage of STAGE_ORDER) markStageComplete(p, 'ch00', stage, {}, 1000);
  assert.equal(chapterUnlocked(p, 'ch01'), true);
  assert.equal(firstIncompleteStage(p, 'ch01'), 'story');
});

test('Ch00 onboarding advances through story, learn, practice, challenge, lab, review', () => {
  const p = createProgress();
  p.onboarding.step = 'firstMission';
  markStageComplete(p, 'ch00', 'story', {}, 1000);
  assert.equal(p.onboarding.step, 'firstMission');
  markStageComplete(p, 'ch00', 'learn', {}, 1000);
  assert.equal(p.onboarding.step, 'guidedPractice');
  markStageComplete(p, 'ch00', 'practice', {}, 1000);
  assert.equal(p.onboarding.step, 'firstChallenge');
  markStageComplete(p, 'ch00', 'challenge', {}, 1000);
  assert.equal(p.onboarding.step, 'firstLab');
  markStageComplete(p, 'ch00', 'lab', {}, 1000);
  assert.equal(p.onboarding.step, 'review');
  markStageComplete(p, 'ch00', 'review', {}, 1000);
  assert.equal(p.onboarding.step, 'done');
});

test('Continue Learning follows the actual incomplete stage and next chapter', () => {
  const p = createProgress();
  p.onboarding.step = 'firstMission';
  assert.equal(nextAction(p).route, '#/chapter/ch00/story');
  markStageComplete(p, 'ch00', 'story', {}, 1000);
  markStageComplete(p, 'ch00', 'learn', {}, 1000);
  const next = nextAction(p);
  assert.equal(next.route, '#/chapter/ch00/practice');
  assert.equal(next.chapterId, 'ch00');
  p.onboarding.step = 'done';
  for (const stage of STAGE_ORDER) markStageComplete(p, 'ch00', stage, {}, 1000);
  const after = nextAction(p);
  assert.equal(after.route, '#/chapter/ch01/story');
  assert.equal(after.chapterId, 'ch01');
});

test('applyOutcome records a completed stage, skill evidence, and an artifact', () => {
  const p = createProgress();
  const task = { skills: ['api_prompting'] };
  applyOutcome(p, {
    chapterId: 'ch00', stage: 'practice', task, score: 100, hintLevel: 0, attempts: 1,
    artifact: { type: 'prompt-spec', systemPrompt: 'x' }, summary: 'A clean request'
  }, 5000);
  assert.equal(stageCompleted(p, 'ch00', 'practice'), true);
  assert.equal(p.skills.api_prompting.checks.length, 1);
  assert.equal(p.artifacts['ch00-practice'].type, 'prompt-spec');
  assert.equal(p.chapters.ch00.stages.practice.summary, 'A clean request');
  assert.equal(p.stats.totalTasks, 1);
});

test('normalizeProgress keeps valid progress and repairs malformed skills', () => {
  const p = createProgress(123);
  p.skills.agent_loops.level = 4;
  p.onboarding.step = 'done';
  p.chapters.ch00 = { id: 'ch00', stages: { story: { completed: true } } };
  const normalized = normalizeProgress(JSON.parse(JSON.stringify(p)));
  assert.equal(normalized.skills.agent_loops.level, 4);
  assert.equal(normalized.onboarding.step, 'done');
  assert.equal(normalized.chapters.ch00.stages.story.completed, true);
  const corrupted = normalizeProgress({ skills: { agent_loops: { level: 99, checks: 'nope' } } });
  assert.equal(corrupted.skills.agent_loops.level, 5);
  assert.deepEqual(corrupted.skills.agent_loops.checks, []);
});
