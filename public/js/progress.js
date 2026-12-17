/**
 * Pure learning-progress rules: skills, mastery evidence, unlocking, spaced review.
 * No DOM, localStorage, network, or timers. Safe to unit test in Node.
 */

export const STORAGE_KEY = 'aie-academy-progress-v1';

export const SKILLS = [
  { id: 'llm_fundamentals', name: 'LLM 基础', zh: '大语言模型基础', chapter: 'ch00' },
  { id: 'api_prompting', name: 'API 与提示词', zh: '接口调用与提示工程', chapter: 'ch00' },
  { id: 'agent_loops', name: 'Agent 循环', zh: '智能体循环', chapter: 'ch01' },
  { id: 'model_selection', name: '模型选择', zh: '能力、成本与路由', chapter: 'ch02' },
  { id: 'tools_mcp', name: '工具与 MCP', zh: '工具调用与协议', chapter: 'ch03' },
  { id: 'context_memory', name: '上下文与记忆', zh: '上下文工程与记忆', chapter: 'ch04' },
  { id: 'evaluation', name: 'Agent 评测', zh: '智能体评测与回归', chapter: 'ch05' },
  { id: 'multi_agent', name: '多 Agent 架构', zh: '多智能体设计', chapter: 'ch06' },
  { id: 'security', name: 'Agent 安全', zh: '智能体安全与权限', chapter: 'ch07' },
  { id: 'product_lifecycle', name: 'AI 产品生命周期', zh: 'AI 产品开发与交付', chapter: 'ch08' },
  { id: 'capstone', name: '系统集成', zh: '系统集成', chapter: 'ch09' }
];

export const LEVELS = [
  { level: 0, code: '尚未引入', zh: '尚未引入' },
  { level: 1, code: '能够识别', zh: '能够识别' },
  { level: 2, code: '理解概念', zh: '理解概念' },
  { level: 3, code: '在引导下应用', zh: '在引导下应用' },
  { level: 4, code: '独立解决问题', zh: '独立解决问题' },
  { level: 5, code: '掌握并能处理边界', zh: '掌握并能处理边界' }
];

export const STAGE_ORDER = ['story', 'learn', 'practice', 'challenge', 'lab', 'review'];
export const CHAPTER_IDS = ['ch00', 'ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07', 'ch08', 'ch09'];
export const FONT_SCALE_MIN = 0.9;
export const FONT_SCALE_MAX = 1.3;
export const FONT_SCALE_DEFAULT = 1;
export const FONT_FAMILIES = ['editorial', 'sans', 'serif'];
export const FONT_FAMILY_DEFAULT = 'editorial';

export function clampFontScale(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return FONT_SCALE_DEFAULT;
  return Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, Math.round(number * 100) / 100));
}

export function normalizeFontFamily(value) {
  return FONT_FAMILIES.includes(value) ? value : FONT_FAMILY_DEFAULT;
}

export const ONBOARDING_STEPS = [
  { id: 'welcome', label: '欢迎' },
  { id: 'profile', label: '个人资料' },
  { id: 'assessment', label: '能力检查' },
  { id: 'tutorial', label: '交互教程' },
  { id: 'firstMission', label: '首个任务' },
  { id: 'guidedPractice', label: '引导练习' },
  { id: 'firstChallenge', label: '首次挑战' },
  { id: 'firstLab', label: '真实实验' },
  { id: 'review', label: '复盘' },
  { id: 'done', label: "工程师成长路线" }
];

const stageAfterOnboarding = {
  firstMission: 'story',
  guidedPractice: 'practice',
  firstChallenge: 'challenge',
  firstLab: 'lab',
  review: 'review'
};

export function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createProgress(now = Date.now()) {
  const skills = {};
  for (const skill of SKILLS) {
    skills[skill.id] = {
      id: skill.id,
      level: 0,
      introduced: false,
      diagnosticLevel: 0,
      checks: [],
      lastReviewedAt: null,
      nextReviewAt: null,
      lastReviewScore: null
    };
  }
  return {
    version: 1,
    createdAt: now,
    updatedAt: now,
    learner: {
      name: '',
      codingExperience: '',
      goal: ''
    },
    onboarding: {
      step: 'welcome',
      profileDone: false,
      assessmentDone: false,
      tutorialDone: false,
      completedAt: null
    },
    skills,
    chapters: {},
    settings: {
      mode: 'simulation',
      fontScale: FONT_SCALE_DEFAULT,
      fontFamily: FONT_FAMILY_DEFAULT
    },
    history: [],
    artifacts: {},
    stats: {
      totalTasks: 0,
      independentTasks: 0
    }
  };
}

export function normalizeProgress(input, now = Date.now()) {
  const base = createProgress(now);
  if (!input || typeof input !== 'object') return base;
  const progress = { ...base, ...input };
  progress.learner = { ...base.learner, ...(input.learner || {}) };
  progress.onboarding = { ...base.onboarding, ...(input.onboarding || {}) };
  progress.settings = { ...base.settings, ...(input.settings || {}) };
  progress.settings.fontScale = clampFontScale(progress.settings.fontScale);
  progress.settings.fontFamily = normalizeFontFamily(progress.settings.fontFamily);
  progress.stats = { ...base.stats, ...(input.stats || {}) };
  progress.history = Array.isArray(input.history) ? input.history.slice(-200) : [];
  progress.artifacts = input.artifacts && typeof input.artifacts === 'object' ? input.artifacts : {};
  progress.chapters = input.chapters && typeof input.chapters === 'object' ? input.chapters : {};
  progress.skills = {};
  for (const skill of SKILLS) {
    const existing = input.skills && input.skills[skill.id] ? input.skills[skill.id] : {};
    progress.skills[skill.id] = {
      ...base.skills[skill.id],
      ...existing,
      id: skill.id,
      checks: Array.isArray(existing.checks) ? existing.checks.slice(-80) : []
    };
    progress.skills[skill.id].level = clampLevel(progress.skills[skill.id].level);
    progress.skills[skill.id].diagnosticLevel = clampLevel(progress.skills[skill.id].diagnosticLevel);
  }
  return progress;
}

export function clampLevel(level) {
  return Math.max(0, Math.min(5, Number.isFinite(Number(level)) ? Math.round(Number(level)) : 0));
}

export function ensureChapter(progress, chapterId) {
  if (!progress.chapters[chapterId]) {
    progress.chapters[chapterId] = {
      id: chapterId,
      stages: {},
      startedAt: null,
      completedAt: null
    };
  }
  return progress.chapters[chapterId];
}

export function setOnboardingStep(progress, step) {
  if (!ONBOARDING_STEPS.some((s) => s.id === step)) throw new Error(`Unknown onboarding step: ${step}`);
  progress.onboarding.step = step;
  if (step === 'done') progress.onboarding.completedAt = Date.now();
  return progress;
}

export function profileComplete(progress, profile) {
  progress.learner = {
    ...progress.learner,
    name: String(profile.name || '').trim().slice(0, 60),
    codingExperience: String(profile.codingExperience || '').slice(0, 40),
    goal: String(profile.goal || '').slice(0, 160)
  };
  progress.onboarding.profileDone = true;
  progress.onboarding.step = 'assessment';
  return progress;
}

export function applyDiagnostic(progress, diagnostic, answerMap, now = Date.now()) {
  const applied = [];
  for (const question of diagnostic.questions) {
    const chosenId = answerMap[question.id] || 'unsure';
    const chosen = question.options.find((option) => option.id === chosenId);
    const correct = Boolean(chosen && chosen.correct);
    const unsure = !chosen;
    if (correct) {
      for (const [skillId, level] of Object.entries(question.skillLevels)) {
        const skill = progress.skills[skillId];
        if (!skill) continue;
        skill.diagnosticLevel = Math.max(skill.diagnosticLevel, clampLevel(level));
        skill.level = Math.max(skill.level, clampLevel(level));
        skill.introduced = skill.level > 0;
        applied.push({ skillId, level: skill.level, reason: 'diagnostic-correct' });
      }
    } else if (!unsure) {
      const primary = Object.keys(question.skillLevels)[0];
      const skill = progress.skills[primary];
      if (skill) {
        skill.diagnosticLevel = Math.max(skill.diagnosticLevel, 1);
        skill.level = Math.max(skill.level, 1);
        skill.introduced = true;
        applied.push({ skillId: primary, level: skill.level, reason: 'diagnostic-attempted' });
      }
    }
  }
  progress.onboarding.assessmentDone = true;
  progress.onboarding.step = 'tutorial';
  progress.history.push({
    type: 'diagnostic',
    at: now,
    answers: clone(answerMap),
    applied
  });
  return { progress, applied };
}

export function introduceSkills(progress, skillIds) {
  for (const skillId of skillIds || []) {
    const skill = progress.skills[skillId];
    if (!skill) continue;
    skill.introduced = true;
    if (skill.level === 0) skill.level = 1;
  }
  return progress;
}

function bestScore(checks) {
  return checks.length ? Math.max(...checks.map((c) => c.score || 0)) : 0;
}

/**
 * Mastery is earned by evidence, not by one correct answer.
 * - 2: at least one practice check >= 70
 * - 3: strong practice (>=80, <=1 hint) plus a passing challenge (>=70)
 * - 4: two independent checks (>=80, zero hints) in different stages, including challenge or lab
 * - 5: three independent checks (>=90, zero hints) in different stages, including a review
 * A failed review (<60) lowers the level by one and schedules a sooner review.
 */
export function recordSkillCheck(progress, skillId, inputCheck) {
  const skill = progress.skills[skillId];
  if (!skill) throw new Error(`Unknown skill: ${skillId}`);
  const score = Math.max(0, Math.min(100, Number(inputCheck.score) || 0));
  const hintLevel = Math.max(0, Math.min(4, Number(inputCheck.hintLevel) || 0));
  const check = {
    id: inputCheck.id || `${skillId}-${Date.now()}-${skill.checks.length}`,
    stage: inputCheck.stage || 'practice',
    score,
    hintLevel,
    attempts: Math.max(1, Number(inputCheck.attempts) || 1),
    passed: score >= (Number(inputCheck.passScore) || 70),
    independent: hintLevel === 0 && score >= 80,
    at: inputCheck.at || Date.now(),
    note: String(inputCheck.note || '').slice(0, 500)
  };
  skill.introduced = true;
  if (skill.level === 0) skill.level = 1;
  const previousLevel = skill.level;
  skill.checks.push(check);
  if (skill.checks.length > 80) skill.checks = skill.checks.slice(-80);

  if (check.stage === 'review' && score < 60) {
    skill.level = Math.max(0, skill.level - 1);
    skill.nextReviewAt = check.at + 1 * 24 * 60 * 60 * 1000;
    skill.lastReviewedAt = check.at;
    skill.lastReviewScore = score;
    return { skillId, previousLevel, level: skill.level, reason: 'review-failure-lowered' };
  }

  const checks = skill.checks;
  const practice = checks.filter((c) => c.stage === 'practice');
  const challenge = checks.filter((c) => c.stage === 'challenge');
  const lab = checks.filter((c) => c.stage === 'lab');
  const independent = checks.filter((c) => c.independent);
  let target = skill.level;

  if (bestScore(practice) >= 70) target = Math.max(target, 2);

  const strongPractice = practice.some((c) => c.score >= 80 && c.hintLevel <= 1);
  const passingChallenge = challenge.some((c) => c.score >= 70);
  if (strongPractice && passingChallenge) target = Math.max(target, 3);

  const independentStages80 = new Set(
    independent.filter((c) => c.score >= 80).map((c) => c.stage)
  );
  const hasIndependentChallengeOrLab = independent.some(
    (c) => (c.stage === 'challenge' || c.stage === 'lab') && c.score >= 80
  );
  if (independentStages80.size >= 2 && hasIndependentChallengeOrLab) target = Math.max(target, 4);

  const independentStages90 = new Set(
    independent.filter((c) => c.score >= 90).map((c) => c.stage)
  );
  const hasIndependentReview = independent.some((c) => c.stage === 'review' && c.score >= 90);
  if (
    independentStages90.size >= 3 &&
    hasIndependentReview &&
    independent.some((c) => (c.stage === 'challenge' || c.stage === 'lab') && c.score >= 90)
  ) {
    target = Math.max(target, 5);
  }

  skill.level = Math.max(skill.level, clampLevel(target));
  if (check.stage === 'review') {
    skill.lastReviewedAt = check.at;
    skill.lastReviewScore = score;
  }
  return {
    skillId,
    previousLevel,
    level: skill.level,
    reason: skill.level > previousLevel ? 'level-up' : 'evidence-recorded'
  };
}

export function markStageComplete(progress, chapterId, stage, payload = {}, now = Date.now()) {
  const chapter = ensureChapter(progress, chapterId);
  const existing = chapter.stages[stage] || {};
  chapter.stages[stage] = {
    ...existing,
    completed: true,
    completedAt: now,
    ...payload
  };
  if (!chapter.startedAt) chapter.startedAt = now;
  if (STAGE_ORDER.every((s) => chapter.stages[s] && chapter.stages[s].completed)) {
    chapter.completedAt = chapter.completedAt || now;
  }
  if (chapterId === 'ch00' && progress.onboarding.step !== 'done') {
    const next = {
      story: 'firstMission',
      learn: 'guidedPractice',
      practice: 'firstChallenge',
      challenge: 'firstLab',
      lab: 'review',
      review: 'done'
    }[stage];
    if (next) progress.onboarding.step = next;
  }
  progress.stats.totalTasks = (progress.stats.totalTasks || 0) + 1;
  progress.updatedAt = now;
  progress.history.push({ type: 'stage-complete', chapterId, stage, at: now, ...payload });
  if (progress.history.length > 200) progress.history = progress.history.slice(-200);
  return chapter.stages[stage];
}

export function chapterUnlocked(progress, chapterId) {
  const index = CHAPTER_IDS.indexOf(chapterId);
  if (index <= 0) return true;
  const previous = CHAPTER_IDS[index - 1];
  const previousChapter = progress.chapters[previous];
  return Boolean(previousChapter && previousChapter.stages.review && previousChapter.stages.review.completed);
}

export function stageUnlocked(progress, chapterId, stage) {
  if (!chapterUnlocked(progress, chapterId)) return false;
  const index = STAGE_ORDER.indexOf(stage);
  if (index < 0) return false;
  if (index === 0) return true;
  const chapter = progress.chapters[chapterId];
  const previous = STAGE_ORDER[index - 1];
  return Boolean(chapter && chapter.stages[previous] && chapter.stages[previous].completed);
}

export function stageCompleted(progress, chapterId, stage) {
  const chapter = progress.chapters[chapterId];
  return Boolean(chapter && chapter.stages[stage] && chapter.stages[stage].completed);
}

export function scheduleReviews(progress, chapter, reviewScore, now = Date.now(), options = {}) {
  const hintLevel = Math.max(0, Math.min(4, Number(options.hintLevel) || 0));
  let days = reviewScore >= 90 ? 7 : reviewScore >= 80 ? 3 : 1;
  // Adaptive spacing: hints or weak stage evidence shorten the interval even when
  // the review question itself happened to be correct.
  if (options.weakEvidence || hintLevel >= 2) days = 1;
  else if (hintLevel >= 1) days = Math.min(days, 3);
  const due = now + days * 24 * 60 * 60 * 1000;
  for (const skillId of chapter.skills || []) {
    const skill = progress.skills[skillId];
    if (!skill) continue;
    skill.introduced = true;
    skill.lastReviewedAt = now;
    skill.nextReviewAt = due;
    skill.lastReviewScore = reviewScore;
  }
  return { days, due, hintLevel };
}

export function getDueReviews(progress, now = Date.now()) {
  return Object.values(progress.skills).filter(
    (skill) => skill.nextReviewAt && skill.nextReviewAt <= now && skill.introduced
  );
}

export function previousChapterOf(chapterId) {
  const index = CHAPTER_IDS.indexOf(chapterId);
  return index > 0 ? CHAPTER_IDS[index - 1] : null;
}

export function nextChapterOf(chapterId) {
  const index = CHAPTER_IDS.indexOf(chapterId);
  return index >= 0 && index < CHAPTER_IDS.length - 1 ? CHAPTER_IDS[index + 1] : null;
}

export function firstIncompleteStage(progress, chapterId) {
  for (const stage of STAGE_ORDER) {
    if (!stageCompleted(progress, chapterId, stage)) return stage;
  }
  return null;
}

export function nextAction(progress, chapterData = []) {
  const step = progress.onboarding.step;
  if (['welcome', 'profile', 'assessment', 'tutorial'].includes(step)) {
    return { route: '#/onboarding', label: '继续引导', onboarding: true, step };
  }
  if (stageAfterOnboarding[step]) {
    const stage = firstIncompleteStage(progress, 'ch00') || stageAfterOnboarding[step];
    return { route: `#/chapter/ch00/${stage}`, label: '继续学习', onboarding: true, chapterId: 'ch00', stage };
  }
  for (const chapterId of CHAPTER_IDS) {
    if (!chapterUnlocked(progress, chapterId)) continue;
    const stage = firstIncompleteStage(progress, chapterId);
    if (stage) {
      const chapter = chapterData.find((c) => c.id === chapterId);
      return {
        route: `#/chapter/${chapterId}/${stage}`,
        label: '继续学习',
        onboarding: false,
        chapterId,
        stage,
        chapterTitle: chapter ? chapter.title : chapterId
      };
    }
  }
  return { route: '#/portfolio', label: "打开学习成果", onboarding: false, chapterId: null, stage: null };
}

export function overallCompletion(progress) {
  let completed = 0;
  for (const chapterId of CHAPTER_IDS) {
    if (stageCompleted(progress, chapterId, 'review')) completed += 1;
  }
  return { chaptersCompleted: completed, chaptersTotal: CHAPTER_IDS.length };
}

export function recordSimulatedIndependent(progress) {
  progress.stats.independentTasks = (progress.stats.independentTasks || 0) + 1;
  return progress;
}

export function applyOutcome(progress, { chapterId, stage, task, score, hintLevel, attempts = 1, passed = true, artifact = null, summary = '', now = Date.now() }) {
  const normalizedScore = Math.max(0, Math.min(100, Math.round(score)));
  const checks = [];
  for (const skillId of task.skills || []) {
    checks.push(recordSkillCheck(progress, skillId, {
      id: `${chapterId}-${stage}-${skillId}`,
      stage,
      score: normalizedScore,
      hintLevel,
      attempts,
      passScore: task.passScore || 70,
      at: now
    }));
  }
  if (passed) {
    markStageComplete(progress, chapterId, stage, {
      score: normalizedScore,
      hintLevel,
      attempts,
      summary: String(summary || '').slice(0, 1000)
    }, now);
  }
  if (artifact) {
    progress.artifacts[`${chapterId}-${stage}`] = { ...artifact, createdAt: now };
  }
  if (hintLevel === 0 && normalizedScore >= 80) recordSimulatedIndependent(progress);
  progress.updatedAt = now;
  return checks;
}
