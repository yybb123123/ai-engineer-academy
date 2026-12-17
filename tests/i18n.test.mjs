import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runImport } from '../scripts/i18n/import-core.mjs';
import { validateFormattedText, validateMarkdown } from '../scripts/i18n/import-validation.mjs';
import { ensureExportMayBeOverwritten } from '../scripts/i18n/extract-translations.mjs';
import { analyzeUiSource } from '../scripts/i18n/extract-ui-source.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXPORT_PATH = path.join(ROOT, 'translation_export.json');

const FIXTURE = {
  'demo.greeting': {
    current: '你好，{{name}}。',
    original: 'Hello, {{name}}.',
    placeholders: ['{{name}}'],
    maxLength: null,
  },
  'demo.html': {
    current: '<div class="notice" title="说明">请阅读 <a href="https://example.com" title="文档">文档</a>。<span>正文</span></div>',
    original: '<div class="notice" title="Note">Read <a href="https://example.com" title="Docs">docs</a>.<span>Body</span></div>',
    placeholders: [],
    maxLength: null,
  },
  'demo.markdown': {
    current: '# 标题\n\n- 项目一\n- 项目二\n\nSee [docs](https://example.com/docs) and `npm test`.\n\n```js\nconsole.log(1)\n```\n',
    original: '# Title\n\n- One\n- Two\n\nSee [docs](https://example.com/docs) and `npm test`.\n\n```js\nconsole.log(1)\n```\n',
    placeholders: [],
    maxLength: null,
  },
  'demo.long': {
    current: '短文本',
    original: 'Short text',
    placeholders: [],
    maxLength: 3,
  },
  'demo.protected': {
    current: 'normal',
    original: 'normal',
    placeholders: [],
    maxLength: null,
  },
};

function makeFixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aia-i18n-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'i18n/locales'), { recursive: true });
  fs.mkdirSync(path.join(root, 'i18n/source'), { recursive: true });
  const baseline = {};
  const english = {};
  for (const [id, item] of Object.entries(FIXTURE)) {
    baseline[id] = item.current;
    english[id] = item.original;
  }
  fs.writeFileSync(path.join(root, 'i18n/locales/zh-CN.json'), JSON.stringify(baseline, null, 2) + '\n');
  fs.writeFileSync(path.join(root, 'i18n/source/en.json'), JSON.stringify(english, null, 2) + '\n');
  fs.writeFileSync(path.join(root, 'i18n/manifest.json'), JSON.stringify({
    maxLengths: { 'demo.long': 3 },
    protectedIds: ['demo.protected'],
  }, null, 2) + '\n');

  function record(id, revised) {
    const item = FIXTURE[id];
    return {
      id,
      chapter: 'common',
      stage: 'test',
      source_file: 'fixture',
      context: 'fixture',
      original_en: item.original,
      current_zh: item.current,
      revised_zh: revised,
      max_length: item.maxLength,
      placeholders: item.placeholders,
      protected: id === 'demo.protected',
    };
  }

  function input(records) {
    const file = path.join(root, 'input.json');
    fs.writeFileSync(file, JSON.stringify(records, null, 2));
    return file;
  }

  return {
    root,
    baseline,
    english,
    record,
    input,
    localePath: path.join(root, 'i18n/locales/zh-CN.json'),
    sourcePath: path.join(root, 'i18n/source/en.json'),
  };
}

test('current extracted text passes every import validator without false positives', () => {
  const records = JSON.parse(fs.readFileSync(EXPORT_PATH, 'utf8'));
  const bad = [];
  for (const record of records) {
    const errors = validateFormattedText({
      baseline: record.current_zh,
      revised: record.current_zh,
      placeholders: record.placeholders,
      maxLength: record.max_length,
    });
    if (errors.length) bad.push({ id: record.id, errors });
  }
  assert.deepEqual(bad, []);
});

test('translation export has the required shape, all 10 chapters, and prompt/static/lab coverage', () => {
  const records = JSON.parse(fs.readFileSync(EXPORT_PATH, 'utf8'));
  const required = [
    'id', 'chapter', 'stage', 'source_file', 'context', 'original_en',
    'current_zh', 'revised_zh', 'max_length', 'placeholders', 'protected',
  ].sort();
  assert.ok(records.length > 4000);
  const ids = new Set();
  for (const record of records) {
    assert.deepEqual(Object.keys(record).sort(), required);
    assert.equal(typeof record.id, 'string');
    assert.ok(!ids.has(record.id), `duplicate id ${record.id}`);
    ids.add(record.id);
    assert.equal(record.revised_zh, '');
    assert.ok(record.current_zh.length > 0);
    assert.ok(Array.isArray(record.placeholders));
    assert.ok(record.original_en === null || typeof record.original_en === 'string');
    assert.ok(record.max_length === null || typeof record.max_length === 'number');
    assert.equal(typeof record.protected, 'boolean');
  }
  for (let index = 0; index < 10; index++) {
    const chapter = `ch${String(index).padStart(2, '0')}`;
    assert.ok(records.some((record) => record.chapter === chapter), `missing ${chapter}`);
  }
  assert.ok(records.some((record) => record.id === 'prompt.tutor.system.01'));
  assert.ok(records.some((record) => record.id === 'prompt.tutor.userContent'));
  assert.ok(records.some((record) => record.id === 'prompt.tutor.appContext'));
  assert.ok(records.some((record) => record.id === 'ui.index.title'));
  assert.ok(records.some((record) => record.id === 'lab.ch00.main.s0014'));
  assert.ok(records.some((record) => record.id === 'ch00.title' && record.original_en === 'Engineering Bootcamp'));
  assert.equal(records.find((record) => record.id === 'ch05.challenge.data.candidates.0.category').protected, true);
  assert.equal(records.find((record) => record.id === 'ch05.challenge.data.datasetRules.requiredCategories.0').protected, true);
  assert.equal(records.find((record) => record.id === 'ch03.practice.data.parts.0.kind').protected, true);
  assert.equal(records.find((record) => record.id === 'ch01.learn.interactive.steps.0.kind').protected, false);
});

test('HTML root-level aria-label text is extracted even when the visible text is only dynamic', () => {
  const source = 'function render() { return `<span class="level" aria-label="等级 ${level} / 5">${dots}</span>`; }';
  const analysis = analyzeUiSource(source, 'public/js/sample.js');
  const messages = analysis.templates.flatMap((template) => template.messages);
  const match = messages.find((message) => message.text.includes('aria-label="等级 {{level}} / 5"'));
  assert.ok(match, 'expected the root aria-label text to be extracted');
  assert.deepEqual(match.tokenMap.get('{{level}}'), 'level');
});

test('dry run validates revisions but leaves resources and backups untouched', (t) => {
  const fixture = makeFixture(t);
  const file = fixture.input([fixture.record('demo.greeting', '您好，{{name}}。')]);
  const result = runImport({ inputPath: file, rootDir: fixture.root, apply: false });
  assert.equal(result.status, 'ready');
  assert.equal(result.changedCount, 1);
  assert.equal(JSON.parse(fs.readFileSync(fixture.localePath, 'utf8'))['demo.greeting'], '你好，{{name}}。');
  assert.equal(fs.existsSync(path.join(fixture.root, 'i18n/backups')), false);
});

test('apply updates the target resource, preserves original English, and writes a restorable backup', (t) => {
  const fixture = makeFixture(t);
  const file = fixture.input([fixture.record('demo.greeting', '您好，{{name}}。')]);
  const beforeSource = fs.readFileSync(fixture.sourcePath, 'utf8');
  const result = runImport({ inputPath: file, rootDir: fixture.root, apply: true });
  assert.equal(result.status, 'applied');
  assert.equal(result.changedCount, 1);
  assert.ok(result.backupDir && fs.existsSync(result.backupDir));
  assert.equal(JSON.parse(fs.readFileSync(fixture.localePath, 'utf8'))['demo.greeting'], '您好，{{name}}。');
  assert.equal(fs.readFileSync(fixture.sourcePath, 'utf8'), beforeSource);
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(result.backupDir, 'locales/zh-CN.json'), 'utf8'))['demo.greeting'],
    '你好，{{name}}。'
  );
  assert.ok(fs.existsSync(path.join(result.backupDir, 'source/en.json')));
  assert.ok(fs.existsSync(path.join(result.backupDir, 'manifest.json')));
});

test('valid HTML and Markdown text translations pass structure validation', (t) => {
  const fixture = makeFixture(t);
  const html = fixture.record(
    'demo.html',
    '<div class="notice" title="说明">请查阅 <a href="https://example.com" title="资料">资料</a>。<span>正文内容</span></div>'
  );
  const markdown = fixture.record(
    'demo.markdown',
    '# 题目\n\n- 项目甲\n- 项目乙\n\n参见 [文档](https://example.com/docs) 和 `npm test`。\n\n```js\nconsole.log(1)\n```\n'
  );
  const result = runImport({
    inputPath: fixture.input([html, markdown]),
    rootDir: fixture.root,
    apply: true,
  });
  assert.equal(result.status, 'applied');
  assert.equal(result.changedCount, 2);
  assert.equal(JSON.parse(fs.readFileSync(fixture.localePath, 'utf8'))['demo.html'], html.revised_zh);
  assert.equal(JSON.parse(fs.readFileSync(fixture.localePath, 'utf8'))['demo.markdown'], markdown.revised_zh);
});

test('rejects placeholder, HTML, Markdown, source-English, metadata, protected, stale-current and unknown-ID tampering', (t) => {
  const fixture = makeFixture(t);
  const cases = [
    ['placeholder', fixture.record('demo.greeting', '您好。')],
    ['html', fixture.record('demo.html', '<div class="notice" title="说明">请阅读 <a href="https://evil.example" title="文档">文档</a>。<span>正文</span></div>')],
    ['markdown-code', fixture.record('demo.markdown', '# 标题\n\n- 项目一\n- 项目二\n\nSee [docs](https://example.com/docs) and `ls`.\n\n```js\nconsole.log(1)\n```\n')],
    ['markdown-link', fixture.record('demo.markdown', '# 标题\n\n- 项目一\n- 项目二\n\nSee [docs](https://evil.example/docs) and `npm test`.\n\n```js\nconsole.log(1)\n```\n')],
    ['markdown-structure', fixture.record('demo.markdown', '# 标题\n\n项目一\n项目二\n\nSee [docs](https://example.com/docs) and `npm test`.\n\n```js\nconsole.log(1)\n```\n')],
    ['max-length', fixture.record('demo.long', '这是一段更长的文本')],
    ['original-english', { ...fixture.record('demo.greeting', '您好，{{name}}。'), original_en: 'Changed source' }],
    ['max-length-metadata', { ...fixture.record('demo.long', '短文本'), max_length: null }],
    ['protected', fixture.record('demo.protected', '校验器')],
    ['stale-current-zh', { ...fixture.record('demo.greeting', '您好，{{name}}。'), current_zh: '过期文本' }],
    ['unknown-id', { ...fixture.record('demo.greeting', '您好，{{name}}。'), id: 'demo.unknown' }],
  ];
  for (const [name, record] of cases) {
    const result = runImport({
      inputPath: fixture.input([record]),
      rootDir: fixture.root,
      apply: true,
    });
    assert.equal(result.status, 'error', name);
    assert.ok(result.errors.length > 0, name);
    assert.equal(fs.existsSync(path.join(fixture.root, 'i18n/backups')), false, name);
    assert.equal(JSON.parse(fs.readFileSync(fixture.localePath, 'utf8'))['demo.greeting'], '你好，{{name}}。', name);
  }
});


test('unknown IDs are rejected even when revised_zh is empty', (t) => {
  const fixture = makeFixture(t);
  const result = runImport({
    inputPath: fixture.input([{ ...fixture.record('demo.greeting', ''), id: 'does.not.exist' }]),
    rootDir: fixture.root,
    apply: false,
  });
  assert.equal(result.status, 'error');
  assert.ok(result.errors.some((message) => message.includes('does.not.exist')));
});

test('Markdown link targets are protected for nested labels and reference-style links', () => {
  assert.ok(validateMarkdown(
    'See [a [b]](https://example.com).\n',
    'See [甲 [乙]](https://evil.example).\n'
  ).some((message) => message.includes('链接')));
  assert.ok(validateMarkdown(
    'See [docs][guide].\n\n[guide]: https://example.com\n',
    'See [文档][指引].\n\n[guide]: https://example.com\n'
  ).some((message) => message.includes('链接')));
  assert.ok(validateMarkdown(
    'See [docs][guide].\n\n[guide]: https://example.com\n',
    'See [文档][guide].\n\n[guide]: https://example.com\n'
  ).length === 0);
});

test('re-extraction refuses to overwrite an export with pending revisions unless forced', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aia-i18n-export-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const exportPath = path.join(root, 'translation_export.json');
  fs.writeFileSync(exportPath, JSON.stringify([{ id: 'x', revised_zh: '待导入译文' }]));
  assert.throws(
    () => ensureExportMayBeOverwritten(exportPath),
    /仍含 1 条未导入修订/
  );
  assert.deepEqual(ensureExportMayBeOverwritten(exportPath, { force: true }), { pending: 1 });
  fs.writeFileSync(exportPath, JSON.stringify([{ id: 'x', revised_zh: '' }]));
  assert.deepEqual(ensureExportMayBeOverwritten(exportPath), { pending: 0 });
});

test('unchanged revisions are a no-op and do not create backups', (t) => {
  const fixture = makeFixture(t);
  const result = runImport({
    inputPath: fixture.input([{ ...fixture.record('demo.greeting', ''), revised_zh: '' }]),
    rootDir: fixture.root,
    apply: true,
  });
  assert.equal(result.status, 'noop');
  assert.equal(fs.existsSync(path.join(fixture.root, 'i18n/backups')), false);
});
