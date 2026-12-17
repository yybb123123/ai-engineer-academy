#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findNodeAtLocation, parseTree } from 'jsonc-parser';
import { extractTranslations } from './extract-translations.mjs';
import { analyzeUiSource } from './extract-ui-source.mjs';
import { validateFormattedText } from './import-validation.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TOKEN_RE = /\{\{[^{}]+\}\}/g;
const TOKEN_SPLIT_RE = /(\{\{[^{}]+\}\})/g;
const NUMERIC_RE = /^\d+$/;

const args = process.argv.slice(2);
const inputArg = args.find((arg) => !arg.startsWith('--'));
const inputPath = path.resolve(inputArg || '/Users/guoliangzhong/Downloads/translation_complete.json');
const apply = args.includes('--apply');

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function tokens(value) {
  return String(value || '').match(TOKEN_RE) || [];
}

function sameTokens(left, right) {
  return JSON.stringify(tokens(left)) === JSON.stringify(tokens(right));
}

function escapeTemplateText(value) {
  return value.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
}

function escapeHtmlText(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeHtmlAttribute(value) {
  return escapeHtmlText(value).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function applyTextEdits(source, edits) {
  const sorted = [...edits].sort((a, b) => b.start - a.start || b.end - a.end);
  let cursor = source.length;
  let output = '';
  for (const edit of sorted) {
    if (edit.end > cursor) throw new Error(`重叠编辑：${edit.start}-${edit.end} 与 ${cursor}`);
    output = edit.replacement + source.slice(edit.end, cursor) + output;
    cursor = edit.start;
  }
  return source.slice(0, cursor) + output;
}

function toJsonPath(parts) {
  return parts.map((part) => (NUMERIC_RE.test(part) ? Number(part) : part));
}

function resolveDataPath(record, data) {
  const { id, source_file: sourceFile } = record;
  if (sourceFile.startsWith('curriculum/chapters/')) return toJsonPath(id.split('.').slice(1));
  if (sourceFile === 'curriculum/cards.json') {
    const parts = id.split('.');
    if (id.startsWith('cardCategory.')) {
      const index = data.categories.findIndex((item) => item.id === parts[1]);
      return index < 0 ? null : ['categories', index, ...toJsonPath(parts.slice(2))];
    }
    if (id.startsWith('card.')) {
      const index = data.cards.findIndex((item) => item.id === parts[1]);
      return index < 0 ? null : ['cards', index, ...toJsonPath(parts.slice(2))];
    }
  }
  if (sourceFile === 'curriculum/glossary.json') {
    const parts = id.split('.');
    const index = data.terms.findIndex((item) => item.id === parts[1]);
    return index < 0 ? null : ['terms', index, ...toJsonPath(parts.slice(2))];
  }
  if (sourceFile === 'curriculum/sources.json') {
    const parts = id.split('.');
    if (parts.length === 2 && Object.prototype.hasOwnProperty.call(data, parts[1])) return [parts[1]];
    const index = (data.sources || []).findIndex((item) => item.id === parts[1]);
    return index < 0 ? null : ['sources', index, ...toJsonPath(parts.slice(2))];
  }
  if (sourceFile === 'curriculum/diagnostic.json' || sourceFile === 'curriculum/tutorial.json') {
    return toJsonPath(id.split('.').slice(1));
  }
  return null;
}

function compareBaseline(record, baselineRecord) {
  const fields = [
    'id', 'chapter', 'stage', 'source_file', 'context', 'original_en',
    'current_zh', 'max_length', 'placeholders', 'protected'
  ];
  const mismatches = [];
  for (const field of fields) {
    if (JSON.stringify(record[field]) !== JSON.stringify(baselineRecord[field])) {
      mismatches.push(field);
    }
  }
  return mismatches;
}

function makeFileCaches() {
  return {
    json: new Map(),
    ui: new Map(),
    edits: new Map()
  };
}

function uiFileFor(record) {
  return record.source_file;
}

function applyDataRecord(record, caches) {
  const file = record.source_file;
  if (!caches.json.has(file)) {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    caches.json.set(file, { source, tree: parseTree(source), data: JSON.parse(source) });
  }
  const entry = caches.json.get(file);
  const jsonPath = resolveDataPath(record, entry.data);
  if (!jsonPath) throw new Error(`${record.id}：无法解析 JSON 路径`);
  const node = findNodeAtLocation(entry.tree, jsonPath);
  if (!node || node.type !== 'string') throw new Error(`${record.id}：找不到 JSON 字符串节点`);
  if (node.value !== record.current_zh) throw new Error(`${record.id}：JSON 当前值与基线不一致`);
  if (!caches.edits.has(file)) caches.edits.set(file, []);
  caches.edits.get(file).push({
    type: 'json',
    start: node.offset,
    end: node.offset + node.length,
    replacement: JSON.stringify(record.revised_zh),
    id: record.id
  });
}

function contains(parent, child) {
  return child.start >= parent.start && child.end <= parent.end
    && (child.start > parent.start || child.end < parent.end);
}

function attachTree(edits) {
  for (const edit of edits) edit.children = [];
  const sorted = [...edits].sort((a, b) => a.start - b.start || b.end - a.end);
  const top = [];
  const stack = [];
  for (const edit of sorted) {
    while (stack.length && edit.start >= stack[stack.length - 1].end) stack.pop();
    const parent = stack[stack.length - 1];
    if (parent) {
      if (!contains(parent, edit)) throw new Error(`${edit.id}：编辑区重叠`);
      edit.parent = parent;
      parent.children.push(edit);
    } else {
      top.push(edit);
    }
    stack.push(edit);
  }
  return top;
}

function renderEdit(edit, source) {
  if (edit.type === 'string') return edit.replacement;
  if (edit.type === 'json') return edit.replacement;
  if (edit.type === 'template') return renderTemplate(edit, source);
  throw new Error(`未知编辑类型：${edit.type}`);
}

function renderChildren(range, children, source) {
  const selected = children
    .filter((child) => child.start >= range.start && child.end <= range.end)
    .sort((a, b) => a.start - b.start);
  let cursor = range.start;
  let output = '';
  for (const child of selected) {
    output += source.slice(cursor, child.start);
    output += renderEdit(child, source);
    cursor = child.end;
  }
  output += source.slice(cursor, range.end);
  return output;
}

function renderTemplate(edit, source) {
  const parts = edit.finalTokenizedText.split(TOKEN_SPLIT_RE);
  const statics = parts.filter((_, index) => index % 2 === 0);
  const tokensInText = parts.filter((_, index) => index % 2 === 1);
  if (tokensInText.length !== edit.expressionRanges.length) {
    throw new Error(`${edit.id}：占位符数量与模板表达式数量不一致`);
  }
  let output = '`';
  for (let index = 0; index < statics.length; index++) {
    output += escapeTemplateText(statics[index]);
    if (index < tokensInText.length) {
      output += '${' + renderChildren(edit.expressionRanges[index], edit.children, source) + '}';
    }
  }
  output += '`';
  return output;
}

function applyUiRecord(record, caches) {
  const file = uiFileFor(record);
  if (!caches.ui.has(file)) {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    caches.ui.set(file, { source, analysis: analyzeUiSource(source, file) });
  }
  const entry = caches.ui.get(file);
  const stringMatch = record.id.match(/\.s(\d+)$/);
  const templateMatch = record.id.match(/\.t(\d+)\.m(\d+)$/);
  if (stringMatch) {
    const item = entry.analysis.strings[Number(stringMatch[1]) - 1];
    if (!item) throw new Error(`${record.id}：找不到字符串字面量`);
    if (item.value !== record.current_zh) throw new Error(`${record.id}：UI 字符串当前值与基线不一致`);
    if (!caches.edits.has(file)) caches.edits.set(file, []);
    caches.edits.get(file).push({
      type: 'string',
      id: record.id,
      start: item.start,
      end: item.end,
      replacement: JSON.stringify(record.revised_zh)
    });
    return;
  }
  if (templateMatch) {
    const templateIndex = Number(templateMatch[1]);
    const messageIndex = Number(templateMatch[2]);
    const template = entry.analysis.templates.find((item) => item.index === templateIndex);
    if (!template) throw new Error(`${record.id}：找不到模板`);
    const message = template.messages[messageIndex];
    if (!message) throw new Error(`${record.id}：找不到模板消息`);
    if (message.text !== record.current_zh) throw new Error(`${record.id}：模板消息当前值与基线不一致`);
    if (!Array.isArray(message.sourceRange)) throw new Error(`${record.id}：模板消息缺少源码范围`);
    if (!caches.edits.has(file)) caches.edits.set(file, []);
    const edits = caches.edits.get(file);
    edits.push({
      type: 'message',
      id: record.id,
      templateIndex,
      templateStart: template.start,
      templateEnd: template.end,
      sourceRange: message.sourceRange,
      messageKind: message.kind,
      messageAttr: message.attr,
      currentText: record.current_zh,
      revisedText: record.revised_zh
    });
    return;
  }
  throw new Error(`${record.id}：不支持的 UI 记录类型`);
}


function loadUiAnalysis(file, caches) {
  if (!caches.ui.has(file)) {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    caches.ui.set(file, { source, analysis: analyzeUiSource(source, file) });
  }
  return caches.ui.get(file);
}

function applyPromptRecord(record, caches) {
  const { source, analysis } = loadUiAnalysis(record.source_file, caches);
  if (!caches.edits.has(record.source_file)) caches.edits.set(record.source_file, []);
  const edits = caches.edits.get(record.source_file);
  if (record.id.startsWith('prompt.tutor.system.')) {
    const index = Number(record.id.slice('prompt.tutor.system.'.length)) - 1;
    const lines = analysis.strings.filter((item) => item.pageFn === 'socraticSystemPrompt' && /[A-Za-z]/.test(item.value));
    const item = lines[index];
    if (!item) throw new Error(`${record.id}：找不到系统提示词行`);
    if (item.value !== record.current_zh) throw new Error(`${record.id}：系统提示词当前值与基线不一致`);
    edits.push({
      type: 'string',
      id: record.id,
      start: item.start,
      end: item.end,
      replacement: JSON.stringify(record.revised_zh)
    });
    return;
  }
  let template = null;
  if (record.id === 'prompt.tutor.userContent') {
    template = analysis.templates.find((item) => !item.isHtml && item.pageFn === 'handleTutor' && item.text.startsWith('Current game context'));
  } else if (record.id === 'prompt.tutor.appContext') {
    template = analysis.templates.find((item) => !item.isHtml && item.pageFn === 'openTutor' && item.text.startsWith('Chapter '));
  }
  if (!template) throw new Error(`${record.id}：找不到提示词模板`);
  if (template.text !== record.current_zh) throw new Error(`${record.id}：提示词模板当前值与基线不一致`);
  edits.push({
    type: 'message',
    id: record.id,
    templateIndex: template.index,
    templateStart: template.start,
    templateEnd: template.end,
    sourceRange: [0, template.text.length],
    messageKind: 'plain',
    messageAttr: '',
    currentText: record.current_zh,
    revisedText: record.revised_zh
  });
  void source;
}

function finalizeUiFile(file, cache, caches) {
  const { source, analysis } = cache;
  const edits = caches.edits.get(file) || [];
  const templateEdits = new Map();
  const stringEdits = [];
  for (const edit of edits) {
    if (edit.type === 'string') {
      stringEdits.push(edit);
    } else if (edit.type === 'message') {
      if (!templateEdits.has(edit.templateIndex)) templateEdits.set(edit.templateIndex, []);
      templateEdits.get(edit.templateIndex).push(edit);
    }
  }
  for (const [templateIndex, messageChanges] of templateEdits.entries()) {
    const template = analysis.templates.find((item) => item.index === templateIndex);
    if (!template) throw new Error(`${file}：找不到模板 ${templateIndex}`);
    if (template.start !== messageChanges[0].templateStart ||
        template.end !== messageChanges[0].templateEnd) {
      throw new Error(`${file}：模板范围不一致`);
    }
    const replacements = messageChanges.map((change) => {
      if (!sameTokens(change.currentText, change.revisedText)) {
        throw new Error(`${change.id}：占位符顺序/数量与原文不一致`);
      }
      if (change.sourceRange[0] < 0 || change.sourceRange[1] > template.text.length) {
        throw new Error(`${change.id}：消息范围越界`);
      }
      let replacementText = change.revisedText;
      if (change.messageKind === 'attr') {
        replacementText = escapeHtmlAttribute(replacementText);
      } else if (change.messageAttr === '#text') {
        replacementText = escapeHtmlText(replacementText);
      }
      return {
        start: change.sourceRange[0],
        end: change.sourceRange[1],
        replacement: replacementText,
        id: change.id
      };
    }).sort((a, b) => a.start - b.start);
    for (let index = 1; index < replacements.length; index++) {
      if (replacements[index].start < replacements[index - 1].end) {
        throw new Error(`${file}：同一模板消息范围重叠`);
      }
    }
    let cursor = 0;
    let finalText = '';
    for (const replacement of replacements) {
      finalText += template.text.slice(cursor, replacement.start) + replacement.replacement;
      cursor = replacement.end;
    }
    finalText += template.text.slice(cursor);
    if (!sameTokens(template.text, finalText)) {
      throw new Error(`${file}：模板 ${templateIndex} 占位符序列被改变`);
    }
    if (!template.isHtml && finalText !== replacements.map((item) => item.replacement).join('')) {
      // Plain templates contain one message and are replaced in full.
      if (replacements.length !== 1 || replacements[0].start !== 0 || replacements[0].end !== template.text.length) {
        throw new Error(`${file}：纯模板 ${templateIndex} 范围异常`);
      }
    }
    stringEdits.push({
      type: 'template',
      id: `${file}#t${templateIndex}`,
      start: template.start,
      end: template.end,
      expressionRanges: template.expressionRanges,
      finalTokenizedText: finalText
    });
  }
  // Attach parent/children after all message groups have become template edits.
  const allEdits = stringEdits;
  const top = attachTree(allEdits);
  const replacement = renderChildren({ start: 0, end: source.length }, top, source);
  return { source, replacement, top, allEdits };
}

function main() {
  const supplied = readJson(inputPath);
  if (!Array.isArray(supplied)) throw new Error('输入文件必须是记录数组');
  const baseline = extractTranslations().records;
  const baselineById = new Map(baseline.map((record) => [record.id, record]));
  const suppliedIds = new Set();
  const counts = {
    supplied: supplied.length,
    idMismatch: 0,
    sourceFileMismatch: 0,
    baselineConflicts: 0,
    structuralConflicts: 0,
    duplicateIds: 0,
    protected: 0,
    changed: 0,
    alreadyTarget: 0,
    applied: 0,
    skippedLab: 0,
    unsupportedChanged: 0,
    missingFromInput: 0
  };
  const conflicts = [];
  const changedRecords = [];
  for (const record of supplied) {
    if (suppliedIds.has(record.id)) {
      counts.duplicateIds++;
      continue;
    }
    suppliedIds.add(record.id);
    const current = baselineById.get(record.id);
    if (!current) {
      counts.idMismatch++;
      conflicts.push({ id: record.id, type: 'unknown-id' });
      continue;
    }
    const mismatches = compareBaseline(record, current);
    if (mismatches.length) {
      counts.baselineConflicts++;
      conflicts.push({ id: record.id, type: 'baseline-conflict', fields: mismatches });
    }
    if (record.source_file !== current.source_file) counts.sourceFileMismatch++;
    if (record.protected) counts.protected++;
    if (record.protected) continue;
    if (!record.revised_zh) {
      continue;
    }
    if (record.revised_zh === record.current_zh) {
      counts.alreadyTarget++;
      continue;
    }
    const validationErrors = validateFormattedText({
      baseline: current.current_zh,
      revised: record.revised_zh,
      placeholders: current.placeholders,
      maxLength: current.max_length
    });
    if (validationErrors.length) {
      counts.structuralConflicts++;
      conflicts.push({ id: record.id, type: 'structural-conflict', errors: validationErrors });
      continue;
    }
    if (mismatches.length) continue;
    changedRecords.push({ record, current });
    counts.changed++;
  }
  counts.missingFromInput = baseline.filter((record) => !suppliedIds.has(record.id)).length;

  const caches = makeFileCaches();
  const labRecords = [];
  for (const { record } of changedRecords) {
    if (record.id.startsWith('prompt.')) {
      try {
        applyPromptRecord(record, caches);
      } catch (error) {
        counts.unsupportedChanged++;
        conflicts.push({ id: record.id, type: 'prompt-map-error', message: error.message });
        continue;
      }
      counts.applied++;
      continue;
    }
    if (record.source_file.startsWith('labs/')) {
      labRecords.push(record);
      counts.skippedLab++;
      continue;
    }
    if (record.source_file.endsWith('.json') && record.source_file.startsWith('curriculum/')) {
      applyDataRecord(record, caches);
      counts.applied++;
      continue;
    }
    if (record.source_file.startsWith('public/js/') || record.source_file === 'server/server.mjs') {
      try {
        applyUiRecord(record, caches);
      } catch (error) {
        counts.unsupportedChanged++;
        conflicts.push({ id: record.id, type: 'ui-map-error', message: error.message });
        continue;
      }
      counts.applied++;
      continue;
    }
    counts.unsupportedChanged++;
    conflicts.push({ id: record.id, type: 'unsupported-source-type', source_file: record.source_file });
  }

  const planned = [];
  for (const [file, cache] of caches.json.entries()) {
    const edits = caches.edits.get(file) || [];
    planned.push({ file, source: cache.source, replacement: applyTextEdits(cache.source, edits) });
  }
  for (const [file, cache] of caches.ui.entries()) {
    const edits = caches.edits.get(file) || [];
    if (!edits.length) continue;
    const finalized = finalizeUiFile(file, cache, caches);
    planned.push({ file, source: finalized.source, replacement: finalized.replacement });
  }

  const report = {
    input: inputPath,
    apply,
    counts,
    conflicts,
    plannedFiles: planned.map((item) => item.file),
    labRecords: labRecords.map((record) => record.id)
  };
  console.log(JSON.stringify(report, null, 2));

  if (!apply) return;
  if (conflicts.length || counts.idMismatch || counts.duplicateIds || counts.unsupportedChanged) {
    throw new Error('存在冲突或未支持记录，已中止写入；请先查看 report 输出');
  }
  for (const item of planned) {
    const target = path.join(ROOT, item.file);
    const temp = `${target}.i18n-apply-${process.pid}`;
    fs.writeFileSync(temp, item.replacement, 'utf8');
    fs.renameSync(temp, target);
  }
}

main();
