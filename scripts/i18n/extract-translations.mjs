import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { parse as parseHtml } from 'node-html-parser';
import { extractDataRecords } from './extract-data.mjs';
import { sortRecords, renderMarkdown, summarizeGroups } from './translation-format.mjs';
import {
  analyzeUiSource,
  hasCjk,
  UI_ENGLISH_LABELS,
  tokensInText,
  tokenSummary,
  hasHtmlMarkup
} from './extract-ui-source.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '../..');
export const OLD_COMMIT = '663480d';
export const OUTPUT_JSON = path.join(ROOT, 'translation_export.json');
export const OUTPUT_MD = path.join(ROOT, 'translation_export.md');

const UI_FILES = [
  'public/js/app.js',
  'public/js/library.js',
  'public/js/mission-rail.js',
  'public/js/mission-meta.js',
  'public/js/mission.js',
  'public/js/learn.js',
  'public/js/mission-labs.js',
  'public/js/mission-review.js',
  'public/js/activities.js',
  'public/js/activities-core.js',
  'public/js/activities-eval.js',
  'public/js/activities-capstone.js',
  'public/js/activity-helpers.js',
  'public/js/portfolio.js',
  'public/js/dom.js',
  'public/js/art.js',
  'public/js/progress.js',
  'public/js/preboot.js',
  'public/js/sanitize.js',
  'server/server.mjs',
  'public/js/onboarding.js'
];

const APP_STAGE_BY_FUNCTION = {
  topbar: ['navigation', '顶部导航'],
  render: ['shell', '应用外壳'],
  loadStoredProgress: ['storage', '本地进度'],
  saveProgress: ['storage', '本地进度'],
  openTutor: ['tutor', 'AI 导师界面'],
  localTutorQuestion: ['tutor', 'AI 导师界面'],
  sourceModal: ['sources', '来源弹窗'],
  cardDetailModal: ['cards', '卡牌详情弹窗'],
  setMode: ['settings', '设置与模式'],
  setFontScale: ['settings', '设置与模式'],
  setFontFamily: ['settings', '设置与模式'],
  applyFontScale: ['settings', '设置与模式'],
  applyFontFamily: ['settings', '设置与模式'],
  refreshStatus: ['settings', '设置与模式'],
  resetProgress: ['settings', '设置与模式'],
  downloadPythonPrototype: ['portfolio', '作品集与导出'],
  boot: ['startup', '启动'],
  fetchJson: ['shell', '应用外壳'],
  completeStoryStage: ['mission', '章节任务反馈'],
  completeLearnStage: ['mission', '章节任务反馈'],
  completeTaskStage: ['mission', '章节任务反馈'],
  completeLabStage: ['mission', '章节任务反馈'],
  completeReviewStage: ['mission', '章节任务反馈']
};

const LIBRARY_STAGE_BY_FUNCTION = {
  renderHomeView: ['home', '首页'],
  renderCardsView: ['cards', '卡牌库页面'],
  renderGlossaryView: ['glossary', '术语表页面'],
  renderSourcesView: ['sources', '来源页面'],
  renderPortfolioView: ['portfolio', '作品集页面'],
  renderSettingsView: ['settings', '设置与模式'],
  modeCard: ['settings', '设置与模式'],
  syncFontControls: ['settings', '设置与模式'],
  syncFontFamilyControls: ['settings', '设置与模式']
};

const ONBOARDING_STAGE_BY_FUNCTION = {
  onboardingShell: ['onboarding', '新手引导'],
  renderWelcome: ['welcome', '欢迎页'],
  renderProfile: ['profile', '学习档案'],
  renderAssessment: ['assessment', '能力检查'],
  renderTutorial: ['tutorial', '交互教程'],
  renderPlacement: ['first_mission', '现场训练'],
  renderFieldPath: ['first_mission', '现场训练']
};

const FILE_SCOPE = {
  'public/js/app.js': ['common', 'shell', '应用外壳'],
  'public/js/library.js': ['common', 'library', '资料库'],
  'public/js/onboarding.js': ['onboarding', 'onboarding', '新手引导'],
  'public/js/mission.js': ['common', 'mission', '章节任务'],
  'public/js/mission-meta.js': ['common', 'stage_meta', '阶段简报'],
  'public/js/mission-rail.js': ['common', 'mission_nav', '章节导航'],
  'public/js/mission-labs.js': ['common', 'lab', '实验台界面'],
  'public/js/mission-review.js': ['common', 'review', '复盘界面'],
  'public/js/learn.js': ['common', 'learn', '学习互动界面'],
  'public/js/activities.js': ['common', 'activities', '练习/挑战活动'],
  'public/js/activities-core.js': ['common', 'activities', '练习/挑战活动'],
  'public/js/activities-eval.js': ['common', 'activities', '练习/挑战活动'],
  'public/js/activities-capstone.js': ['common', 'final_project', '最终项目活动'],
  'public/js/activity-helpers.js': ['common', 'activity_helpers', '互动辅助文本'],
  'public/js/portfolio.js': ['common', 'portfolio', '作品集与导出'],
  'public/js/dom.js': ['common', 'ui_common', '通用弹窗与提示'],
  'public/js/art.js': ['common', 'art', '角色与插画文字'],
  'public/js/progress.js': ['common', 'progress', '技能、等级与进度标签'],
  'public/js/preboot.js': ['common', 'startup', '启动前设置'],
  'public/js/sanitize.js': ['common', 'ui_common', '通用安全辅助'],
  'server/server.mjs': ['common', 'server', '本地服务器']
};

function readCurrent(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function readOld(rel) {
  try {
    return execFileSync('git', ['show', `${OLD_COMMIT}:${rel}`], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    });
  } catch {
    return null;
  }
}

function fileStem(rel) {
  return path.basename(rel, path.extname(rel));
}

function scopeFor(file, fn) {
  if (file === 'public/js/app.js' && APP_STAGE_BY_FUNCTION[fn]) {
    return { chapter: 'common', stage: APP_STAGE_BY_FUNCTION[fn][0], page: APP_STAGE_BY_FUNCTION[fn][1] };
  }
  if (file === 'public/js/library.js' && LIBRARY_STAGE_BY_FUNCTION[fn]) {
    return { chapter: 'common', stage: LIBRARY_STAGE_BY_FUNCTION[fn][0], page: LIBRARY_STAGE_BY_FUNCTION[fn][1] };
  }
  if (file === 'public/js/onboarding.js' && ONBOARDING_STAGE_BY_FUNCTION[fn]) {
    return { chapter: 'onboarding', stage: ONBOARDING_STAGE_BY_FUNCTION[fn][0], page: ONBOARDING_STAGE_BY_FUNCTION[fn][1] };
  }
  const entry = FILE_SCOPE[file] || ['common', 'ui', '界面'];
  return { chapter: entry[0], stage: entry[1], page: entry[2] };
}

function idPart(value) {
  return String(value || 'module').replace(/[^A-Za-z0-9_$]+/g, '_');
}

function pad(index, width = 4) {
  return String(index).padStart(width, '0');
}

function oldMap(items, keyOf) {
  const map = new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (!map.has(key)) map.set(key, item);
  }
  return map;
}

function mapKey(item) {
  return `${item.signature}#${item.signatureOccurrence}`;
}

function deriveEnglish(currentText, oldText) {
  if (typeof oldText === 'string' && oldText.length > 0 && !hasCjk(oldText)) return oldText;
  if (!hasCjk(currentText)) return currentText;
  return null;
}

function ensureUnique(records) {
  const seen = new Set();
  for (const record of records) {
    if (seen.has(record.id)) {
      throw new Error(`重复 ID：${record.id}`);
    }
    seen.add(record.id);
  }
}

function expandContext(context, fallbackTokenMap, placeholders, note) {
  const bits = [context];
  if (note) bits.push(note);
  const tokenNote = tokenSummary(placeholders, fallbackTokenMap);
  if (tokenNote) bits.push(`动态变量：${tokenNote}`);
  return bits.filter(Boolean).join('；');
}

function deriveUiEnglish(currentText, oldMessage) {
  return deriveEnglish(currentText, oldMessage?.text);
}

function baseUiRecord({ id, chapter, stage, file, context, original, current, maxLength, placeholders }) {
  return {
    id,
    chapter,
    stage,
    source_file: file,
    context,
    original_en: original,
    current_zh: current,
    revised_zh: '',
    max_length: maxLength ?? null,
    placeholders
  };
}

function buildUiRecords() {
  const records = [];
  const promptRecords = [];
  const oldMapsByFile = new Map();
  const analyses = new Map();

  for (const file of UI_FILES) {
    const currentSource = readCurrent(file);
    const oldSource = readOld(file);
    const current = analyzeUiSource(currentSource, file);
    const old = oldSource === null ? null : analyzeUiSource(oldSource, file);
    analyses.set(file, { current, old });
    oldMapsByFile.set(file, old ? {
      html: oldMap(old.htmlMessages, (item) => mapKey(item)),
      templates: oldMap(old.templates, (item) => mapKey(item)),
      strings: oldMap(old.strings, (item) => mapKey(item))
    } : { html: new Map(), templates: new Map(), strings: new Map() });
  }

  for (const file of UI_FILES) {
    const { current } = analyses.get(file);
    const oldMaps = oldMapsByFile.get(file);
    const stem = fileStem(file);
    const isServer = file === 'server/server.mjs';

    for (const template of current.templates) {
      const scope = scopeFor(file, template.pageFn);

      if (template.isHtml) {
        for (let messageIndex = 0; messageIndex < template.messages.length; messageIndex++) {
          const message = template.messages[messageIndex];
          const key = mapKey(message);
          const oldMessage = oldMaps.html.get(key) ?? null;
          const placeholders = tokensInText(message.text);
          let page = scope;
          let context;
          if (message.path === 'root') {
            context = `${scope.page} · ${template.pageFn} · 内联 HTML 片段（根层文本）`;
          } else {
            context = `${scope.page} · ${template.pageFn} · ${message.path || message.tag}${message.attr && message.attr !== '#text' ? ` ${message.attr}` : message.attr === '#text' ? ' 文本节点' : ''}`;
          }
          if (!hasCjk(message.text)) context += '（当前保留英文）';
          context = expandContext(context, message.tokenMap, placeholders, null);
          const id = `ui.${stem}.${idPart(template.pageFn)}.t${pad(template.index)}.m${pad(messageIndex)}`;
          records.push(baseUiRecord({
            id,
            chapter: page.chapter,
            stage: page.stage,
            file,
            context,
            original: deriveUiEnglish(message.text, oldMessage),
            current: message.text,
            maxLength: message.maxLength,
            placeholders
          }));
        }
        continue;
      }

      // Main-window tabs use a branded template. Include it as UI text even
      // though the static label is intentionally English.
      const isPageTitle = file === 'public/js/app.js'
        && template.pageFn === 'render'
        && template.text.includes('AI Engineer Academy');
      const isAiPrompt = file === 'public/js/app.js'
        && template.pageFn === 'openTutor'
        && template.text.includes('{{chapter.number}}')
        && template.text.includes('{{meta.stageLabel}}');
      const isServerUserPrompt = isServer
        && template.pageFn === 'handleTutor'
        && template.text.includes('{{context}}')
        && template.text.includes('{{message}}');

      if (!hasCjk(template.text) && !isPageTitle) continue;
      if (isAiPrompt || isServerUserPrompt) continue;

      const message = template.messages[0] || {
        text: template.text,
        tokenMap: template.tokenMap,
        maxLength: null
      };
      const key = mapKey(template);
      const oldTemplate = oldMaps.templates.get(key) ?? null;
      const oldMessage = oldTemplate && !oldTemplate.isHtml
        ? (oldTemplate.messages[0] || { text: oldTemplate.text })
        : null;
      const placeholders = tokensInText(message.text);
      let context;
      if (file === 'public/js/app.js' && isPageTitle) {
        context = `浏览器标签页标题模板（路由变化时动态替换章节标题）`;
      } else {
        context = `${scope.page} · ${template.pageFn}`;
        if (template.localContext) context += ` · ${template.localContext}`;
        context += isServer ? ' · 服务器消息模板' : ' · 文本模板';
        if (isPageTitle) context += '（浏览器标签页标题）';
        if (!hasCjk(message.text)) context += '（当前保留英文）';
      }
      context = expandContext(context, message.tokenMap, placeholders, null);
      const id = `ui.${stem}.${idPart(template.pageFn)}.t${pad(template.index)}.m0000`;
      records.push(baseUiRecord({
        id,
        chapter: scope.chapter,
        stage: scope.stage,
        file,
        context,
        original: deriveUiEnglish(message.text, oldMessage),
        current: message.text,
        maxLength: null,
        placeholders
      }));
    }

    for (const stringItem of current.strings) {
      if (isServer && stringItem.pageFn === 'socraticSystemPrompt') continue;
      const fileIncluded = isServer
        ? hasCjk(stringItem.value)
        : (hasCjk(stringItem.value) || UI_ENGLISH_LABELS.has(stringItem.value));
      if (!fileIncluded) continue;

      const scope = scopeFor(file, stringItem.pageFn);
      const oldItem = oldMaps.strings.get(mapKey(stringItem)) ?? null;
      const placeholders = [];
      let context = `${scope.page} · ${stringItem.pageFn}`;
      if (stringItem.localContext) context += ` · ${stringItem.localContext}`;
      context += ' · 字符串标签';
      if (hasHtmlMarkup(stringItem.value)) context += '（含 HTML）';
      if (!hasCjk(stringItem.value)) context += '（当前保留英文）';
      context = expandContext(context, null, placeholders, null);
      records.push(baseUiRecord({
        id: `ui.${stem}.${idPart(stringItem.pageFn)}.s${pad(stringItem.index)}`,
        chapter: scope.chapter,
        stage: scope.stage,
        file,
        context,
        original: deriveEnglish(stringItem.value, oldItem?.value),
        current: stringItem.value,
        maxLength: null,
        placeholders
      }));
    }
  }

  // AI prompts deliberately live outside the visible UI namespace.
  const serverAnalysis = analyses.get('server/server.mjs');
  const serverOld = oldMapsByFile.get('server/server.mjs');
  if (serverAnalysis) {
    const currentLines = serverAnalysis.current.strings
      .filter((item) => item.pageFn === 'socraticSystemPrompt' && item.value.trim().length > 0);
    const oldLines = serverAnalysis.old?.strings.filter((item) => item.pageFn === 'socraticSystemPrompt' && item.value.trim().length > 0) || [];
    currentLines.forEach((line, index) => {
      const oldLine = oldLines[index] || null;
      promptRecords.push(baseUiRecord({
        id: `prompt.tutor.system.${pad(index + 1, 2)}`,
        chapter: 'common',
        stage: 'tutor_prompt',
        file: 'server/server.mjs',
        context: `AI 导师系统提示词 · 第 ${index + 1} 行 / 共 ${currentLines.length} 行（内部提示词，不显示在界面）`,
        original: deriveEnglish(line.value, oldLine?.value),
        current: line.value,
        maxLength: null,
        placeholders: []
      }));
    });

    const userPromptTemplate = serverAnalysis.current.templates.find((template) => (
      !template.isHtml
      && template.pageFn === 'handleTutor'
      && template.text.includes('{{context}}')
      && template.text.includes('{{message}}')
    ));
    if (userPromptTemplate) {
      const oldTemplate = serverOld.templates.get(mapKey(userPromptTemplate)) ?? null;
      const oldMessage = oldTemplate && !oldTemplate.isHtml ? { text: oldTemplate.text } : null;
      const placeholders = tokensInText(userPromptTemplate.text);
      promptRecords.push(baseUiRecord({
        id: 'prompt.tutor.userContent',
        chapter: 'common',
        stage: 'tutor_prompt',
        file: 'server/server.mjs',
        context: expandContext(
          'AI 导师用户消息模板 · 包含游戏上下文、学习者问题（内部提示，不显示在界面）',
          userPromptTemplate.tokenMap,
          placeholders,
          null
        ),
        original: deriveEnglish(userPromptTemplate.text, oldMessage?.text),
        current: userPromptTemplate.text,
        maxLength: null,
        placeholders
      }));
    }
  }

  const appAnalysis = analyses.get('public/js/app.js');
  if (appAnalysis) {
    const appContextTemplate = appAnalysis.current.templates.find((template) => (
      !template.isHtml
      && template.pageFn === 'openTutor'
      && template.text.includes('{{chapter.number}}')
      && template.text.includes('{{meta.stageLabel}}')
    ));
    if (appContextTemplate) {
      const oldTemplate = oldMapsByFile.get('public/js/app.js').templates.get(mapKey(appContextTemplate)) ?? null;
      const oldMessage = oldTemplate && !oldTemplate.isHtml ? { text: oldTemplate.text } : null;
      const placeholders = tokensInText(appContextTemplate.text);
      promptRecords.push(baseUiRecord({
        id: 'prompt.tutor.appContext',
        chapter: 'common',
        stage: 'tutor_prompt',
        file: 'public/js/app.js',
        context: expandContext(
          'AI 导师请求上下文模板 · 章节编号、章节标题、阶段、目标、关键术语与场景（内部提示，不显示在界面）',
          appContextTemplate.tokenMap,
          placeholders,
          null
        ),
        original: deriveEnglish(appContextTemplate.text, oldMessage?.text),
        current: appContextTemplate.text,
        maxLength: null,
        placeholders
      }));
    }
  }

  return { records, promptRecords };
}

function readStaticIndex() {
  const file = 'public/index.html';
  const currentHtml = readCurrent(file);
  const oldHtml = readOld(file);
  const extract = (html) => {
    const root = parseHtml(html);
    const noscript = root.querySelector('noscript');
    const noscriptRoot = noscript ? parseHtml(noscript.innerHTML || '') : null;
    return {
      title: root.querySelector('title')?.text || '',
      description: root.querySelector('meta[name="description"]')?.getAttribute('content') || '',
      heading: noscriptRoot?.querySelector('h1')?.text || '',
      message: noscriptRoot?.querySelector('p')?.innerHTML || ''
    };
  };
  const current = extract(currentHtml);
  const old = oldHtml ? extract(oldHtml) : {};
  const defs = [
    ['ui.index.title', 'title', '静态页面标题（浏览器标签页初始值）'],
    ['ui.index.metaDescription', 'description', '静态页面描述（meta description）'],
    ['ui.index.noscriptHeading', 'heading', '无 JavaScript 时的降级标题'],
    ['ui.index.noscriptMessage', 'message', '无 JavaScript 时的降级提示']
  ];
  return defs.map(([id, key, context]) => baseUiRecord({
    id,
    chapter: 'common',
    stage: 'static',
    file,
    context,
    original: old[key] ? deriveEnglish(current[key], old[key]) : (hasCjk(current[key]) ? null : current[key]),
    current: current[key],
    maxLength: null,
    placeholders: []
  })).filter((record) => record.current_zh);
}

function readLabs() {
  const script = path.join(HERE, 'extract-labs.py');
  if (!fs.existsSync(script)) return [];
  const raw = execFileSync('python3', [script, '--root', ROOT], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024
  });
  return JSON.parse(raw);
}

function assertExportShape(records) {
  const seen = new Set();
  const requiredKeys = [
    'id', 'chapter', 'stage', 'source_file', 'context', 'original_en',
    'current_zh', 'revised_zh', 'max_length', 'placeholders', 'protected'
  ];
  for (const record of records) {
    for (const key of requiredKeys) {
      if (!(key in record)) throw new Error(`记录缺少字段 ${key}：${record.id || '(no id)'}`);
    }
    const extra = Object.keys(record).filter((key) => !requiredKeys.includes(key));
    if (extra.length) throw new Error(`记录含额外字段 ${extra.join(',')}：${record.id}`);
    if (seen.has(record.id)) throw new Error(`重复 ID：${record.id}`);
    seen.add(record.id);
    for (const key of ['id', 'chapter', 'stage', 'source_file', 'context']) {
      if (typeof record[key] !== 'string' || !record[key]) {
        throw new Error(`字段 ${key} 不是非空字符串：${record.id}`);
      }
    }
    if (!Array.isArray(record.placeholders)) throw new Error(`placeholders 不是数组：${record.id}`);
    if (record.revised_zh !== '') throw new Error(`revised_zh 非空：${record.id}`);
    if (record.original_en !== null && typeof record.original_en !== 'string') {
      throw new Error(`original_en 类型错误：${record.id}`);
    }
    if (typeof record.current_zh !== 'string') throw new Error(`current_zh 类型错误：${record.id}`);
    if (record.max_length !== null && typeof record.max_length !== 'number') {
      throw new Error(`max_length 类型错误：${record.id}`);
    }
    if (typeof record.protected !== 'boolean') {
      throw new Error(`protected 类型错误：${record.id}`);
    }
    for (const token of record.placeholders) {
      if (typeof token !== 'string') throw new Error(`占位符类型错误：${record.id}`);
    }
  }
  for (let index = 0; index < 10; index++) {
    const chapter = `ch${String(index).padStart(2, '0')}`;
    if (!records.some((record) => record.chapter === chapter)) {
      throw new Error(`缺少章节：${chapter}`);
    }
  }
}

export function isProtectedRecord(record) {
  if (!/^ch\d\d$/.test(record.chapter)) return false;
  if (record.id.endsWith('.category')) return true;
  if (record.id.includes('.datasetRules.requiredCategories.')) return true;
  if (record.id.includes('.datasetRules.optionalCategories.')) return true;
  if (/\.parts\.\d+\.kind$/.test(record.id)) return true;
  return false;
}

function writeFileAtomic(filePath, content) {
  const tempPath = `${filePath}.tmp-${process.pid}`;
  fs.writeFileSync(tempPath, content);
  fs.renameSync(tempPath, filePath);
}

function writeResources(records, { generatedAt, force }) {
  const localeDir = path.join(ROOT, 'i18n/locales');
  const sourceDir = path.join(ROOT, 'i18n/source');
  const target = path.join(localeDir, 'zh-CN.json');
  if (fs.existsSync(target) && !force) {
    throw new Error(`语言资源已存在：${path.relative(ROOT, target)}；如需重置请加 --force-resources`);
  }
  fs.mkdirSync(localeDir, { recursive: true });
  fs.mkdirSync(sourceDir, { recursive: true });

  const zh = {};
  const en = {};
  for (const record of records) {
    zh[record.id] = record.current_zh;
    if (record.original_en !== null) en[record.id] = record.original_en;
  }
  writeFileAtomic(path.join(localeDir, 'zh-CN.json'), JSON.stringify(zh, null, 2) + '\n');
  writeFileAtomic(path.join(sourceDir, 'en.json'), JSON.stringify(en, null, 2) + '\n');

  const manifest = {
    kind: 'ai-engineer-academy-i18n-resources',
    version: 1,
    generatedAt,
    oldCommit: OLD_COMMIT,
    currentCommit: currentCommit(),
    recordCount: records.length,
    originalEnCount: records.filter((record) => record.original_en !== null).length,
    originalEnMissing: records.filter((record) => record.original_en === null).length,
    protectedIds: records.filter((record) => record.protected).map((record) => record.id),
    maxLengths: Object.fromEntries(
      records
        .filter((record) => record.max_length !== null && record.max_length !== undefined)
        .map((record) => [record.id, record.max_length])
    ),
    notes: [
      'Flat resource maps keyed by translation_export ID.',
      'The game UI currently reads its text from course JSON and JavaScript source; these resource files are the staged migration layer and are not wired into the UI in this round.',
      'Never modify game content through this tool; use import-translations.mjs for revised_zh values.'
    ]
  };
  writeFileAtomic(path.join(ROOT, 'i18n/manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
}

function currentCommit() {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

export function ensureExportMayBeOverwritten(exportPath, { force = false } = {}) {
  if (!fs.existsSync(exportPath)) return { pending: 0 };
  let document;
  try {
    document = JSON.parse(fs.readFileSync(exportPath, 'utf8'));
  } catch (error) {
    if (force) return { pending: null };
    throw new Error(`现有导出文件无法解析，拒绝覆盖：${error.message}`);
  }
  const records = Array.isArray(document) ? document : document?.records;
  if (!Array.isArray(records)) {
    if (force) return { pending: null };
    throw new Error('现有导出文件结构无法识别，拒绝覆盖；若确定丢弃请加 --force');
  }
  const pending = records.filter((record) => (
    record && typeof record.revised_zh === 'string' && record.revised_zh.length > 0
  )).length;
  if (pending > 0 && !force) {
    throw new Error(
      `现有 translation_export.json 仍含 ${pending} 条未导入修订；请先导入，或显式加 --force 覆盖（覆盖前会备份）。`
    );
  }
  return { pending };
}

export function backupExistingExports(generatedAt) {
  const files = [OUTPUT_JSON, OUTPUT_MD].filter((file) => fs.existsSync(file));
  if (!files.length) return null;
  const stamp = generatedAt.replace(/[:.]/g, '-');
  let backupDir = path.join(ROOT, 'i18n/backups/exports', stamp);
  let suffix = 1;
  while (fs.existsSync(backupDir)) backupDir = `${backupDir}-${suffix++}`;
  fs.mkdirSync(backupDir, { recursive: true });
  for (const file of files) {
    fs.copyFileSync(file, path.join(backupDir, path.basename(file)));
  }
  return backupDir;
}

export function extractTranslations() {
  const generatedAt = new Date().toISOString();
  const dataRecords = extractDataRecords();
  const ui = buildUiRecords();
  const staticRecords = readStaticIndex();
  const labRecords = readLabs();
  const records = sortRecords([
    ...dataRecords,
    ...ui.records,
    ...ui.promptRecords,
    ...staticRecords,
    ...labRecords
  ]).map((record) => ({
    ...record,
    protected: isProtectedRecord(record)
  }));
  assertExportShape(records);
  return { records, generatedAt, dataCount: dataRecords.length, uiCount: ui.records.length, promptCount: ui.promptRecords.length, labCount: labRecords.length };
}

function main() {
  const args = process.argv.slice(2);
  const initResources = args.includes('--init-resources');
  const forceResources = args.includes('--force-resources');
  const force = args.includes('--force');
  ensureExportMayBeOverwritten(OUTPUT_JSON, { force });
  const { records, generatedAt, dataCount, uiCount, promptCount, labCount } = extractTranslations();
  const exportBackup = backupExistingExports(generatedAt);
  writeFileAtomic(OUTPUT_JSON, JSON.stringify(records, null, 2) + '\n');
  writeFileAtomic(OUTPUT_MD, renderMarkdown(records, { generatedAt, oldCommit: OLD_COMMIT }));
  if (initResources || forceResources) {
    writeResources(records, { generatedAt, force: forceResources });
  }
  const groupCounts = Object.fromEntries(summarizeGroups(records));
  console.log(JSON.stringify({
    records: records.length,
    data: dataCount,
    ui: uiCount,
    prompts: promptCount,
    labs: labCount,
    groups: groupCounts,
    json: path.relative(ROOT, OUTPUT_JSON),
    markdown: path.relative(ROOT, OUTPUT_MD),
    resources: initResources || forceResources ? 'i18n/locales/zh-CN.json' : null,
    exportBackup: exportBackup ? path.relative(ROOT, exportBackup) : null
  }, null, 2));
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    main();
  } catch (error) {
    console.error(error.stack || error.message);
    process.exitCode = 1;
  }
}
