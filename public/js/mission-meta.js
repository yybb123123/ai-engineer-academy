import { sanitizeText } from './sanitize.js';

export const STAGE_LABELS = {
  story: '剧情',
  learn: '学习',
  practice: '练习',
  challenge: '挑战',
  lab: '实验',
  review: '复盘'
};

export const STAGE_TAGLINES = {
  story: '客户、问题与任务',
  learn: '概念、互动与对比',
  practice: '带反馈的引导练习',
  challenge: '独立迁移任务',
  lab: '本地代码运行 + 原生边界',
  review: '巩固、更新与间隔复习'
};

export function taskForStage(chapter, stage) {
  if (stage === 'practice') return chapter.practice;
  if (stage === 'challenge') return chapter.challenge;
  if (stage === 'lab') return chapter.lab;
  return null;
}

function ensureFour(items, fallback) {
  const out = (items || []).filter((item) => typeof item === 'string' && item.trim());
  for (const extra of fallback) {
    if (out.length >= 4) break;
    if (!out.includes(extra)) out.push(extra);
  }
  while (out.length < 4) out.push('重读任务简报，并说出你正在验证的约束。');
  return out.slice(0, 4);
}

export function hintsForStage(chapter, stage) {
  const task = taskForStage(chapter, stage);
  if (task && Array.isArray(task.hints)) return ensureFour(task.hints, []);
  if (stage === 'lab') {
    const lab = chapter.lab;
    const fallback = [
      '在模拟模式下使用默认参数点击运行。这里的 JSON 来自本地 Python 脚本，而不是模型。',
      lab.validation?.[0] || '在信任任何结果之前，检查输出是否包含 simulated: true。',
      lab.commonErrors?.[0]?.fix || '如果某项检查失败，先读取失败字段的名称，再修改其他参数。',
      lab.expectedOutput?.[0] || '将输出与预期输出部分进行对比。'
    ];
    return ensureFour(fallback, []);
  }
  if (stage === 'learn') {
    return ensureFour([
      '从最简单的定义开始。先用自己的话复述，再看示例。',
      '利用错误/正确对比，找出发生变化的确切边界。',
      '在互动演示中先预测结果，再点击。',
      '只有能解释一个技术术语能做什么、不能保证什么，才算真正理解它。'
    ], chapter.learn.keyTakeaways || []);
  }
  if (stage === 'story') {
    return ensureFour([
      '关注客户描述的具体故障，而不是他们希望的功能。',
      '留意故事结尾客户真正需要什么。',
      '旁白说明了解释对话中的技术术语。',
      '任务简报说明了整章的交付物。'
    ], []);
  }
  if (stage === 'review') {
    return ensureFour([
      '根据你自己运行得到的证据作答，而不只是复述术语。',
      '先解释原因，再举一个具体例子。',
      '如果用了提示，请说明哪一部分是你无法独立论证的。',
      '答对了却解释不清，说明还需要更多练习，而不是已经掌握。'
    ], []);
  }
  return [];
}

export function labSolutionText(lab) {
  const validation = (lab.validation || []).join(' ');
  const expected = (lab.expectedOutput || []).join(' ');
  return [validation, expected].filter(Boolean).join(' ') || '使用验证清单和预期输出来核验本次运行。';
}

export function buildStageMeta(chapter, stage) {
  const labels = STAGE_LABELS;
  const task = taskForStage(chapter, stage);
  const base = {
    stage,
    stageLabel: labels[stage],
    difficulty: task?.difficulty || chapter.difficulty || '未定义',
    minutes: Math.max(3, Math.round((chapter.minutes || 25) * ({ story: 0.10, learn: 0.25, practice: 0.20, challenge: 0.20, lab: 0.15, review: 0.10 }[stage] || 0.15)))
  };
  if (stage === 'story') {
    return {
      ...base,
      objective: '在接触系统之前，先理解客户的问题与任务目标。',
      why: chapter.story.premise,
      whatToDo: ['阅读每一幅漫画。', '记录客户的约束与出现的故障行为。', '接受任务以解锁学习阶段。'],
      completion: '到达任务简报面板并接受任务。',
      hints: hintsForStage(chapter, stage),
      solution: null
    };
  }
  if (stage === 'learn') {
    return {
      ...base,
      objective: chapter.learnOutcomes.join(' · '),
      why: chapter.learn.bridge,
      whatToDo: ['打开概念组中的每张概念卡。', '完成互动演示。', '对比错误示例与正确示例。', '完成学习阶段以解锁练习阶段。'],
      completion: '查看所有概念卡并完成互动演示。',
      hints: hintsForStage(chapter, stage),
      solution: null
    };
  }
  if (stage === 'lab') {
    const lab = chapter.lab;
    return {
      ...base,
      objective: lab.objective,
      why: '模拟可以在本地验证你的设计推理；原始 Anthropic 实验会单独列出，并附上它的真实要求。',
      whatToDo: ['阅读官方参考与要求。', '在模拟模式中调整参数并点击运行。', '阅读本地 JSON 输出与验证检查。', '当模拟结果返回 ok: true 时完成本阶段。'],
      completion: '使用本地服务器运行实验，并在模拟结果中达到 ok: true。',
      hints: hintsForStage(chapter, stage),
      solution: labSolutionText(lab)
    };
  }
  if (stage === 'review') {
    return {
      ...base,
      objective: '巩固本阶段：说出你能做什么，发现一个盲点，并安排间隔复习。',
      why: '等级是靠时间积累的证据赢得的。答对一次并不能让你成为工程师。',
      whatToDo: ['逐题回答知识检查。', '更新你的技能地图。', '阅读复盘安排与最薄弱的领域。', '准备好后继续下一章。'],
      completion: '提交复盘检查并更新你的技能地图。',
      hints: hintsForStage(chapter, stage),
      solution: null
    };
  }
  if (stage === 'practice' || stage === 'challenge') {
    return {
      ...base,
      objective: task.objective,
      why: task.why,
      whatToDo: task.steps || ['阅读任务简报。', '完成任务。', '检查结果。'],
      completion: task.completion,
      hints: ensureFour(task.hints || [], []),
      solution: task.solution || null
    };
  }
  return {
    ...base,
    objective: chapter.objectives?.[0] || '',
    why: chapter.story?.premise || '',
    whatToDo: [],
    completion: '',
    hints: [],
    solution: null
  };
}

export function stageCompleteBanner(chapter, stage) {
  return `${STAGE_LABELS[stage]}已完成 — ${sanitizeText(chapter.title)}`;
}
