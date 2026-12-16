/** Small DOM helpers. No framework, no build step. */

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

export function qs(selector, root = document) {
  return root.querySelector(selector);
}

export function qsa(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

export function downloadText(filename, text, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

let toastTimer = null;
export function toast(message, kind = 'info') {
  let host = document.getElementById('toast-root');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toast-root';
    host.setAttribute('aria-live', 'polite');
    document.body.appendChild(host);
  }
  host.innerHTML = `<div class="toast toast-${kind}">${escapeHtml(message)}</div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    host.innerHTML = '';
  }, 4200);
}

let lastFocused = null;
export function openModal({ title, body, wide = false, onMount = null, testId = 'modal' }) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  lastFocused = document.activeElement;
  root.innerHTML = `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <section class="modal-panel ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title" data-testid="${escapeHtml(testId)}">
        <header class="modal-head">
          <div>
            <div class="kicker">AI Engineer Academy · Field Document</div>
            <h2 id="modal-title">${escapeHtml(title)}</h2>
          </div>
          <button class="btn btn-square" type="button" data-modal-close aria-label="Close dialog" data-testid="modal-close">×</button>
        </header>
        <div class="modal-body">${body}</div>
      </section>
    </div>`;
  const backdrop = root.querySelector('[data-modal-backdrop]');
  const panel = root.querySelector('[role="dialog"]');
  const close = () => {
    root.innerHTML = '';
    document.removeEventListener('keydown', onKey);
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  };
  const onKey = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusables = qsa('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', panel)
      .filter((element) => !element.disabled && element.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });
  qsa('[data-modal-close]', root).forEach((button) => button.addEventListener('click', close));
  document.addEventListener('keydown', onKey);
  if (onMount) onMount(panel, close);
  const firstFocusable = panel.querySelector('button, input, textarea, a');
  if (firstFocusable) firstFocusable.focus();
}

export function pct(part, total) {
  if (!total) return 0;
  return Math.max(0, Math.min(100, Math.round((part / total) * 100)));
}

export function bar(value, max, colorClass = '') {
  const width = Math.max(0, Math.min(100, (Number(value) / Number(max || 1)) * 100));
  return `<span class="mini-bar ${colorClass}" role="img" aria-label="${escapeHtml(value)} of ${escapeHtml(max)}"><span style="width:${width}%"></span></span>`;
}

export function humanJoin(items) {
  const list = items.filter(Boolean);
  if (!list.length) return '';
  if (list.length === 1) return list[0];
  if (list.length === 2) return `${list[0]} and ${list[1]}`;
  return `${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]}`;
}

export function stableId(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}
