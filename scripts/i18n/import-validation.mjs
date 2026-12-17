import { parse as parseHtml } from 'node-html-parser';
import MarkdownIt from 'markdown-it';

const TOKEN_RE = /\{\{[^{}]+\}\}/g;
const LANGUAGE_ATTRIBUTES = new Set([
  'aria-label', 'title', 'placeholder', 'alt', 'aria-description', 'aria-valuetext'
]);
const CODE_TAGS = new Set(['code', 'pre', 'script', 'style', 'textarea']);
const markdownParser = new MarkdownIt({ html: false, linkify: false, typographer: false });

function textTokens(text) {
  return String(text || '').match(TOKEN_RE) || [];
}

function countTokens(tokens) {
  const counts = new Map();
  for (const token of tokens) counts.set(token, (counts.get(token) || 0) + 1);
  return counts;
}

export function validatePlaceholders(baseline, revised, declaredPlaceholders) {
  const errors = [];
  const baselineTokens = countTokens(textTokens(baseline));
  const revisedTokens = countTokens(textTokens(revised));
  const declaredSet = new Set(Array.isArray(declaredPlaceholders) ? declaredPlaceholders : []);

  for (const [token, count] of baselineTokens) {
    const got = revisedTokens.get(token) || 0;
    if (got < count) errors.push(`缺少占位符 ${token}（需要 ${count} 个，实际 ${got} 个）`);
    if (got > count) errors.push(`占位符 ${token} 数量增加（需要 ${count} 个，实际 ${got} 个）`);
  }
  for (const [token, count] of revisedTokens) {
    if (!baselineTokens.has(token)) errors.push(`出现意外的占位符 ${token}（${count} 个）`);
  }

  const baselineSet = new Set(baselineTokens.keys());
  const missingDeclared = [...baselineSet].filter((token) => !declaredSet.has(token));
  const extraDeclared = [...declaredSet].filter((token) => !baselineSet.has(token));
  if (missingDeclared.length) errors.push(`placeholders 字段缺少：${missingDeclared.join('、')}`);
  if (extraDeclared.length) errors.push(`placeholders 字段多出：${extraDeclared.join('、')}`);
  return errors;
}

function htmlShapeFromText(text) {
  const root = parseHtml(String(text || ''));

  function elementShape(element) {
    const tag = (element.rawTagName || '').toLowerCase();
    const attrs = {};
    for (const [name, value] of Object.entries(element.attributes || {}).sort(([a], [b]) => a.localeCompare(b))) {
      attrs[name] = LANGUAGE_ATTRIBUTES.has(name) ? '*' : String(value);
    }
    const shape = {
      tag,
      attrs,
      children: (element.childNodes || [])
        .filter((node) => node.nodeType === 1)
        .map(elementShape)
    };
    if (CODE_TAGS.has(tag)) shape.codeText = element.text;
    return shape;
  }

  return (root.childNodes || [])
    .filter((node) => node.nodeType === 1)
    .map(elementShape);
}

export function validateHtml(baseline, revised) {
  const before = JSON.stringify(htmlShapeFromText(baseline));
  const after = JSON.stringify(htmlShapeFromText(revised));
  if (before === after) return [];
  return ['HTML 标签、受保护属性或代码块内容发生变化'];
}

function scanFences(text) {
  const lines = String(text || '').split('\n');
  const blocks = [];
  const masked = [];
  let current = null;

  for (const line of lines) {
    if (!current) {
      const open = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
      if (open && !(open[1][0] === '`' && open[2].includes('`'))) {
        current = {
          char: open[1][0],
          length: open[1].length,
          info: open[2].trim(),
          lines: []
        };
        masked.push('');
        continue;
      }
      masked.push(line);
      continue;
    }

    const closePattern = new RegExp(`^ {0,3}${current.char}{${current.length},}\\s*$`);
    if (closePattern.test(line)) {
      blocks.push(current);
      current = null;
      masked.push('');
      continue;
    }
    current.lines.push(line);
    masked.push('');
  }

  if (current) blocks.push(current);
  return {
    blocks: blocks.map((block) => ({
      char: block.char,
      length: block.length,
      info: block.info,
      code: block.lines.join('\n')
    })),
    masked: masked.join('\n')
  };
}

function scanInlineCode(text) {
  const value = String(text || '');
  const spans = [];
  let masked = '';
  let index = 0;

  while (index < value.length) {
    if (value[index] !== '`') {
      masked += value[index];
      index++;
      continue;
    }
    let length = 0;
    let start = index;
    while (value[index] === '`') {
      length++;
      index++;
    }
    let search = index;
    let closeAt = -1;
    while (search < value.length) {
      if (value[search] !== '`') {
        search++;
        continue;
      }
      let runStart = search;
      while (value[search] === '`') search++;
      if (search - runStart === length) {
        closeAt = runStart;
        break;
      }
    }
    if (closeAt === -1) {
      masked += value.slice(start, index);
      continue;
    }
    spans.push({ length, content: value.slice(index, closeAt) });
    masked += ' '.repeat(closeAt + length - start);
    index = closeAt + length;
  }
  return { spans, masked };
}

function markdownLinkTargets(masked) {
  const targets = [];
  function visit(tokens) {
    for (const token of tokens || []) {
      if (token.type === 'link_open') {
        targets.push({ type: 'link', target: token.attrGet('href') });
      } else if (token.type === 'image') {
        targets.push({ type: 'image', target: token.attrGet('src') });
      }
      if (token.children) visit(token.children);
    }
  }
  visit(markdownParser.parse(String(masked || ''), {}));
  return targets;
}

function markdownBlockStructure(masked) {
  const structure = [];
  for (const rawLine of String(masked || '').split('\n')) {
    const line = rawLine.replace(/\r$/, '');
    if (/^ {0,3}(`{3,}|~{3,})/.test(line)) continue;
    if (/^ {0,3}((\*\s*){3,}|(-\s*){3,}|(_\s*){3,})$/.test(line)) {
      structure.push('hr');
      continue;
    }
    const heading = line.match(/^ {0,3}(#{1,6})(?:\s|$)/);
    if (heading) {
      structure.push(`h${heading[1].length}`);
      continue;
    }
    if (/^ {0,3}>\s?/.test(line)) {
      structure.push('quote');
      continue;
    }
    const unordered = line.match(/^( *)([-*+])(?:\s+|$)/);
    if (unordered) {
      structure.push(`ul:${Math.floor(unordered[1].length / 2)}`);
      continue;
    }
    const ordered = line.match(/^( *)(\d{1,9})[.)](?:\s+|$)/);
    if (ordered) {
      structure.push(`ol:${Math.floor(ordered[1].length / 2)}`);
    }
  }
  return structure;
}

export function validateMarkdown(baseline, revised) {
  const errors = [];
  const before = scanFences(baseline);
  const after = scanFences(revised);

  if (JSON.stringify(before.blocks) !== JSON.stringify(after.blocks)) {
    errors.push('Markdown 代码块（围栏标记、语言或代码内容）发生变化');
  }

  const beforeInline = scanInlineCode(before.masked);
  const afterInline = scanInlineCode(after.masked);
  if (JSON.stringify(beforeInline.spans) !== JSON.stringify(afterInline.spans)) {
    errors.push('Markdown 行内代码（反引号数量或内容）发生变化');
  }

  const beforeLinks = markdownLinkTargets(beforeInline.masked);
  const afterLinks = markdownLinkTargets(afterInline.masked);
  if (JSON.stringify(beforeLinks) !== JSON.stringify(afterLinks)) {
    errors.push('Markdown 链接或图片目标发生变化');
  }

  const beforeStructure = markdownBlockStructure(before.masked);
  const afterStructure = markdownBlockStructure(after.masked);
  if (JSON.stringify(beforeStructure) !== JSON.stringify(afterStructure)) {
    errors.push('Markdown 标题、列表或引用结构发生变化');
  }

  return errors;
}

export function validateMaxLength(revised, maxLength) {
  if (typeof maxLength !== 'number' || maxLength <= 0) return [];
  if (String(revised).length > maxLength) {
    return [`超过最大长度 ${maxLength}（当前 ${String(revised).length}）`];
  }
  return [];
}

export function validateFormattedText({ baseline, revised, placeholders, maxLength }) {
  return [
    ...validatePlaceholders(baseline, revised, placeholders),
    ...validateHtml(baseline, revised),
    ...validateMarkdown(baseline, revised),
    ...validateMaxLength(revised, maxLength)
  ];
}
