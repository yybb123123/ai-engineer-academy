import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OLD_COMMIT = '663480d';
const CHAPTER_IDS = Array.from({ length: 10 }, (_, i) => `ch${String(i).padStart(2, '0')}`);

const ID_ARRAY_KEYS = new Set([
  'cards', 'chapters', 'checks', 'conceptIds', 'correctOrder', 'enum', 'fixes',
  'optional', 'pool', 'prerequisites', 'required', 'requiredInsights',
  'requiredModules', 'requires', 'skills', 'starterIncluded'
]);

const FIELD_LABELS = {
  title: '标题', subtitle: '副标题', mechanism: '机制名', mechanismBlurb: '机制说明',
  mechanismTags: '机制标签', client: '客户信息', objectives: '目标', learnOutcomes: '学习成果',
  difficulty: '难度', provenance: '来源', summary: '来源小结', refs: '引用', source: '来源仓库',
  officialTitle: '官方标题', originalTitle: '官方标题', points: '来源要点', official: '官方内容',
  adaptation: '游戏改编', supplement: '教学补充', story: '剧情', premise: '剧情前提', panels: '面板',
  caption: '场景标题', speaker: '说话者', role: '角色', line: '台词', aside: '旁注',
  learn: '学习', bridge: '过渡说明', interactive: '互动演示', type: '类型', prompt: '问题',
  instruction: '操作说明', request: '请求示例', system: '系统提示词', user: '用户消息', keyLocation: '密钥位置',
  parts: '组成部分', what: '作用', comparison: '对比', bad: '错误示例', good: '正确示例',
  code: '代码', note: '说明', keyTakeaways: '关键要点', practice: '练习', challenge: '挑战',
  objective: '目标', why: '为什么重要', steps: '步骤', completion: '完成标准', hints: '提示',
  hint: '提示', solution: '解答', data: '任务数据', scenario: '场景', goal: '任务目标',
  instructions: '说明', options: '选项', correct: '正确标记', feedback: '反馈', expected: '预期',
  reason: '原因', input: '输入', text: '文本', question: '问题', label: '标签', kind: '类型',
  runOutput: '模拟输出', lab: '实验', requirements: '运行要求', keyCode: '关键代码', codePath: '代码路径',
  modifiableParams: '可调参数', change: '调整说明', expectedOutput: '预期输出', commonErrors: '常见错误',
  error: '错误', fix: '修复', validation: '验证标准', simulation: '模拟', description: '说明',
  params: '参数', default: '默认值', reference: '官方参考', native: '原生实验', boundary: '边界',
  notPortable: '不可迁移功能', review: '复盘', reflectionPrompts: '反思问题', knowledgeCheck: '知识检查',
  explanation: '解释', clientRole: '客户角色', etc: '',
  tags: '标签', titleZh: '中文标题', category: '分类', categories: '分类', cards: '卡牌', example: '示例',
  definition: '技术定义', function: '功能', limitations: '局限', cost: '成本/复杂度', output: '输出',
  name: '名称', zh: '中文名', term: '术语', terms: '术语', icon: '图标', id: '标识',
  labelEn: '英文标签', labelZh: '中文标签', rules: '规则', intro: '引导', generated: '生成日期',
  queries: '问题', questions: '题目', target: '目标', retry: '重试提示', success: '成功提示',
  subtitleEn: '英文副标题', english: '英文', modules: '模块', safe: '安全行为', risk: '风险',
  profile: '档案', difficultyLabel: '难度标签', localPath: '本地路径',
  command: '命令/运行指令', args: '示例参数', samples: '示例',
  configOptions: '配置选项', candidates: '候选用例', parts: '组件',
  slots: '槽位', datasetRules: '数据集规则', operations: '操作',
  applicants: '申请人', drafts: '草稿', conflicts: '冲突',
  compliance: '合规', documents: '文档', evidence: '证据'
};

function fieldLabel(key) {
  return FIELD_LABELS[key] || key;
}

export function readJsonAt(commit, rel) {
  if (commit === null) {
    return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
  }
  const raw = execFileSync('git', ['show', `${commit}:${rel}`], { encoding: 'utf8', cwd: ROOT });
  return JSON.parse(raw);
}

function hasCJK(value) {
  return /[\u3400-\u9fff]/.test(String(value || ''));
}

function walkStrings(value, currentPath, out) {
  if (typeof value === 'string') {
    out.push({ path: currentPath, value });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkStrings(item, currentPath.concat(String(index)), out));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      walkStrings(item, currentPath.concat(key), out);
    }
  }
}

function valueAtPath(root, targetPath) {
  let node = root;
  for (const part of targetPath) {
    if (node === null || node === undefined) return undefined;
    node = node[part];
  }
  return node;
}

function isNumeric(value) {
  return /^\d+$/.test(value);
}

function commandLooksLikeProse(value) {
  if (hasCJK(value)) return true;
  if (/&&|;|\n/.test(value)) return false;
  return /\s/.test(value.trim()) && /[A-Za-z]{2,}/.test(value);
}

function shouldExcludeChapter(pathParts, value) {
  const last = pathParts[pathParts.length - 1] || '';
  const parent = pathParts[pathParts.length - 2] || '';
  const joined = pathParts.join('.');

  // Commands are code and normally excluded. A translated prose instruction
  // (for example the Claude Code walkthrough) is display text and must be kept.
  if (last === 'command') return !commandLooksLikeProse(value);
  // Schema sample arguments are API input values. Keep only localized prose
  // samples; identifiers, dates and enum values remain code.
  if (pathParts.includes('args')) return !hasCJK(value);

  // Internal identifiers and code/configuration data.
  const alwaysExcludedFinal = new Set([
    'id', 'number', 'type', 'code', 'codePath', 'nativeCodePath', 'command',
    'status', 'skills', 'prerequisites', 'conceptIds', 'art', 'icon', 'best',
    'value', 'path', 'url', 'license', 'target', 'correct', 'correctOrder',
    'valid', 'flawed', 'safety', 'pool', 'optional', 'requires',
    'required', 'enum', 'fixes', 'checks', 'requiresOperation'
  ]);
  if (alwaysExcludedFinal.has(last)) return true;

  if (last === 'role' && joined.includes('request.messages')) return true;
  if (last === 'source' && !joined.includes('evidence')) return true;
  if (last === 'name' && (joined.includes('lab.modifiableParams') || joined.includes('lab.simulation.params'))) return true;
  if (last === 'default' && !hasCJK(value)) return true;
  if (last === 'kind' && !(joined.includes('learn.interactive.steps') || joined.includes('.parts.'))) return true;
  if (last === 'expected' && (joined.includes('practice.data.slots') || joined.includes('challenge.data.slots') || joined.includes('challenge.data.operations'))) return true;

  // String-array members that are identifiers rather than display text.
  if (isNumeric(last) && ID_ARRAY_KEYS.has(parent)) {
    if (joined.includes('lab.native.requires')) return false;
    return true;
  }

  // Subtrees that are exclusively code, parameters or configuration values.
  if (pathParts.includes('art')) return true;
  if (pathParts.includes('blocks')) return true;
  if (pathParts.includes('baselineConfig')) return true;
  if (pathParts.includes('args')) return true;
  if (pathParts.includes('schema')) {
    return !(last === 'description' || last === 'title');
  }

  if (joined.includes('lab.native.requires') || joined.includes('lab.native.notPortable')) return false;

  return false;
}

function chapterStage(pathParts) {
  const first = pathParts[0] || '';
  if (['title', 'subtitle', 'mechanism', 'mechanismBlurb', 'mechanismTags', 'client', 'objectives', 'learnOutcomes', 'difficulty'].includes(first)) return 'metadata';
  if (first === 'provenance') return 'sources';
  if (first === 'story') return 'story';
  if (first === 'learn') return 'learn';
  if (first === 'practice') return 'practice';
  if (first === 'challenge') return 'challenge';
  if (first === 'lab') return 'lab';
  if (first === 'review') return 'review';
  return 'metadata';
}

const STAGE_ZH = {
  metadata: '章节信息', sources: '来源映射', story: '剧情', learn: '学习', practice: '练习',
  challenge: '挑战', lab: '实验', review: '复盘'
};

export function describePath(pathParts, dropFirst = false) {
  const parts = dropFirst ? pathParts.slice(1) : pathParts;
  const pieces = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (isNumeric(part)) continue;
    const next = parts[i + 1];
    pieces.push(fieldLabel(part) + (next !== undefined && isNumeric(next) ? ` ${Number(next) + 1}` : ''));
  }
  return pieces.join(' · ') || '文本';
}

function clonePath(pathParts) {
  return pathParts.slice();
}

function originalFor(oldRoot, pathParts, currentValue) {
  const oldValue = valueAtPath(oldRoot, pathParts);
  if (typeof oldValue === 'string') {
    if (hasCJK(oldValue)) {
      return hasCJK(currentValue) ? null : String(currentValue);
    }
    return oldValue;
  }
  return hasCJK(currentValue) ? null : String(currentValue);
}

function addRecord(records, record) {
  records.push(record);
}

function chapterRecords(records, id) {
  const rel = `curriculum/chapters/${id}.json`;
  const current = readJsonAt(null, rel);
  const old = readJsonAt(OLD_COMMIT, rel);
  const strings = [];
  walkStrings(current, [], strings);
  for (const { path: pathParts, value } of strings) {
    if (!value || shouldExcludeChapter(pathParts, value)) continue;
    const stage = chapterStage(pathParts);
    const rest = pathParts.slice(stage === 'metadata' ? 0 : 1);
    const context = `${STAGE_ZH[stage]} · ${describePath(rest)}`;
    const recordId = `${id}.${pathParts.join('.')}`;
    addRecord(records, {
      id: recordId,
      chapter: id,
      stage,
      source_file: rel,
      context: `${context}${pathParts.includes('officialTitle') || pathParts.includes('originalTitle') ? '（官方专有标题）' : ''}`,
      original_en: originalFor(old, pathParts, value),
      current_zh: value,
      revised_zh: '',
      max_length: null,
      placeholders: []
    });
  }
}

function cardRecords(records) {
  const rel = 'curriculum/cards.json';
  const current = readJsonAt(null, rel);
  const old = readJsonAt(OLD_COMMIT, rel);
  const strings = [];
  walkStrings(current, [], strings);
  for (const { path: pathParts, value } of strings) {
    const last = pathParts[pathParts.length - 1];
    if (!value) continue;
    if (last === 'id' || last === 'category' || last === 'icon') continue;
    if (pathParts[0] === 'categories') {
      if (last !== 'label') continue;
      const category = current.categories[Number(pathParts[1])];
      const context = `卡牌分类：${value}`;
      addRecord(records, {
        id: `cardCategory.${category.id}.label`,
        chapter: 'cards',
        stage: 'cards',
        source_file: rel,
        context,
        original_en: originalFor(old, pathParts, value),
        current_zh: value,
        revised_zh: '',
        max_length: null,
        placeholders: []
      });
      continue;
    }
    if (pathParts[0] !== 'cards') continue;
    const card = current.cards[Number(pathParts[1])];
    const field = pathParts.slice(2).join('.');
    if (!['name', 'zh', 'definition', 'function', 'input', 'output', 'limitations', 'cost', 'example'].includes(pathParts[2])) continue;
    const context = `技术卡牌 · ${card?.zh || card?.name || pathParts[1]} · ${fieldLabel(pathParts[2])}`;
    addRecord(records, {
      id: `card.${card.id}.${field}`,
      chapter: 'cards',
      stage: 'cards',
      source_file: rel,
      context,
      original_en: originalFor(old, pathParts, value),
      current_zh: value,
      revised_zh: '',
      max_length: null,
      placeholders: []
    });
  }
}

function glossaryRecords(records) {
  const rel = 'curriculum/glossary.json';
  const current = readJsonAt(null, rel);
  const old = readJsonAt(OLD_COMMIT, rel);
  const strings = [];
  walkStrings(current, [], strings);
  for (const { path: pathParts, value } of strings) {
    if (!value || pathParts[0] !== 'terms') continue;
    const last = pathParts[pathParts.length - 1];
    if (last === 'chapters') continue;
    if (!['term', 'zh', 'definition', 'example'].includes(last)) continue;
    if (pathParts.length !== 3) continue;
    const term = current.terms[pathParts[1]];
    addRecord(records, {
      id: `glossary.${term.id}.${last}`,
      chapter: 'glossary',
      stage: 'glossary',
      source_file: rel,
      context: `术语表 · ${term.zh || term.term} · ${fieldLabel(last)}`,
      original_en: originalFor(old, pathParts, value),
      current_zh: value,
      revised_zh: '',
      max_length: null,
      placeholders: []
    });
  }
}

function diagnosticRecords(records) {
  const rel = 'curriculum/diagnostic.json';
  const current = readJsonAt(null, rel);
  const old = readJsonAt(OLD_COMMIT, rel);
  const strings = [];
  walkStrings(current, [], strings);
  for (const { path: pathParts, value } of strings) {
    const last = pathParts[pathParts.length - 1];
    if (!value || last === 'id') continue;
    if (pathParts[0] === 'questions' && pathParts[2] === 'options' && last === 'text') {
      // Included below; option ids were excluded above.
    }
    addRecord(records, {
      id: `diagnostic.${pathParts.join('.')}`,
      chapter: 'onboarding',
      stage: 'assessment',
      source_file: rel,
      context: `能力检查 · ${describePath(pathParts)}`,
      original_en: originalFor(old, pathParts, value),
      current_zh: value,
      revised_zh: '',
      max_length: null,
      placeholders: []
    });
  }
}

function tutorialRecords(records) {
  const rel = 'curriculum/tutorial.json';
  const current = readJsonAt(null, rel);
  const old = readJsonAt(OLD_COMMIT, rel);
  const strings = [];
  walkStrings(current, [], strings);
  for (const { path: pathParts, value } of strings) {
    const last = pathParts[pathParts.length - 1];
    if (!value || last === 'id' || last === 'kind' || last === 'target') continue;
    addRecord(records, {
      id: `tutorial.${pathParts.join('.')}`,
      chapter: 'onboarding',
      stage: 'tutorial',
      source_file: rel,
      context: `交互教程 · ${describePath(pathParts)}`,
      original_en: originalFor(old, pathParts, value),
      current_zh: value,
      revised_zh: '',
      max_length: null,
      placeholders: []
    });
  }
}

function sourceRecords(records) {
  const rel = 'curriculum/sources.json';
  const current = readJsonAt(null, rel);
  const old = readJsonAt(OLD_COMMIT, rel);
  const strings = [];
  walkStrings(current, [], strings);
  for (const { path: pathParts, value } of strings) {
    const last = pathParts[pathParts.length - 1];
    if (!value) continue;
    if (pathParts[0] === 'sources') {
      if (['id', 'repo', 'url', 'commit', 'license'].includes(last)) continue;
      if (last === 'localPath' && !hasCJK(value)) continue;
      const sourceIndex = pathParts[1];
      if (!isNumeric(sourceIndex)) continue;
      const source = current.sources[Number(sourceIndex)];
      let fieldLabelText;
      if (pathParts.length === 3) {
        if (!['name', 'note', 'boundary', 'licenseNote', 'localPath'].includes(pathParts[2])) continue;
        fieldLabelText = fieldLabel(pathParts[2]);
      } else if (pathParts.length === 4 && ['usedFor', 'notUsed'].includes(pathParts[2])) {
        fieldLabelText = `${fieldLabel(pathParts[2])} ${Number(pathParts[3]) + 1}`;
      } else {
        continue;
      }
      addRecord(records, {
        id: `sources.${source.id}.${pathParts.slice(2).join('.')}`,
        chapter: 'sources',
        stage: 'sources',
        source_file: rel,
        context: `来源页面 · ${source.name} · ${fieldLabelText}`,
        original_en: originalFor(old, pathParts, value),
        current_zh: value,
        revised_zh: '',
        max_length: null,
        placeholders: []
      });
    } else if (pathParts.length === 1 && last === 'note') {
      addRecord(records, {
        id: 'sources.note',
        chapter: 'sources',
        stage: 'sources',
        source_file: rel,
        context: '来源页面 · 来源说明',
        original_en: originalFor(old, pathParts, value),
        current_zh: value,
        revised_zh: '',
        max_length: null,
        placeholders: []
      });
    } else if (pathParts.length === 1 && last === 'adaptationStatement') {
      addRecord(records, {
        id: 'sources.adaptationStatement',
        chapter: 'sources',
        stage: 'sources',
        source_file: rel,
        context: '来源页面 · 来源改编声明',
        original_en: originalFor(old, pathParts, value),
        current_zh: value,
        revised_zh: '',
        max_length: null,
        placeholders: []
      });
    }
  }
}

export function extractDataRecords() {
  const records = [];
  CHAPTER_IDS.forEach((id) => chapterRecords(records, id));
  cardRecords(records);
  glossaryRecords(records);
  diagnosticRecords(records);
  tutorialRecords(records);
  sourceRecords(records);
  return records;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const records = extractDataRecords();
  const counts = {};
  for (const record of records) counts[record.chapter] = (counts[record.chapter] || 0) + 1;
  console.log(JSON.stringify({ total: records.length, counts, sample: records.slice(0, 3) }, null, 2));
}
