import * as acorn from 'acorn';
import { parse as parseHtml } from 'node-html-parser';

const TOKEN_RE = /\{\{[^{}]+\}\}/g;
const SIMPLE_PATH_RE = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/;
const CJK_RE = /[\u3400-\u9fff]/;
const LETTER_RE = /[\p{L}\u3400-\u9fff]/u;

// Block-level elements split translation units. Inline elements remain grouped
// with their surrounding sentence so the HTML does not get fragmented.
const BLOCK_TAGS = new Set([
  'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'section', 'article',
  'header', 'footer', 'main', 'aside', 'nav', 'ul', 'ol', 'li', 'table',
  'thead', 'tbody', 'tr', 'td', 'th', 'dl', 'dt', 'dd', 'form', 'fieldset',
  'legend', 'label', 'button', 'input', 'select', 'option', 'optgroup',
  'summary', 'details', 'figure', 'figcaption', 'blockquote', 'pre',
  'textarea', 'svg', 'text', 'title', 'hr'
]);

const OPAQUE_TAGS = new Set(['pre', 'script', 'style', 'noscript', 'code']);
const TEXT_ATTRIBUTES = ['aria-label', 'title', 'placeholder', 'alt'];

// These are genuine English UI labels / proper names that remain visible in the
// zh-CN build. They are included so the audit has a single source of truth even
// for text that is intentionally kept in English. Code identifiers, selectors,
// file names, MIME types and format names used only as code are not included.
export const UI_ENGLISH_LABELS = new Set([
  'DEEPSEEK',
  'System Prompt',
  'User Message',
  'AI Engineer Academy',
  'Aiko Tanabe',
  'Amara Osei',
  'Devon Hale',
  'Dr. Elias Ward',
  'Dr. Ward',
  'Jonah Reyes',
  'Kilo',
  'Luis Ortega',
  'Mira Solis',
  'Principal Elaine Brooks',
  'Priya Nandakumar',
  'Sasha Miller',
  'Wen Zhou',
  'CSV',
  'JSON',
  'Markdown'
]);

export function hasCjk(value) {
  return CJK_RE.test(String(value || ''));
}

export function stripTokens(value) {
  return String(value || '').replace(TOKEN_RE, '');
}

export function hasStaticLetters(value) {
  return LETTER_RE.test(stripTokens(value));
}

function tokenParts(value) {
  return String(value || '').match(TOKEN_RE) || [];
}

export function tokensInText(value) {
  const seen = new Set();
  const tokens = [];
  for (const token of tokenParts(value)) {
    if (seen.has(token)) continue;
    seen.add(token);
    tokens.push(token);
  }
  return tokens;
}

function sortLiteralNodes(items) {
  return items.sort((a, b) => a.node.start - b.node.start);
}

function walk(node, cb, stack = []) {
  if (!node || typeof node !== 'object') return;
  cb(node, stack);
  for (const [key, value] of Object.entries(node)) {
    if (['loc', 'start', 'end', 'range', 'raw'].includes(key)) continue;
    if (value && typeof value.type === 'string') walk(value, cb, [...stack, node]);
    else if (Array.isArray(value)) {
      for (const child of value) {
        if (child && typeof child.type === 'string') walk(child, cb, [...stack, node]);
      }
    }
  }
}

export function nearestFunctionName(ancestors) {
  for (let i = ancestors.length - 1; i >= 0; i--) {
    const node = ancestors[i];
    if (node.type === 'FunctionDeclaration' && node.id) return node.id.name;
    if (node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression') {
      if (node.id) return node.id.name;
      const parent = ancestors[i - 1];
      if (!parent) continue;
      if (parent.type === 'VariableDeclarator' && parent.id?.name) return parent.id.name;
      if (parent.type === 'Property' && parent.key?.name) return parent.key.name;
      if (parent.type === 'MethodDefinition' && parent.key?.name) return parent.key.name;
      if (parent.type === 'AssignmentExpression' && parent.left?.name) return parent.left.name;
    }
  }
  return 'module';
}

// The nearest function name is used for structural signatures. The outermost
// named function is the page-level context (for IDs, stages and human context),
// so labels inside callbacks are still grouped with the page that owns them.
export function outerFunctionName(ancestors) {
  for (const node of ancestors) {
    if (node.type === 'FunctionDeclaration' && node.id) return node.id.name;
    if (node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression') {
      if (node.id) return node.id.name;
      const parent = ancestors[ancestors.indexOf(node) - 1];
      if (!parent) continue;
      if (parent.type === 'VariableDeclarator' && parent.id?.name) return parent.id.name;
      if (parent.type === 'Property' && parent.key?.name) return parent.key.name;
      if (parent.type === 'MethodDefinition' && parent.key?.name) return parent.key.name;
      if (parent.type === 'AssignmentExpression' && parent.left?.name) return parent.left.name;
    }
  }
  return 'module';
}

function nameOf(node) {
  if (!node) return '?';
  if (node.type === 'Identifier') return node.name;
  if (node.type === 'Literal') return String(node.value);
  if (node.type === 'PrivateIdentifier') return `#${node.name}`;
  if (node.type === 'MemberExpression') {
    const object = node.object?.name || '?';
    const property = node.property?.name || node.property?.value || '?';
    return `${object}.${property}`;
  }
  if (node.type === 'CallExpression') return `${nameOf(node.callee)}()`;
  return node.type;
}

function propertyKey(node) {
  if (!node || !node.key) return '?';
  if (node.key.type === 'Identifier') return node.key.name;
  if (node.key.type === 'Literal') return String(node.key.value);
  if (node.key.type === 'PrivateIdentifier') return `#${node.key.name}`;
  return node.key.type;
}

function structuralSignature(node, ancestors, file, { includeTemplateIndex = true } = {}) {
  const parts = [file, `fn=${nearestFunctionName(ancestors)}`];
  const chain = [...ancestors, node];
  for (let i = 0; i < chain.length - 1; i++) {
    const ancestor = chain[i];
    const child = chain[i + 1];
    if (ancestor.type === 'VariableDeclarator') {
      parts.push(`var=${nameOf(ancestor.id)}`);
    } else if (ancestor.type === 'Property') {
      parts.push(`prop=${propertyKey(ancestor)}`);
    } else if (ancestor.type === 'MethodDefinition') {
      parts.push(`method=${propertyKey(ancestor)}`);
    } else if (ancestor.type === 'ArrayExpression') {
      const index = (ancestor.elements || []).indexOf(child);
      if (index >= 0) parts.push(`array[${index}]`);
    } else if (ancestor.type === 'CallExpression' || ancestor.type === 'NewExpression') {
      const argIndex = (ancestor.arguments || []).indexOf(child);
      if (argIndex >= 0) parts.push(`call=${nameOf(ancestor.callee)}#${argIndex}`);
      else parts.push(`callee=${nameOf(ancestor.callee)}`);
    } else if (ancestor.type === 'ConditionalExpression') {
      const branch = ['test', 'consequent', 'alternate'].find((key) => ancestor[key] === child);
      if (branch) parts.push(`cond=${branch}`);
    } else if (ancestor.type === 'TemplateLiteral' && includeTemplateIndex) {
      const index = (ancestor.expressions || []).indexOf(child);
      if (index >= 0) parts.push(`tpl#${index}`);
    } else if (ancestor.type === 'AssignmentExpression') {
      if (child === ancestor.left) parts.push(`assignLeft=${nameOf(ancestor.left)}`);
      else parts.push(`assignRight=${nameOf(ancestor.left)}`);
    } else if (ancestor.type === 'AssignmentPattern') {
      parts.push(`default=${nameOf(ancestor.left)}`);
    } else if (ancestor.type === 'SwitchCase') {
      if (child === ancestor.test) parts.push('switchTest');
    } else if (ancestor.type === 'CatchClause') {
      if (child === ancestor.param) parts.push('catchParam');
    }
  }
  return parts.join('|');
}

function templateLiteralText(node, src) {
  let text = '';
  let fallbackIndex = 0;
  const tokenMap = new Map();
  const used = new Set();

  for (let i = 0; i < node.quasis.length; i++) {
    text += node.quasis[i].value.cooked;
    if (i >= node.expressions.length) continue;
    const expression = src.slice(node.expressions[i].start, node.expressions[i].end).trim();
    let token;
    if (SIMPLE_PATH_RE.test(expression)) token = `{{${expression}}}`;
    else {
      do {
        token = `{{p${fallbackIndex++}}}`;
      } while (used.has(token));
    }
    used.add(token);
    tokenMap.set(token, expression);
    text += token;
  }
  return { text, tokenMap };
}

function staticClassList(element) {
  const rawClass = element.attributes?.class || '';
  return stripTokens(rawClass)
    .split(/\s+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .sort();
}

function staticId(element) {
  return stripTokens(element.attributes?.id || '').trim();
}

function pathOf(element, root) {
  const parts = [];
  let current = element;
  while (current && current !== root && current.parentNode) {
    const tag = (current.rawTagName || '').toLowerCase();
    if (!tag) break;
    let part = tag;
    const id = staticId(current);
    const classes = staticClassList(current);
    if (id) part += `#${id}`;
    if (classes.length) part += `.${classes.join('.')}`;
    const siblings = (current.parentNode.childNodes || []).filter((node) => {
      if (node.nodeType !== 1 || node.rawTagName !== current.rawTagName) return false;
      return staticClassList(node).join('.') === classes.join('.');
    });
    if (siblings.length > 1) part += `[${siblings.indexOf(current) + 1}]`;
    parts.unshift(part);
    current = current.parentNode;
  }
  return parts.join('>') || 'root';
}

function hasBlockDescendant(element) {
  return element.querySelectorAll('*').some((child) => BLOCK_TAGS.has((child.rawTagName || '').toLowerCase()));
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function openingTagEnd(html, start) {
  let quote = null;
  for (let index = start; index < html.length; index++) {
    const char = html[index];
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === '>') {
      return index;
    }
  }
  return -1;
}

function contentRange(element, html) {
  if (!Array.isArray(element.range)) return null;
  const [start, end] = element.range;
  const openEnd = openingTagEnd(html, start);
  if (openEnd < 0) return null;
  const tag = (element.rawTagName || '').toLowerCase();
  let contentEnd = end;
  if (tag) {
    const lower = html.slice(openEnd + 1, end).toLowerCase();
    const closeIndex = lower.lastIndexOf(`</${tag}`);
    if (closeIndex >= 0) contentEnd = openEnd + 1 + closeIndex;
  }
  if (contentEnd < openEnd + 1) return null;
  return [openEnd + 1, contentEnd];
}

function attributeRange(element, html, name) {
  if (!Array.isArray(element.range)) return null;
  const [start, end] = element.range;
  const openEnd = openingTagEnd(html, start);
  if (openEnd < 0) return null;
  const openTag = html.slice(start, openEnd + 1);
  const pattern = new RegExp(`(?:^|\\s)${escapeRegExp(name)}\\s*=\\s*(["'])([\\s\\S]*?)\\1`, 'i');
  const match = pattern.exec(openTag);
  if (!match) return null;
  const valueIndex = match.index + (match[0].length - match[2].length - 1);
  return [start + valueIndex, start + valueIndex + match[2].length];
}

function extractHtmlMessages(text, tokenMap) {
  const root = parseHtml(text);
  const messages = [];

  function pushMessage(message) {
    messages.push({ tokenMap, ...message });
  }

  function pushAttributeMessages(element) {
    const attrs = element.attributes || {};
    for (const name of TEXT_ATTRIBUTES) {
      const value = attrs[name];
      if (typeof value !== 'string' || !hasStaticLetters(value)) continue;
      pushMessage({
        kind: 'attr',
        attr: name,
        text: value,
        tag: (element.rawTagName || '').toLowerCase(),
        path: pathOf(element, root),
        maxLength: null,
        sourceRange: attributeRange(element, text, name)
      });
    }
  }

  function hasStaticAttributeValue(element) {
    const attrs = element.attributes || {};
    return TEXT_ATTRIBUTES.some((name) => {
      const value = attrs[name];
      return typeof value === 'string' && hasStaticLetters(value);
    });
  }

  function hasStaticContentOrAttributes(element) {
    if (hasStaticLetters(element.text || '')) return true;
    if (hasStaticAttributeValue(element)) return true;
    return (element.querySelectorAll('*') || []).some((child) => hasStaticAttributeValue(child));
  }

  function hasStaticTextOrDescendantAttributes(element) {
    if (hasStaticLetters(element.text || '')) return true;
    return (element.querySelectorAll('*') || []).some((child) => hasStaticAttributeValue(child));
  }

  function visit(element, isRoot) {
    if (!isRoot && OPAQUE_TAGS.has((element.rawTagName || '').toLowerCase())) return;

    if (!isRoot) pushAttributeMessages(element);

    const hasBlock = isRoot ? hasBlockDescendant(element) : hasBlockDescendant(element);

    if (!hasBlock) {
      // A template with no block-level descendants is one visual fragment. Keep
      // its inline markup intact as one translation unit.
      if (isRoot) {
        if (hasStaticContentOrAttributes(element)) {
          pushMessage({
            kind: 'text',
            attr: '',
            text,
            tag: 'root',
            path: 'root',
            maxLength: null,
            sourceRange: [0, text.length]
          });
        }
        return;
      }
      if (hasStaticTextOrDescendantAttributes(element)) {
        pushMessage({
          kind: 'text',
          attr: '',
          text: element.innerHTML,
          tag: (element.rawTagName || '').toLowerCase(),
          path: pathOf(element, root),
          maxLength: null,
          sourceRange: contentRange(element, text)
        });
      }
      return;
    }

    for (const node of element.childNodes || []) {
      if (node.nodeType === 3 && hasStaticLetters(node.text || '')) {
        pushMessage({
          kind: 'text',
          attr: '#text',
          text: node.text || '',
          tag: isRoot ? 'root' : (element.rawTagName || '').toLowerCase(),
          path: isRoot ? 'root' : pathOf(element, root),
          maxLength: null,
          sourceRange: Array.isArray(node.range) ? [...node.range] : null
        });
      }
    }

    for (const child of element.childNodes || []) {
      if (child.nodeType === 1) visit(child, false);
    }
  }

  if (!hasBlockDescendant(root)) {
    if (hasStaticContentOrAttributes(root)) {
      pushMessage({
        kind: 'text',
        attr: '',
        text,
        tag: 'root',
        path: 'root',
        maxLength: null,
        sourceRange: [0, text.length]
      });
    }
    return messages;
  }

  for (const node of root.childNodes || []) {
    if (node.nodeType === 3 && hasStaticLetters(node.text || '')) {
      pushMessage({
        kind: 'text',
        attr: '#text',
        text: node.text || '',
        tag: 'root',
        path: 'root',
        maxLength: null
      });
    }
  }

  for (const child of root.childNodes || []) {
    if (child.nodeType === 1) visit(child, false);
  }

  return messages;
}

function isHtmlTemplate(text) {
  return /<[A-Za-z][^>]*>/.test(text);
}

function localContext(ancestors) {
  const labels = [];
  for (let i = ancestors.length - 1; i >= 0 && labels.length < 2; i--) {
    const node = ancestors[i];
    if (node.type === 'VariableDeclarator' && node.id) {
      labels.push(`变量 ${nameOf(node.id)}`);
    } else if (node.type === 'Property') {
      labels.push(`字段 ${propertyKey(node)}`);
    } else if (node.type === 'CallExpression' || node.type === 'NewExpression') {
      labels.push(`调用 ${nameOf(node.callee)}()`);
    } else if (node.type === 'AssignmentExpression') {
      labels.push(`赋值 ${nameOf(node.left)}`);
    }
  }
  return labels.join(' · ');
}

function occurrenceMap(items) {
  const counts = new Map();
  for (const item of items) {
    const current = counts.get(item.signature) || 0;
    item.signatureOccurrence = current;
    counts.set(item.signature, current + 1);
  }
}

export function analyzeUiSource(src, file) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
  const rawTemplates = [];
  const rawStrings = [];

  walk(ast, (node, ancestors) => {
    if (node.type === 'TemplateLiteral') {
      rawTemplates.push({ kind: 'template', node, ancestors, start: node.start });
    } else if (node.type === 'Literal' && typeof node.value === 'string') {
      rawStrings.push({ kind: 'string', node, ancestors, start: node.start });
    }
  });

  sortLiteralNodes(rawTemplates);
  sortLiteralNodes(rawStrings);

  const templates = rawTemplates.map((entry, offset) => {
    const { node, ancestors } = entry;
    const fn = nearestFunctionName(ancestors);
    const pageFn = outerFunctionName(ancestors);
    const { text, tokenMap } = templateLiteralText(node, src);
    const signature = `tpl|${structuralSignature(node, ancestors, file)}`;
    const html = isHtmlTemplate(text);
    let messages;
    if (html) {
      messages = extractHtmlMessages(text, tokenMap);
      for (const message of messages) {
        message.fn = fn;
        message.pageFn = pageFn;
        message.templateIndex = offset + 1;
        message.templateSignature = signature;
        message.htmlSignature = `${file}|${fn}|html|${message.kind}|${message.attr}|${message.path}`;
      }
    } else if (hasStaticLetters(text)) {
      messages = [{
        kind: 'plain',
        attr: '',
        text,
        tag: 'plain',
        path: 'plain',
        maxLength: null,
        tokenMap,
        fn,
        pageFn,
        sourceRange: [0, text.length],
        templateIndex: offset + 1,
        templateSignature: signature
      }];
    } else {
      messages = [];
    }
    return {
      index: offset + 1,
      start: node.start,
      end: node.end,
      expressionRanges: node.expressions.map((expression) => ({ start: expression.start, end: expression.end })),
      fn,
      pageFn,
      isHtml: html,
      text,
      tokenMap,
      signature,
      messages,
      localContext: localContext(ancestors)
    };
  });

  const strings = rawStrings.map((entry, offset) => {
    const { node, ancestors } = entry;
    const fn = nearestFunctionName(ancestors);
    const pageFn = outerFunctionName(ancestors);
    return {
      index: offset + 1,
      start: node.start,
      end: node.end,
      fn,
      value: node.value,
      pageFn,
      // A string nested in a template expression can shift its expression
      // ordinal when a new UI section is added above it. The nearest call /
      // property / assignment context is the stable part for label lookup.
      signature: `str|${structuralSignature(node, ancestors, file, { includeTemplateIndex: false })}`,
      localContext: localContext(ancestors)
    };
  });

  occurrenceMap(templates);
  occurrenceMap(strings);

  const htmlMessages = [];
  for (const template of templates) {
    for (const message of template.messages) {
      if (template.isHtml) htmlMessages.push(message);
    }
  }
  occurrenceMap(htmlMessages.map((message) => {
    message.signature = message.htmlSignature;
    return message;
  }));

  return { templates, strings, htmlMessages };
}

export function hasHtmlMarkup(value) {
  return isHtmlTemplate(String(value || ''));
}

export function tokenSummary(placeholders, tokenMap) {
  const bits = [];
  for (const token of placeholders) {
    if (!/^\{\{p\d+\}\}$/.test(token)) continue;
    const expression = tokenMap?.get(token);
    if (expression) bits.push(`${token} = ${expression}`);
  }
  return bits.join('；');
}
