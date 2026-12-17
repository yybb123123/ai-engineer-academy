import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { chromium, devices, webkit } from 'playwright';
import { createProgress, STAGE_ORDER } from '../public/js/progress.js';
import {
  CH_IDS, chapterById, completeChapter, injectProgress, seedForChapter, seedAllChapters, touchPages
} from './e2e-helpers.mjs';

const retainedOrigin = 'https://academy.mobile-test.invalid';
const directory = await mkdtemp(join(tmpdir(), 'aie-mobile-test-'));
const secret = randomBytes(32).toString('hex');
const evidence = 'tests/evidence/mobile';
await mkdir(evidence, { recursive: true });
await writeFile(join(directory, 'pairing-code'), secret, { mode: 0o600 });

const reservation = createServer();
reservation.listen(0, '127.0.0.1');
await once(reservation, 'listening');
const port = reservation.address().port;
await new Promise((resolve) => reservation.close(resolve));
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ['server/server.mjs'], {
  env: {
    ...process.env, PORT: String(port), PROGRESS_DIRECTORY: directory,
    ALLOWED_ORIGINS: retainedOrigin, DEEPSEEK_API_KEY: '', ANTHROPIC_API_KEY: ''
  }, stdio: ['ignore', 'pipe', 'inherit']
});
await Promise.race([
  once(child.stdout, 'data'),
  once(child, 'exit').then(([code]) => { throw new Error(`Test server exited: ${code}`); })
]);

async function seed(page, progress) {
  await page.evaluate((value) => localStorage.setItem('aie-academy-progress-v1', JSON.stringify(value)), progress);
}

async function layout(page, label) {
  const overflow = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const rootWidth = document.documentElement.scrollWidth;
    const candidates = ['.main-nav', '.stage-tabs', '.stage-main', '.card-library', '.settings-card'];
    return [
      ...(rootWidth > width + 1 ? [`document ${rootWidth} > ${width}`] : []),
      ...[...document.querySelectorAll(candidates.join(','))]
        .filter((node) => node.scrollWidth > node.clientWidth + 2)
        .map((node) => `${node.className} ${node.scrollWidth} > ${node.clientWidth}`)
    ];
  });
  assert.deepEqual(overflow, [], label);
}

async function chapterFlow(device) {
  for (const id of CH_IDS) {
    const context = await openContext({ ...devices[device], serviceWorkers: 'block' });
    const page = await context.newPage();
    touchPages.add(page);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await injectProgress(page, seedForChapter(id));
      await page.goto(`${base}/#/chapter/${id}/story`);
      await page.locator('[data-testid="chapter-rail"]').waitFor({ timeout: 15000 });
      await layout(page, `${device} ${id} story`);
      await completeChapter(page, chapterById[id]);
      const completed = await page.evaluate((chapterId) => {
        const p = JSON.parse(localStorage.getItem('aie-academy-progress-v1'));
        return Object.entries(p.chapters[chapterId].stages).filter(([, stage]) => stage.completed).map(([key]) => key);
      }, id);
      assert.deepEqual(completed, STAGE_ORDER, `${device} ${id}`);
      assert.deepEqual(errors, [], device);
      console.log(`${device} ${id} · 六阶段完成`);
    } catch (error) {
      await page.screenshot({ path: `${evidence}/${device.split(' ')[0]}-${id}-failure.png` }).catch(() => {});
      throw new Error(`${device} ${id}: ${await page.locator('#app').innerText({ timeout: 1000 }).catch(() => '')}`, { cause: error });
    } finally {
      await context.close();
      await context.browser().close();
    }
  }
}

async function widths() {
  const context = await openContext(devices['iPhone 13']);
  const page = await context.newPage();
  await page.goto(base);
  const progress = seedAllChapters();
  progress.settings.fontScale = 1.3;
  await seed(page, progress);
  for (const width of [375, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    for (const route of ['/', '/cards', '/glossary', '/sources', '/portfolio', '/settings',
      '/chapter/ch00/story', '/chapter/ch01/practice', '/chapter/ch05/challenge', '/chapter/ch09/lab']) {
      await page.goto(`${base}/#${route}`);
      await page.locator('#view > *').first().waitFor();
      await layout(page, `${width}px ${route}`);
      if (['/cards', '/chapter/ch00/story'].includes(route)) {
        await page.screenshot({ path: `${evidence}/${route.endsWith('story') ? 'story' : 'cards'}-${width}.png` });
      }
    }
    console.log(`${width}px · 10 routes · 130% font scale`);
  }
  await page.goto(`${base}/#/cards`);
  await page.locator('[data-card-filter]').nth(1).tap();
  assert(await page.locator('.library-card').count() > 0);
  await context.close();
}

async function apiAndSync() {
  const post = (path, origin, body) => fetch(base + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify(body)
  });
  for (const origin of [retainedOrigin + '.evil.invalid', 'null', 'https://other.invalid']) {
    for (const path of ['/api/tutor', '/api/lab/run']) assert.equal((await post(path, origin, {})).status, 403);
  }
  const tutor = await post('/api/tutor', retainedOrigin, { mode: 'deepseek', intent: 'tutor', message: '测试' });
  assert.equal(tutor.status, 503);
  const lab = await post('/api/lab/run', retainedOrigin, { labId: chapterById.ch00.lab.id, mode: 'simulation', params: {} });
  assert.equal(lab.status, 200);
  assert.equal((await lab.json()).simulated, true);
  assert.equal((await fetch(base + '/api/progress')).status, 401);

  const contexts = await Promise.all(['iPhone 13', 'iPad (gen 7)'].map((name) => openContext(devices[name])));
  try {
    const [phone, ipad] = await Promise.all(contexts.map((context) => context.newPage()));
    const progress = seedForChapter('ch02');
    await phone.goto(base);
    await phone.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout: 20000 });
    await seed(phone, progress);
    for (const page of [phone, ipad]) {
      await page.goto(base + '/#/settings');
      await page.reload();
      await page.locator('[name=code]').fill(secret);
      await page.locator('[data-pair-form] button').tap();
      await page.getByRole('status').filter({ hasText: '设备已配对' }).waitFor();
      const cookies = await page.context().cookies();
      assert(cookies.some((cookie) => cookie.name === 'aie_progress_session' && cookie.httpOnly && cookie.sameSite === 'Strict'));
    }
    await phone.locator('[data-sync-now]').tap();
    await phone.getByRole('status').filter({ hasText: '版本 1' }).waitFor();
    await ipad.locator('[data-sync-now]').tap();
    await ipad.getByText(progress.learner.name, { exact: true }).waitFor();

    await ipad.getByTestId('font-preset-large').tap();
    await phone.getByTestId('font-preset-xlarge').tap();
    await phone.locator('[data-sync-now]').tap();
    await phone.getByRole('status').filter({ hasText: '版本 2' }).waitFor();
    await ipad.locator('[data-sync-now]').tap();
    await ipad.locator('[data-sync-confirm]').waitFor();
    await ipad.locator('[data-sync-pull]').tap();
    await ipad.locator('[data-local-backups]').waitFor();
    assert.deepEqual((await readdir(join(directory, 'revisions'))).sort(), ['1.json', '2.json']);

    const rejected = await phone.request.put(base + '/api/progress', {
      headers: { Origin: base }, data: { baseRevision: 1, progress: createProgress() }
    });
    assert.equal(rejected.status(), 409);
    assert.equal(rejected.headers()['cache-control'], 'no-store');

    await phone.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout: 12000 });
    await contexts[0].setOffline(true);
    await phone.reload();
    await phone.locator('#offline-notice').waitFor();
    await phone.locator('[data-sync-now]').waitFor();
    const cached = await phone.evaluate(async () => {
      const keys = await caches.keys();
      const files = await Promise.all(keys.map(async (key) => (await (await caches.open(key)).keys()).map((entry) => entry.url)));
      return files.flat();
    });
    assert(cached.some((url) => url.endsWith('/curriculum/chapters/ch09.json')));
    assert(!cached.some((url) => url.includes('/api/')));
    console.log('API 来源 · 两设备同步 · 冲突与备份 · PWA 离线通过');
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
}

const browserType = process.env.MOBILE_BROWSER === 'chromium' ? chromium : webkit;
const args = process.env.PLAYWRIGHT_SINGLE_PROCESS === '1'
  ? ['--single-process', '--no-zygote', '--disable-gpu'] : [];
const browsers = [];
async function openContext(options) {
  const browser = await browserType.launch({ args });
  browsers.push(browser);
  return browser.newContext(options);
}

try {
  const checks = [
    ['API、同步、PWA', apiAndSync],
    ['六种宽度', widths],
    ['iPhone 13', () => chapterFlow('iPhone 13')],
    ['iPad (gen 7)', () => chapterFlow('iPad (gen 7)')]
  ];
  const summary = [];

  async function check([name, run]) {
    try {
      await run();
      summary.push({ check: name, result: 'pass' });
    } catch (error) {
      console.error(`FAIL ${name}: ${error.stack}`);
      summary.push({ check: name, result: 'fail', error: String(error.cause?.stack || error.stack) });
    }
  }

  // Verify the service worker before starting the parallel layout and chapter runs.
  await check(checks[0]);
  await Promise.all(checks.slice(1).map(check));
  await writeFile(join(evidence, 'summary.json'), JSON.stringify(summary, null, 2));
  console.log(summary);
  assert(summary.every((result) => result.result === 'pass'));
} finally {
  await Promise.all(browsers.map((browser) => browser.close()));
  const stopped = once(child, 'exit');
  child.kill();
  await stopped;
  await rm(directory, { recursive: true, force: true });
}
