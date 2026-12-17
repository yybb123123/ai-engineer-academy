const CHAPTER_GROUPS = Array.from({ length: 10 }, (_, index) => `chapter:ch${String(index).padStart(2, '0')}`);

const GROUP_ORDER = [
  ...CHAPTER_GROUPS,
  'common',
  'onboarding',
  'prompts',
  'cards',
  'glossary',
  'sources',
  'final_project',
  'portfolio'
];

const GROUP_TITLES = {
  common: '公共界面',
  onboarding: '新手引导',
  prompts: 'AI Tutor Prompts',
  cards: '技术卡牌',
  glossary: '术语表',
  sources: '来源与署名',
  final_project: 'Final Project（最终项目）',
  portfolio: '作品集与导出'
};

const CHAPTER_STAGE_LABELS = {
  metadata: '章节信息',
  sources: '来源映射',
  story: '剧情',
  learn: '学习',
  practice: '练习',
  challenge: '挑战',
  lab: '实验',
  lab_output: '实验模拟输出',
  review: '复盘'
};

const COMMON_STAGE_LABELS = {
  navigation: '顶部导航',
  shell: '应用外壳与页面标题',
  storage: '本地进度提示',
  settings: '设置与模式',
  tutor: 'AI 导师界面',
  home: '首页',
  cards: '卡牌界面',
  glossary: '术语表页面',
  sources: '来源界面',
  mission: '章节任务外壳',
  mission_nav: '章节导航',
  stage_meta: '阶段简报',
  learn: '学习互动界面',
  activities: '练习/挑战活动',
  lab: '实验台界面',
  review: '复盘界面',
  activity_helpers: '互动辅助文本',
  progress: '技能、等级与进度标签',
  ui_common: '通用弹窗与提示',
  art: '角色与插画',
  library: '资料库通用',
  server: '本地服务器',
  static: '静态页面',
  startup: '启动'
};

const ONBOARDING_STAGE_LABELS = {
  onboarding: '新手引导',
  welcome: '欢迎页',
  profile: '学习档案',
  assessment: '能力检查',
  tutorial: '交互教程',
  first_mission: '现场训练'
};

const CHAPTER_STAGE_ORDER = {
  metadata: 0,
  sources: 1,
  story: 2,
  learn: 3,
  practice: 4,
  challenge: 5,
  lab: 6,
  lab_output: 7,
  review: 8
};

const COMMON_STAGE_ORDER = {
  navigation: 0,
  shell: 1,
  storage: 2,
  settings: 3,
  tutor: 4,
  home: 5,
  cards: 6,
  glossary: 7,
  sources: 8,
  mission: 9,
  mission_nav: 10,
  stage_meta: 11,
  learn: 12,
  activities: 13,
  lab: 14,
  review: 15,
  activity_helpers: 16,
  progress: 17,
  ui_common: 18,
  art: 19,
  library: 20,
  server: 21,
  startup: 22,
  static: 23
};

const ONBOARDING_STAGE_ORDER = {
  onboarding: 0,
  welcome: 1,
  profile: 2,
  assessment: 3,
  tutorial: 4,
  first_mission: 5
};

export function groupKey(record) {
  if (/^ch\d\d$/.test(record.chapter)) return `chapter:${record.chapter}`;
  if (record.chapter === 'common') {
    if (record.stage === 'tutor_prompt') return 'prompts';
    if (record.stage === 'final_project') return 'final_project';
    if (record.stage === 'portfolio') return 'portfolio';
    return 'common';
  }
  if (record.chapter === 'onboarding') return 'onboarding';
  if (record.chapter === 'cards') return 'cards';
  if (record.chapter === 'glossary') return 'glossary';
  if (record.chapter === 'sources') return 'sources';
  return 'other';
}

export function groupTitle(key) {
  if (key && key.startsWith('chapter:')) {
    const chapter = key.slice('chapter:'.length);
    return `Chapter ${chapter.slice(2)}`;
  }
  if (key === 'other') return '其他';
  return GROUP_TITLES[key] || key;
}

function groupRank(key) {
  const rank = GROUP_ORDER.indexOf(key);
  return rank === -1 ? 999 : rank;
}

function stageRank(group, stage) {
  let map = null;
  if (group.startsWith('chapter:')) map = CHAPTER_STAGE_ORDER;
  else if (group === 'common') map = COMMON_STAGE_ORDER;
  else if (group === 'onboarding') map = ONBOARDING_STAGE_ORDER;
  if (!map) return 0;
  return map[stage] === undefined ? 100 : map[stage];
}

export function sortRecords(records) {
  return records
    .map((record, index) => ({ record, index }))
    .sort((left, right) => {
      const leftGroup = groupKey(left.record);
      const rightGroup = groupKey(right.record);
      const groupDifference = groupRank(leftGroup) - groupRank(rightGroup);
      if (groupDifference) return groupDifference;
      const stageDifference = stageRank(leftGroup, left.record.stage) - stageRank(rightGroup, right.record.stage);
      if (stageDifference) return stageDifference;
      return left.index - right.index;
    })
    .map((entry) => entry.record);
}

export function stageLabel(record) {
  const group = groupKey(record);
  if (group.startsWith('chapter:')) return CHAPTER_STAGE_LABELS[record.stage] || record.stage || '其他';
  if (group === 'common') return COMMON_STAGE_LABELS[record.stage] || record.stage || '其他';
  if (group === 'onboarding') return ONBOARDING_STAGE_LABELS[record.stage] || record.stage || '其他';
  if (group === 'prompts') return 'AI 导师提示词';
  if (group === 'final_project') return '最终项目交互';
  if (group === 'portfolio') return '作品集与导出';
  return record.stage || '其他';
}

export function mdSubgroup(record) {
  const group = groupKey(record);
  if (group === 'prompts') {
    if (record.id.startsWith('prompt.tutor.system.')) return '系统提示词（System Prompt）';
    if (record.id === 'prompt.tutor.userContent') return '用户消息模板（User Message）';
    if (record.id === 'prompt.tutor.appContext') return '请求上下文模板（Request Context）';
  }
  if (group === 'cards') {
    return record.id.startsWith('cardCategory.') ? '卡牌分类标签' : '技术卡牌字段';
  }
  if (group === 'glossary') return '术语定义';
  if (group === 'sources') {
    return record.id === 'sources.note' || record.id === 'sources.adaptationStatement'
      ? '全局说明'
      : '来源条目';
  }
  return stageLabel(record);
}

function inlineCode(value) {
  const text = String(value);
  const runs = text.match(/`+/g) || [];
  const longest = runs.reduce((max, run) => Math.max(max, run.length), 0);
  const fence = '`'.repeat(longest + 1);
  const pad = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
  return fence + pad + text + pad + fence;
}

function jsonValue(value) {
  return inlineCode(JSON.stringify(value));
}

function recordBlock(record) {
  const lines = [];
  lines.push(`- **${inlineCode(record.id)}** — ${record.context || ''}`);
  lines.push(`  - 源文件：${inlineCode(record.source_file)}`);
  lines.push(`  - 原文（EN）：${record.original_en === null ? 'null' : jsonValue(record.original_en)}`);
  lines.push(`  - 当前（ZH）：${jsonValue(record.current_zh)}`);
  if (record.placeholders?.length) {
    lines.push(`  - 占位符：${record.placeholders.map((token) => inlineCode(token)).join('、')}`);
  }
  if (record.max_length !== null && record.max_length !== undefined) {
    lines.push(`  - 最大长度：${record.max_length}`);
  }
  if (record.protected) {
    lines.push('  - 受保护：逻辑枚举/代码绑定，不可翻译（导入器拒绝修改）');
  }
  return lines.join('\n');
}

function countBy(items, keyOf) {
  const counts = new Map();
  for (const item of items) {
    const key = keyOf(item);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
}

const CATEGORY_INDEX = [
  'Chapter 00–09：各章的章节信息、来源映射、剧情、学习、练习、挑战、提示与反馈、实验、实验运行输出与复盘。',
  '公共界面：应用外壳、顶部导航、设置、本地进度、通用弹窗、章节任务外壳、错误与服务器消息、静态页面。',
  '新手引导：欢迎页、学习档案、能力检查、交互教程与现场训练。',
  'AI Tutor Prompts：系统提示词、用户消息模板和请求上下文模板。',
  '技术卡牌：卡牌分类标签与每张卡牌的名称、定义、功能、输入、输出、局限、成本与示例。',
  '术语表：每个术语的英文、中文、定义与示例。',
  '来源与署名：来源页面条目、使用方式、边界说明与改编声明。',
  'Final Project（最终项目）：最终项目交互界面文本；Chapter 09 是该章节的数据与课程内容。',
  '作品集与导出：作品集界面、下载格式与生成的 Markdown/JSON/CSV/Python 参考内容。'
].join('\n');

export function renderMarkdown(records, meta = {}) {
  const sorted = sortRecords(records);
  const groups = new Map();
  for (const record of sorted) {
    const key = groupKey(record);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }
  const groupKeys = [...groups.keys()].sort((a, b) => groupRank(a) - groupRank(b));
  const total = records.length;
  const nullOriginal = records.filter((record) => record.original_en === null).length;
  const placeholderRecords = records.filter((record) => record.placeholders?.length).length;
  const maxLengthRecords = records.filter((record) => record.max_length !== null && record.max_length !== undefined).length;
  const protectedRecords = records.filter((record) => record.protected).length;

  const lines = [];
  lines.push('# AI Engineer Academy 本地化文本导出');
  lines.push('');
  lines.push(`- 记录总数：**${total}**`);
  lines.push(`- \`original_en\` 为 \`null\`：**${nullOriginal}**（同位置没有可确认的英文原始文本；旧文本为中文或混合语言，或该文本为新增）`);
  lines.push(`- 含动态占位符的记录：**${placeholderRecords}**`);
  lines.push(`- 声明了界面长度限制的记录：**${maxLengthRecords}**`);
  lines.push(`- 受保护（\`protected: true\`，逻辑枚举/代码绑定）的记录：**${protectedRecords}**`);
  lines.push(`- 英文基线：\`${meta.oldCommit || '663480d'}\`；当前树提取时间：${meta.generatedAt || '（运行提取命令时记录）'}`);
  lines.push('');
  lines.push('## 文件说明');
  lines.push('');
  lines.push('- `translation_export.json` 是完整机器可读清单，每条记录包含 `id`、`chapter`、`stage`、`source_file`、`context`、`original_en`、`current_zh`、`revised_zh`、`max_length`、`placeholders`，以及额外字段 `protected`。');
  lines.push('- 额外字段 `protected: true` 表示该值同时参与逻辑/评分/枚举匹配，不能作为译文导入；这些记录保留在清单中供审计，但导入器会拒绝修改。');
  lines.push('- `original_en` 只在同位置旧英文确实存在且为英文时填写；没有时严格为 `null`，未做补写或推测。');
  lines.push('- `current_zh` 是当前构建中实际显示的文本；专有名词、官方标题和有意保留的英文可能仍为英文。');
  lines.push('- `revised_zh` 在本文件中全部为空，修订时只填这一列。');
  lines.push('- 占位符采用 `{{名称}}` 形式，修订时必须原样保留；导入器会校验。');
  lines.push('- `max_length` 只在待翻译文案本身存在硬性长度限制时填写；输入框上的 `maxlength` 属于用户输入约束，未混用为文案限制。');
  lines.push('- 覆盖全部 10 章（含尚未解锁的章节）、公共界面、新手引导、技术卡牌、术语表、来源、AI 提示词、静态页面、服务器消息和 Python 实验模拟输出。');
  lines.push('- 不含开发者 README、架构文档、测试源码、注释、内部标识符、URL、API 参数名/类型定义和纯代码内容；直接展示的卡牌字段（例如 `input`）仍保留为卡牌内容。');
  lines.push('- 当前普通 UI 操作词已中文化；后续修改请按本轮新的语言规范处理（例如 Start、Continue、Practice、Challenge、Lab、Review 等保留英文），本次未重译、未改界面。');
  lines.push('');
  lines.push('## 分类索引');
  lines.push('');
  for (const line of CATEGORY_INDEX.split('\n')) lines.push(`- ${line}`);
  lines.push('');
  lines.push('## 分组统计');
  lines.push('');
  for (const key of groupKeys) {
    lines.push(`- ${groupTitle(key)}：${groups.get(key).length} 条`);
  }
  lines.push('');
  lines.push('## 文本清单');
  lines.push('');

  for (const key of groupKeys) {
    const groupRecords = groups.get(key);
    lines.push(`## ${groupTitle(key)}`);
    lines.push('');
    lines.push(`共 ${groupRecords.length} 条。`);
    lines.push('');
    const subgroups = new Map();
    for (const record of groupRecords) {
      const subgroup = mdSubgroup(record);
      if (!subgroups.has(subgroup)) subgroups.set(subgroup, []);
      subgroups.get(subgroup).push(record);
    }
    for (const [subgroup, subgroupRecords] of subgroups) {
      lines.push(`### ${subgroup}`);
      lines.push('');
      for (const record of subgroupRecords) {
        lines.push(recordBlock(record));
      }
      lines.push('');
    }
  }

  return lines.join('\n') + '\n';
}

export function summarizeGroups(records) {
  const sorted = sortRecords(records);
  return countBy(sorted, (record) => groupKey(record));
}
