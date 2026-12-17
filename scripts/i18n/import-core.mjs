import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateFormattedText } from './import-validation.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOT = path.resolve(HERE, '../..');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function inputRecords(document) {
  if (Array.isArray(document)) return document;
  if (document && Array.isArray(document.records)) return document.records;
  throw new Error('输入文件必须是记录数组，或包含 records 数组的对象');
}

function buildBackupDirectory(resourceDir, now) {
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  const base = path.join(resourceDir, 'backups', stamp);
  let candidate = base;
  let suffix = 1;
  while (fs.existsSync(candidate)) {
    candidate = `${base}-${suffix++}`;
  }
  return candidate;
}

function writeAtomic(filePath, content) {
  const tempPath = `${filePath}.tmp-${process.pid}`;
  fs.writeFileSync(tempPath, content);
  fs.renameSync(tempPath, filePath);
}

function copyIfExists(source, destination) {
  if (fs.existsSync(source)) fs.cpSync(source, destination, { recursive: true });
}

export function runImport({ inputPath, rootDir = DEFAULT_ROOT, apply = false, now = new Date() }) {
  const root = path.resolve(rootDir);
  const i18nDir = path.join(root, 'i18n');
  const localeDir = path.join(i18nDir, 'locales');
  const sourceDir = path.join(i18nDir, 'source');
  const resourcePath = path.join(localeDir, 'zh-CN.json');
  const sourcePath = path.join(sourceDir, 'en.json');
  const manifestPath = path.join(i18nDir, 'manifest.json');

  if (!fs.existsSync(resourcePath)) throw new Error(`找不到语言资源：${resourcePath}`);
  if (!fs.existsSync(sourcePath)) throw new Error(`找不到英文源资源：${sourcePath}`);
  if (!fs.existsSync(manifestPath)) throw new Error(`找不到语言资源清单：${manifestPath}`);

  const baseline = readJson(resourcePath);
  const sourceEnglish = readJson(sourcePath);
  const manifest = readJson(manifestPath);
  const document = readJson(inputPath);
  const input = inputRecords(document);
  const expectedMaxLengths = manifest.maxLengths && typeof manifest.maxLengths === 'object'
    ? manifest.maxLengths
    : {};
  const protectedIds = new Set(Array.isArray(manifest.protectedIds) ? manifest.protectedIds : []);

  const errors = [];
  const changedIds = [];
  const seen = new Set();
  const updates = {};
  let skipped = 0;

  for (let index = 0; index < input.length; index++) {
    const record = input[index];
    if (!record || typeof record !== 'object') {
      errors.push(`第 ${index + 1} 条：不是对象`);
      continue;
    }
    if (typeof record.id !== 'string' || !record.id) {
      errors.push(`第 ${index + 1} 条：缺少非空 id`);
      continue;
    }
    const id = record.id;
    if (seen.has(id)) {
      errors.push(`${id}：输入文件中重复出现该 ID`);
      continue;
    }
    seen.add(id);
    if (typeof record.revised_zh !== 'string') {
      errors.push(`${id}：revised_zh 必须是字符串`);
      continue;
    }
    if (!Object.prototype.hasOwnProperty.call(baseline, id)) {
      errors.push(`${id}：目标语言资源中不存在该 ID`);
      continue;
    }
    if (record.revised_zh === '') {
      skipped++;
      continue;
    }
    if (!Object.prototype.hasOwnProperty.call(record, 'original_en')) {
      errors.push(`${id}：缺少 original_en 字段`);
      continue;
    }
    if (!Array.isArray(record.placeholders)) {
      errors.push(`${id}：缺少 placeholders 数组`);
      continue;
    }
    if (!Object.prototype.hasOwnProperty.call(record, 'max_length')) {
      errors.push(`${id}：缺少 max_length 字段`);
      continue;
    }
    if (typeof record.current_zh !== 'string') {
      errors.push(`${id}：缺少 current_zh 字符串`);
      continue;
    }

    const expectedOriginal = Object.prototype.hasOwnProperty.call(sourceEnglish, id) ? sourceEnglish[id] : null;
    if (record.original_en !== expectedOriginal) {
      errors.push(`${id}：original_en 与英文源资源不一致；导入器不会修改原始英文`);
      continue;
    }

    const expectedMaxLength = Object.prototype.hasOwnProperty.call(expectedMaxLengths, id)
      ? expectedMaxLengths[id]
      : null;
    if (record.max_length !== expectedMaxLength) {
      errors.push(`${id}：max_length 与资源清单不一致`);
      continue;
    }

    const baselineText = baseline[id];
    if (record.revised_zh === baselineText) {
      skipped++;
      continue;
    }
    if (protectedIds.has(id)) {
      errors.push(`${id}：受保护文本（逻辑枚举/代码绑定），不允许导入译文`);
      continue;
    }
    if (record.current_zh !== baselineText) {
      errors.push(`${id}：current_zh 已过期；请基于当前语言资源重新导出，避免覆盖较新的译文`);
      continue;
    }

    const recordErrors = validateFormattedText({
      baseline: baselineText,
      revised: record.revised_zh,
      placeholders: record.placeholders,
      maxLength: expectedMaxLength
    });
    if (recordErrors.length) {
      for (const message of recordErrors) errors.push(`${id}：${message}`);
      continue;
    }

    changedIds.push(id);
    updates[id] = record.revised_zh;
  }

  if (errors.length) {
    return {
      status: 'error',
      apply: Boolean(apply),
      inputPath,
      resourcePath,
      changedIds,
      changedCount: changedIds.length,
      skippedCount: skipped,
      errors
    };
  }

  if (!changedIds.length) {
    return {
      status: 'noop',
      apply: Boolean(apply),
      inputPath,
      resourcePath,
      changedIds: [],
      changedCount: 0,
      skippedCount: skipped,
      errors: []
    };
  }

  if (!apply) {
    return {
      status: 'ready',
      apply: false,
      inputPath,
      resourcePath,
      changedIds,
      changedCount: changedIds.length,
      skippedCount: skipped,
      errors: [],
      note: '校验通过（dry run）。加 --apply 才会写入。'
    };
  }

  const backupDir = buildBackupDirectory(i18nDir, now);
  fs.mkdirSync(backupDir, { recursive: true });
  copyIfExists(localeDir, path.join(backupDir, 'locales'));
  copyIfExists(sourceDir, path.join(backupDir, 'source'));
  if (fs.existsSync(manifestPath)) fs.copyFileSync(manifestPath, path.join(backupDir, 'manifest.json'));

  const nextBaseline = { ...baseline };
  for (const id of changedIds) nextBaseline[id] = updates[id];
  writeAtomic(resourcePath, JSON.stringify(nextBaseline, null, 2) + '\n');

  return {
    status: 'applied',
    apply: true,
    inputPath,
    resourcePath,
    backupDir,
    changedIds,
    changedCount: changedIds.length,
    skippedCount: skipped,
    errors: []
  };
}
