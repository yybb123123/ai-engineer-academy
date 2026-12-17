import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { link, mkdir, open, readFile, readdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { createProgress, normalizeProgress } from '../public/js/progress.js';

function equal(a, b) {
  const left = Buffer.from(typeof a === 'string' ? a : '');
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function validProgress(value) {
  return value?.version === 1 && Number.isFinite(value.createdAt) && Number.isFinite(value.updatedAt)
    && ['learner', 'onboarding', 'skills', 'chapters', 'settings', 'artifacts', 'stats'].every(
      (key) => value[key] && typeof value[key] === 'object' && !Array.isArray(value[key])
    ) && Array.isArray(value.history);
}

export function createProgressHandler({ directory, originAllowed, readBody, json, secrets }) {
  const revisions = join(directory, 'revisions');
  let nextPair = 0;
  const filename = (revision) => join(revisions, `${revision}.json`);

  async function latest() {
    const names = await readdir(revisions);
    const revision = names.reduce((highest, name) => {
      return /^[1-9]\d*\.json$/.test(name) ? Math.max(highest, Number.parseInt(name, 10)) : highest;
    }, 0);
    return { revision, progress: revision ? JSON.parse(await readFile(filename(revision), 'utf8')) : null };
  }

  async function publish(revision, progress) {
    const temporary = join(revisions, `.${randomUUID()}.tmp`);
    try {
      const handle = await open(temporary, 'wx', 0o600);
      try {
        await handle.writeFile(JSON.stringify(progress) + '\n');
        await handle.sync();
      } finally {
        await handle.close();
      }
      // The immutable file is the revision and the backup. Concurrent writers
      // cannot replace a published filename, even across two Node processes.
      await link(temporary, filename(revision));
      const directoryHandle = await open(revisions, 'r');
      try {
        await directoryHandle.sync();
      } finally {
        await directoryHandle.close();
      }
      return true;
    } catch (error) {
      if (error.code === 'EEXIST') return false;
      throw error;
    } finally {
      await unlink(temporary).catch(() => {});
    }
  }

  return async function handle(req, res, pathname) {
    if (!originAllowed(req) || (req.method !== 'GET' && !req.headers.origin)) {
      return json(res, 403, { error: 'origin' });
    }
    const cookieName = 'aie_progress_session';
    const secure = req.headers.origin?.startsWith('https://');
    const cookieOptions = 'Path=/api/progress; HttpOnly; SameSite=Strict' + (secure ? '; Secure' : '');
    if (pathname === '/api/progress/session' && req.method === 'DELETE') {
      res.setHeader('Set-Cookie', `${cookieName}=; ${cookieOptions}; Max-Age=0`);
      return json(res, 200, { ok: true });
    }
    const code = await readFile(join(directory, 'pairing-code'), 'utf8').catch((error) => {
      if (error.code === 'ENOENT') return '';
      throw error;
    });
    const secret = code.trim();
    if (!/^[a-f0-9]{64}$/.test(secret)) return json(res, 503, { error: 'sync_disabled' });

    const sign = (expiry) => createHmac('sha256', secret).update(`progress-session:${expiry}`).digest('hex');
    async function body(limit) {
      return JSON.parse(await readBody(req, limit));
    }
    if (pathname === '/api/progress/session' && req.method === 'POST') {
      if (Date.now() < nextPair) return json(res, 429, { error: 'pair_rate' });
      let input;
      try { input = await body(1024); } catch { return json(res, 400, { error: 'invalid_json' }); }
      if (!equal(input?.code, secret)) {
        nextPair = Date.now() + 1000;
        return json(res, 401, { error: 'pair_invalid' });
      }
      const expiry = Date.now() + 30 * 24 * 60 * 60 * 1000;
      res.setHeader('Set-Cookie', `${cookieName}=${expiry}.${sign(expiry)}; ${cookieOptions}; Max-Age=2592000`);
      return json(res, 200, { ok: true });
    }

    const cookie = req.headers.cookie?.split(';').map((part) => part.trim())
      .find((part) => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    const [expiry, signature] = cookie?.split('.') || [];
    if (!/^\d{13}$/.test(expiry || '') || Number(expiry) <= Date.now() || !equal(signature, sign(expiry))) {
      return json(res, 401, { error: 'pair_required' });
    }
    if (pathname !== '/api/progress' || !['GET', 'PUT'].includes(req.method)) {
      return json(res, 405, { error: 'method_not_allowed' });
    }
    await mkdir(revisions, { recursive: true, mode: 0o700 });
    if (req.method === 'GET') return json(res, 200, await latest());

    let input;
    try { input = await body(4 * 1024 * 1024); } catch { return json(res, 400, { error: 'invalid_json' }); }
    if (!Number.isSafeInteger(input?.baseRevision) || !validProgress(input?.progress)) {
      return json(res, 400, { error: 'invalid_progress' });
    }
    const serialized = JSON.stringify(input.progress);
    if (secrets.some((value) => value && serialized.includes(value))
      || /"(?:[\w-]*api[\s_-]*key|authorization|pairing[\s_-]*code)"\s*:/i.test(serialized)) {
      return json(res, 400, { error: 'sensitive_progress' });
    }
    const current = await latest();
    if (input.baseRevision !== current.revision) return json(res, 409, { error: 'revision_conflict' });
    const normalized = normalizeProgress(input.progress);
    const progress = Object.fromEntries(Object.keys(createProgress()).map((key) => [key, normalized[key]]));
    const revision = current.revision + 1;
    if (!await publish(revision, progress)) return json(res, 409, { error: 'revision_conflict' });
    return json(res, 200, { revision, progress });
  };
}
