import { escapeHtml } from './dom.js';
import { icon } from './art.js';

export function el(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}

export function resultBadge(ok, yes = '通过', no = '尚未通过') {
  return `<span class="result-stamp ${ok ? 'good' : 'bad'}">${escapeHtml(ok ? yes : no)}</span>`;
}

const CARD_CATEGORY_ZH = {
  model: '模型',
  tool: '工具',
  memory: '记忆',
  architecture: '架构',
  evaluation: '评测',
  security: '安全',
  problem: '问题',
  requirement: '客户需求'
};

export function cardCategoryLabel(category) {
  return CARD_CATEGORY_ZH[category] || category || '';
}

export function cardPrimaryName(card) {
  if (!card) return '';
  return card.zh || card.name || '';
}

export function cardLabel(card) {
  if (!card) return '';
  return `${card.zh || card.name} — ${card.name}`;
}

export function cardMini(card, { selected = false } = {}) {
  if (!card) return '';
  return `<article class="mini-card category-${escapeHtml(card.category)} ${selected ? 'is-selected' : ''}">
    <div class="card-art">${icon(card.icon, { size: 32 })}</div>
    <div class="mini-card-body">
      <div class="mini-card-kicker">${escapeHtml(cardCategoryLabel(card.category))}</div>
      <h4>${escapeHtml(cardPrimaryName(card))}</h4>
      <div class="card-zh">${escapeHtml(card.name)}</div>
      <p>${escapeHtml(card.function)}</p>
      <div class="mini-card-meta"><span>${escapeHtml(card.input)}</span><span>${escapeHtml(card.cost)}</span></div>
    </div>
  </article>`;
}

export function briefBlock(text) {
  return `<div class="task-brief"><div class="section-kicker">任务说明</div><p>${escapeHtml(text)}</p></div>`;
}

let inlineToastTimer = null;
export function toastInline(message) {
  let node = document.querySelector('.inline-toast');
  if (!node) {
    node = document.createElement('div');
    node.className = 'inline-toast';
    node.setAttribute('role', 'status');
    document.body.appendChild(node);
  }
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(inlineToastTimer);
  inlineToastTimer = setTimeout(() => node.classList.remove('show'), 2600);
}
