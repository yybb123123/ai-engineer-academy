import { createProgress, normalizeProgress, STORAGE_KEY } from './progress.js';
import { downloadText } from './dom.js';

const CHECKPOINT = STORAGE_KEY + '-sync';
const BACKUP_PREFIX = STORAGE_KEY + '-backup-';
const messages = {
  pair_invalid: '配对码错误。',
  pair_rate: '请稍等一秒再尝试。',
  sync_disabled: 'Mac 尚未启用配对。请在 Mac 运行 node scripts/pair-device.mjs。',
  pair_required: '请先配对此浏览器。',
  revision_conflict: 'Mac 有更新的版本，已保留两边进度。请先查看或下载 Mac 版本。',
  invalid_progress: '进度文件格式无效。',
  sensitive_progress: '进度包含凭证字段，Mac 已拒绝保存。',
  offline: '无法连接 Mac，浏览器进度已保留。',
  local_changed: '等待期间浏览器进度有更新。请重新操作。',
  local_backup_failed: '无法保存本地备份。请先导出并释放浏览器空间。',
  server_error: 'Mac 暂时无法处理同步请求。'
};

async function request(path = '', method = 'GET', body) {
  let response;
  try {
    response = await fetch('/api/progress' + path, {
      method,
      cache: 'no-store',
      ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
    });
  } catch {
    throw new Error('offline');
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

async function digest(json) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(json));
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function archiveLocal(json) {
  try {
    localStorage.setItem(BACKUP_PREFIX + crypto.randomUUID(), json);
  } catch {
    throw new Error('local_backup_failed');
  }
}

function saveReplacement(progress) {
  const normalized = normalizeProgress(progress);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

function downloadProgress(progress, label) {
  downloadText(`ai-engineer-academy-${label}.json`, JSON.stringify(progress, null, 2), 'application/json;charset=utf-8');
}

export function bindProgressSync(view, ctx) {
  const form = view.querySelector('[data-pair-form]');
  const code = form.elements.code;
  const status = view.querySelector('[data-sync-status]');
  const confirmation = view.querySelector('[data-sync-confirm]');
  const backup = view.querySelector('[data-backup-select]');
  const input = view.querySelector('[data-import-progress]');
  let busy = false;

  function showBackups() {
    try {
      const keys = Object.keys(localStorage).filter((key) => key.startsWith(BACKUP_PREFIX));
      backup.replaceChildren(...keys.map((key, index) => {
        const json = JSON.parse(localStorage.getItem(key));
        return new Option(`备份 ${index + 1} · ${new Date(json.updatedAt).toLocaleString()}`, key);
      }));
      backup.closest('[data-local-backups]').hidden = !keys.length;
    } catch {
      status.textContent = '无法读取此浏览器的本地进度备份。';
    }
  }

  async function perform(operation) {
    if (busy) return;
    busy = true;
    status.textContent = '正在处理……';
    try {
      status.textContent = await operation();
    } catch (error) {
      status.textContent = messages[error.message] || '操作失败，浏览器进度已保留。';
    } finally {
      busy = false;
    }
  }

  async function remember(revision, json) {
    localStorage.setItem(CHECKPOINT, JSON.stringify({ revision, hash: await digest(json) }));
  }

  function checkpoint() {
    return JSON.parse(localStorage.getItem(CHECKPOINT) || 'null');
  }

  async function sync(forcePull = false) {
    const current = JSON.stringify(ctx.progress);
    const fingerprint = await digest(current);
    const base = checkpoint();
    const local = base ? base.hash !== fingerprint :
      current !== JSON.stringify(createProgress(ctx.progress.createdAt));
    const remote = await request();
    if (remote.revision && (forcePull || (!local && remote.revision !== base?.revision))) {
      if (current !== JSON.stringify(ctx.progress) || (localStorage.getItem(STORAGE_KEY) ?? current) !== current) {
        throw new Error('local_changed');
      }
      if (local) archiveLocal(current);
      const normalized = saveReplacement(remote.progress);
      ctx.progress = normalized;
      await remember(remote.revision, JSON.stringify(normalized));
      location.reload();
      return '已读取 Mac 进度。';
    }
    if (remote.revision && remote.revision !== base?.revision) {
      confirmation.hidden = false;
      throw new Error('revision_conflict');
    }
    if (remote.revision && !local) return `已同步 · 版本 ${remote.revision}`;
    const result = await request('', 'PUT', { baseRevision: remote.revision, progress: JSON.parse(current) });
    await remember(result.revision, current);
    return `已备份到 Mac · 版本 ${result.revision}`;
  }

  showBackups();
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    perform(async () => {
      const pairingCode = code.value.trim();
      code.value = '';
      await request('/session', 'POST', { code: pairingCode });
      return '设备已配对。点“同步进度”开始。';
    });
  });
  view.querySelector('[data-sync-now]').addEventListener('click', () => perform(() => sync()));
  view.querySelector('[data-sync-pull]').addEventListener('click', () => perform(() => sync(true)));
  view.querySelector('[data-sync-export]').addEventListener('click', () => perform(async () => {
    const remote = await request();
    if (!remote.progress) return 'Mac 暂无进度。';
    downloadProgress(remote.progress, `mac-v${remote.revision}`);
    return `已导出 Mac 版本 ${remote.revision}。`;
  }));
  view.querySelector('[data-sync-unpair]').addEventListener('click', () => perform(async () => {
    await request('/session', 'DELETE');
    confirmation.hidden = true;
    return '此浏览器已解除配对。';
  }));
  view.querySelector('[data-export-backup]').addEventListener('click', () => {
    if (backup.value) downloadProgress(JSON.parse(localStorage.getItem(backup.value)), 'backup');
  });
  input.addEventListener('change', () => perform(async () => {
    const file = input.files[0];
    if (!file) return '';
    if (file.size > 4 * 1024 * 1024) throw new Error('invalid_progress');
    let progress;
    try { progress = JSON.parse(await file.text()); } catch { throw new Error('invalid_progress'); }
    if (progress?.version !== 1 || !Number.isFinite(progress.createdAt)
      || !progress.chapters || !progress.skills || !Array.isArray(progress.history)) throw new Error('invalid_progress');
    if (/"(?:[\w-]*api[\s_-]*key|authorization|pairing[\s_-]*code)"\s*:/i.test(JSON.stringify(progress))) {
      throw new Error('sensitive_progress');
    }
    const current = localStorage.getItem(STORAGE_KEY) || JSON.stringify(ctx.progress);
    archiveLocal(current);
    saveReplacement(progress);
    location.reload();
    return '已导入，并保留原有进度备份。';
  }));
}
