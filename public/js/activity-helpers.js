import { escapeHtml } from './dom.js';
import { icon } from './art.js';

export function el(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}

export function resultBadge(ok, yes = 'PASS', no = 'NOT YET') {
  return `<span class="result-stamp ${ok ? 'good' : 'bad'}">${escapeHtml(ok ? yes : no)}</span>`;
}

export function cardLabel(card) {
  if (!card) return '';
  return `${card.name} — ${card.zh}`;
}

export function cardMini(card, { selected = false } = {}) {
  if (!card) return '';
  return `<article class="mini-card category-${escapeHtml(card.category)} ${selected ? 'is-selected' : ''}">
    <div class="card-art">${icon(card.icon, { size: 32 })}</div>
    <div class="mini-card-body">
      <div class="mini-card-kicker">${escapeHtml(card.category.toUpperCase())}</div>
      <h4>${escapeHtml(card.name)}</h4>
      <div class="card-zh">${escapeHtml(card.zh)}</div>
      <p>${escapeHtml(card.function)}</p>
      <div class="mini-card-meta"><span>${escapeHtml(card.input)}</span><span>${escapeHtml(card.cost)}</span></div>
    </div>
  </article>`;
}

export function briefBlock(text) {
  return `<div class="task-brief"><div class="section-kicker">Scenario Brief</div><p>${escapeHtml(text)}</p></div>`;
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
