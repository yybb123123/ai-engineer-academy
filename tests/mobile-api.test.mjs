import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createProgress } from '../public/js/progress.js';

test('private origin, pairing, no-store, Python labs, and atomic progress revisions', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'aie-api-test-'));
  const code = randomBytes(32).toString('hex');
  await writeFile(join(directory, 'pairing-code'), code, { mode: 0o600 });
  const listener = createServer();
  listener.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  const base = `http://127.0.0.1:${port}`;
  const origin = 'https://academy.tests.invalid';
  const app = spawn(process.execPath, ['server/server.mjs'], {
    env: { ...process.env, PORT: String(port), PROGRESS_DIRECTORY: directory,
      ALLOWED_ORIGINS: origin, DEEPSEEK_API_KEY: '', ANTHROPIC_API_KEY: '' },
    stdio: ['ignore', 'pipe', 'inherit']
  });
  const exited = once(app, 'exit');
  t.after(async () => {
    app.kill();
    await exited;
    await rm(directory, { recursive: true, force: true });
  });
  await Promise.race([
    once(app.stdout, 'data'),
    exited.then(([status]) => { throw new Error(`Test server exited: ${status}`); })
  ]);
  const call = (path, { body, method = 'POST', requestOrigin = origin, cookie } = {}) => fetch(base + path, {
    method, headers: {
      Origin: requestOrigin, ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  for (const path of ['/api/tutor', '/api/lab/run', '/api/progress/session']) {
    for (const invalid of [origin + '.attacker.invalid', 'null', origin + ':444', 'http://academy.tests.invalid']) {
      assert.equal((await call(path, { requestOrigin: invalid })).status, 403);
    }
  }
  assert.equal((await call('/api/tutor', { body: { mode: 'deepseek', intent: 'tutor', message: 'test' } })).status, 503);
  for (let index = 0; index < 10; index++) {
    const labId = `ch${String(index).padStart(2, '0')}`;
    const lab = await call('/api/lab/run', { body: { labId, mode: 'simulation', params: {} } });
    assert.equal(lab.status, 200, labId);
    assert.equal((await lab.json()).simulated, true);
    assert.equal(lab.headers.get('cache-control'), 'no-store');
  }
  assert.equal((await call('/api/progress', { method: 'GET' })).status, 401);
  const pairing = await call('/api/progress/session', { body: { code } });
  assert.equal(pairing.status, 200);
  const setCookie = pairing.headers.get('set-cookie');
  assert.match(setCookie, /HttpOnly; SameSite=Strict; Secure/);
  assert(!setCookie.includes(code));
  const cookie = setCookie.split(';')[0];
  const progress = createProgress();
  progress.learner.name = '本地学员';
  const write = (baseRevision, value = progress) => call('/api/progress', { method: 'PUT', cookie,
    body: { baseRevision, progress: value } });
  const first = await write(0);
  assert.equal(first.status, 200);
  assert.equal((await first.json()).revision, 1);
  const invalid = await write(1, { ...progress, apiKey: 'forbidden-field' });
  assert.equal(invalid.status, 400);
  const changes = await Promise.all([write(1), write(1)]);
  assert.deepEqual(changes.map((result) => result.status).sort(), [200, 409]);
  const second = await call('/api/progress', { method: 'GET', cookie });
  assert.equal(second.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await second.json(), { revision: 2, progress });
  const files = await readdir(join(directory, 'revisions'));
  assert.deepEqual(files.sort(), ['1.json', '2.json']);
  assert.deepEqual(JSON.parse(await readFile(join(directory, 'revisions', '1.json'), 'utf8')), progress);
  await writeFile(join(directory, 'pairing-code'), randomBytes(32).toString('hex'));
  assert.equal((await call('/api/progress', { method: 'GET', cookie })).status, 401);
});

test('server rejects wildcard configuration at startup', async () => {
  const app = spawn(process.execPath, ['server/server.mjs'], {
    env: { ...process.env, ALLOWED_ORIGINS: 'https://*.example.invalid' }, stdio: 'ignore'
  });
  assert.deepEqual(await once(app, 'exit'), [1, null]);
});
