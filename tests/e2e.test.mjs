import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import {
  ROOT, CH_IDS, chapterById, seedForChapter, seedAllChapters, injectProgress, gotoHash,
  completeOnboarding, completeChapter, completeStory, completeLearn, solveTask, completeLab,
  completeReview, nextStage, waitStage, click, pause
} from './e2e-helpers.mjs';

const EVIDENCE = path.join(ROOT, 'tests/evidence');
fs.mkdirSync(EVIDENCE, { recursive: true });
const results = [];
const consoleErrors = [];
const externalRequests = [];
const tutorResponses = [];
const startedAt = Date.now();
let server = null;
let browser = null;
const singleProcess = process.env.PLAYWRIGHT_SINGLE_PROCESS === '1';

async function openContext(options) {
  if (singleProcess) {
    await browser?.close();
    browser = await chromium.launch({ args: ['--single-process', '--no-zygote', '--disable-gpu'] });
  }
  return browser.newContext(options);
}
let BASE = process.env.BASE_URL || 'http://127.0.0.1:4399';

async function waitForHealth(url, maxMs = 12000) {
  const end = Date.now() + maxMs;
  let lastError = null;
  while (Date.now() < end) {
    try {
      const response = await fetch(`${url}/api/health`);
      if (response.ok) {
        const data = await response.json();
        if (data.ok) return true;
      }
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 180));
  }
  throw new Error(`Local server did not become healthy at ${url}: ${lastError?.message || 'timeout'}`);
}

async function ensureServer() {
  if (process.env.BASE_URL) {
    await waitForHealth(BASE);
    return;
  }
  BASE = 'http://127.0.0.1:4399';
  try {
    await waitForHealth(BASE, 900);
    return;
  } catch {
    // start our own no-key verification server
  }
  const logPath = path.join(EVIDENCE, 'server.log');
  const logFd = fs.openSync(logPath, 'w');
  server = spawn(process.execPath, ['server/server.mjs'], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: '4399',
      DEEPSEEK_API_KEY: '',
      ANTHROPIC_API_KEY: ''
    },
    stdio: ['ignore', logFd, logFd]
  });
  server.on('exit', () => { try { fs.closeSync(logFd); } catch {} });
  await waitForHealth(BASE);
}

function track(page, label) {
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(`${label}: ${message.text()}`);
  });
  page.on('pageerror', (error) => consoleErrors.push(`${label}: ${error.message}`));
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(BASE) && !url.startsWith('data:') && !url.startsWith('blob:')) {
      externalRequests.push(url);
    }
  });
  page.on('response', (response) => {
    if (response.url().includes('/api/tutor')) {
      tutorResponses.push({ url: response.url(), status: response.status() });
    }
  });
  page.on('dialog', async (dialog) => {
    consoleErrors.push(`${label}: unexpected browser dialog: ${dialog.message()}`);
    await dialog.dismiss();
  });
}

async function newContext(viewport = { width: 1280, height: 720 }, progress = null) {
  const context = await openContext({ viewport, acceptDownloads: true });
  if (progress) {
    await context.addInitScript(([key, value]) => {
      localStorage.setItem(key, value);
    }, ['aie-academy-progress-v1', JSON.stringify(progress)]);
  }
  return context;
}

async function runTest(name, fn) {
  const started = Date.now();
  try {
    await fn();
    results.push({ name, status: 'pass', ms: Date.now() - started });
    console.log(`OK  ${name} (${Date.now() - started}ms)`);
  } catch (error) {
    results.push({ name, status: 'fail', ms: Date.now() - started, error: error.stack || String(error) });
    console.error(`FAIL ${name}: ${error.stack || error}`);
    try {
      for (const page of browser?.contexts().flatMap((context) => context.pages()) || []) {
        await page.screenshot({ path: path.join(EVIDENCE, `failure-${results.length}.png`), fullPage: false }).catch(() => {});
      }
    } catch {}
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function bodyText(page, selector = '#view') {
  return page.locator(selector).innerText();
}

async function assertNoHorizontalOverflow(page, label) {
  const dimensions = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    bodyScrollWidth: document.body.scrollWidth
  }));
  assert(dimensions.scrollWidth <= dimensions.innerWidth + 1, `${label}: horizontal overflow ${dimensions.scrollWidth} > ${dimensions.innerWidth}`);
}

async function assertVisibleControlsNamed(page, label) {
  const unnamed = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button, a.btn, [role="button"]'))
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
      })
      .filter((el) => {
        const text = (el.innerText || '').trim();
        return !text && !el.getAttribute('aria-label') && !el.getAttribute('title');
      })
      .map((el) => el.outerHTML.slice(0, 180));
  });
  assert(unnamed.length === 0, `${label}: visible controls without accessible names: ${unnamed.join(' | ')}`);
}

async function assertNoOverlappingButtons(page, label) {
  const overlaps = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('button')).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    });
    const found = [];
    for (let i = 0; i < els.length; i += 1) {
      for (let j = i + 1; j < els.length; j += 1) {
        if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
        const a = els[i].getBoundingClientRect();
        const b = els[j].getBoundingClientRect();
        const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        if (x > 4 && y > 4) found.push(`${(els[i].innerText || els[i].getAttribute('aria-label') || 'button').slice(0, 40)} × ${(els[j].innerText || els[j].getAttribute('aria-label') || 'button').slice(0, 40)}`);
      }
    }
    return found;
  });
  assert(overlaps.length === 0, `${label}: overlapping visible buttons: ${overlaps.join(' | ')}`);
}

async function allArtifacts(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('aie-academy-progress-v1')).artifacts);
}

async function testFirstRun() {
  const context = await openContext({ viewport: { width: 1280, height: 720 }, acceptDownloads: true });
  const page = await context.newPage();
  track(page, 'first-run');
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  assert(page.url().includes('#/onboarding'), `fresh player should start at onboarding, got ${page.url()}`);
  await page.screenshot({ path: path.join(EVIDENCE, 'welcome-1280.png') });
  await assertVisibleControlsNamed(page, 'welcome');
  await assertNoHorizontalOverflow(page, 'welcome');
  await completeOnboarding(page);
  await waitStage(page, 'story');
  assert(await page.locator('.story-stage').count() === 1, 'story scene should be visible after tutorial');
  await assertVisibleControlsNamed(page, 'story');
  await page.screenshot({ path: path.join(EVIDENCE, 'ch00-story-1280.png') });
  await completeStory(page, chapterById.ch00);
  await nextStage(page, 'learn');
  await completeLearn(page, chapterById.ch00);
  await nextStage(page, 'practice');
  await page.screenshot({ path: path.join(EVIDENCE, 'ch00-practice-1280.png') });
  await solveTask(page, chapterById.ch00, chapterById.ch00.practice, false);
  await nextStage(page, 'challenge');
  await solveTask(page, chapterById.ch00, chapterById.ch00.challenge, true);
  await nextStage(page, 'lab');
  await completeLab(page, chapterById.ch00);
  await nextStage(page, 'review');
  await completeReview(page, chapterById.ch00);
  assert(await page.locator('.completed-stage').count() === 1, 'review completion summary must be visible');
  assert((await page.locator('[data-testid="stage-next"]').innerText()).includes('01'), 'next chapter should be unlocked after ch00 review');
  assert(await page.locator('[data-testid="completion-next"]').count() === 1, 'completion summary should provide an explicit next step');
  await page.screenshot({ path: path.join(EVIDENCE, 'ch00-review-complete-1280.png') });
  const stored = await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('aie-academy-progress-v1'));
    return {
      onboarding: p.onboarding.step,
      review: p.chapters.ch00.stages.review,
      stages: Object.fromEntries(Object.entries(p.chapters.ch00.stages).map(([k, v]) => [k, Boolean(v.completed)])),
      artifacts: Object.keys(p.artifacts)
    };
  });
  assert(stored.onboarding === 'done', 'onboarding must finish after ch00 review');
  assert(stored.review.completed === true, 'ch00 review must be stored');
  assert(Object.values(stored.stages).every(Boolean), 'all six ch00 stages must be complete');
  assert(stored.artifacts.length >= 4, 'ch00 should produce real artifacts');

  await page.reload({ waitUntil: 'networkidle' });
  assert(page.url().includes('#/chapter/ch00/review'), 'refresh should restore the same route');
  await page.waitForSelector('.completed-stage');
  assert(!(await page.locator('[data-testid="stage-next"]').isDisabled()), 'next should remain enabled after refresh');
  assert(await page.locator('.completed-stage').count() === 1, 'completed state must survive refresh');

  await click(page, 'a[href="#/"]');
  await page.waitForSelector('[data-testid="continue-learning"]');
  await page.screenshot({ path: path.join(EVIDENCE, 'home-after-ch00-1280.png') });
  await click(page, '[data-testid="continue-learning"]');
  await waitStage(page, 'story');
  assert(page.url().includes('#/chapter/ch01/story'), 'Continue Learning should open the next unlocked chapter');
  await assertNoHorizontalOverflow(page, 'ch01 story');
  await page.screenshot({ path: path.join(EVIDENCE, 'ch01-story-1280.png') });
  await click(page, '[data-testid="sources-button"]');
  await page.waitForSelector('[data-testid="sources-modal"]');
  const sourcesText = await bodyText(page, '[data-testid="sources-modal"]');
  assert(/cwc-workshops|agent-sdk-workshop|Agent SDK/i.test(sourcesText), 'source modal should name official repositories');
  assert(await page.locator('[data-testid="sources-modal"] a[href*="github.com"]').count() >= 1, 'source modal should link original GitHub files');
  await click(page, '[data-testid="modal-close"]');

  await click(page, 'a[href="#/portfolio"]');
  await page.waitForSelector('[data-testid="download-portfolio"]');
  await assertVisibleControlsNamed(page, 'portfolio');
  await page.screenshot({ path: path.join(EVIDENCE, 'portfolio-1280.png') });
  const [portfolioDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.click('[data-testid="download-portfolio"]')
  ]);
  assert(portfolioDownload.suggestedFilename() === 'portfolio.json', 'portfolio JSON download name');
  const portfolioPath = await portfolioDownload.path();
  const portfolioJson = JSON.parse(fs.readFileSync(portfolioPath, 'utf8'));
  assert(portfolioJson.schema === 'ai-engineer-academy-portfolio-v1', 'portfolio JSON schema');
  assert(portfolioJson.artifacts['ch00-practice']?.type === 'prompt-spec', 'portfolio should contain real ch00 prompt artifact');
  assert(portfolioJson.artifacts['ch00-lab']?.result?.simulated === true, 'portfolio should contain real local lab run evidence');
  const [csvDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.click('[data-testid="download-doc-eval-dataset"]')
  ]);
  assert(csvDownload.suggestedFilename() === 'eval-dataset.csv', 'CSV download name');
  assert(fs.readFileSync(await csvDownload.path(), 'utf8').startsWith('id,title,category,input,expected,requires'), 'CSV header');
  const [pyDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.click('[data-testid="download-python-prototype"]')
  ]);
  assert(pyDownload.suggestedFilename() === 'afterschool_ai_os_simulation.py', 'Python prototype filename');
  const pyText = fs.readFileSync(await pyDownload.path(), 'utf8');
  assert(pyText.includes('def main') && pyText.includes('simulated'), 'Python prototype should be runnable source');
  await context.close();
}

async function testHintsTutorAndApiBoundary() {
  const context = await newContext({ width: 1280, height: 720 }, seedForChapter('ch01', ['story', 'learn']));
  const page = await context.newPage();
  track(page, 'hints-tutor');
  await page.goto(`${BASE}/#/chapter/ch01/practice`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.activity-card-builder');
  for (let i = 0; i < 4; i += 1) await click(page, '[data-testid="hint-button"]');
  await page.waitForSelector('[data-testid="solution-button"]');
  await click(page, '[data-testid="solution-button"]');
  await page.waitForSelector('.solution-box');
  assert((await page.locator('.solution-box').innerText()).trim().length > 10, 'solution reveal after all four hints');
  await click(page, '[data-testid="ask-tutor"]');
  await page.waitForSelector('[data-testid="tutor-modal"]');
  await page.fill('[data-testid="tutor-input"]', 'I am not sure where to start.');
  await click(page, '[data-testid="tutor-ask-simulation"]');
  await page.waitForFunction(() => document.querySelectorAll('.tutor-message').length >= 3);
  assert(await page.locator('[data-testid="tutor-ask-deepseek"]').count() === 0, 'no live DeepSeek call is offered in Simulation Mode');
  await page.screenshot({ path: path.join(EVIDENCE, 'tutor-1280.png') });
  await click(page, '[data-testid="modal-close"]');
  const status = await (await fetch(`${BASE}/api/status`)).json();
  assert(status.modes.simulation === true, 'simulation mode must be available');
  if (!status.modes.deepseek) {
    const response = await fetch(`${BASE}/api/tutor`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'deepseek', intent: 'tutor', message: 'Do not send any paid request.' })
    });
    const denied = { status: response.status, data: await response.json() };
    assert(denied.status === 503 && denied.data.error === 'deepseek_not_configured', 'server must refuse DeepSeek without a key');
  }
  const wrongModeResponse = await fetch(`${BASE}/api/tutor`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'simulation', intent: 'tutor', message: 'This must not call any API.' })
  });
  const wrongMode = { status: wrongModeResponse.status, data: await wrongModeResponse.json() };
  assert(wrongMode.status === 400 && wrongMode.data.error === 'deepseek_mode_required', 'tutor endpoint must reject Simulation Mode');
  await context.close();
}

async function testAllChapters() {
  if (process.env.E2E_SKIP_ALL_CHAPTERS === '1') return;
  for (const id of CH_IDS.slice(1)) {
    const chapter = chapterById[id];
    const context = await newContext({ width: 1280, height: 720 }, seedForChapter(id));
    const page = await context.newPage();
    track(page, id);
    await page.goto(`${BASE}/#/chapter/${id}/story`, { waitUntil: 'networkidle' });
    await waitStage(page, 'story');
    await completeChapter(page, chapter);
    const state = await page.evaluate((chapterId) => {
      const p = JSON.parse(localStorage.getItem('aie-academy-progress-v1'));
      return { review: p.chapters[chapterId]?.stages?.review?.completed, stageCount: Object.keys(p.chapters[chapterId]?.stages || {}).length };
    }, id);
    assert(state.review === true && state.stageCount === 6, `${id}: all six stages must be recorded`);
    assert(await page.locator('.completed-stage').count() === 1, `${id}: review completion summary missing`);
    if (id === 'ch09') {
      await page.screenshot({ path: path.join(EVIDENCE, 'ch09-review-complete-1280.png') });
      await page.locator('a[href="#/portfolio"]').first().click();
      await page.waitForSelector('[data-testid="download-portfolio"]');
      const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-testid="download-portfolio"]')]);
      const portfolio = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
      assert(portfolio.artifacts['ch09-challenge']?.type === 'afterschool-os-prototype', 'capstone artifact should reach portfolio');
      assert(portfolio.artifacts['ch09-challenge']?.fictionalOnly === true, 'capstone must record fictional-only data');
      assert(portfolio.chaptersCompleted === 10, 'all ten chapters should be complete in the capped portfolio');
    }
    await context.close();
  }
}

async function testLibraryAndViewports() {
  const progress = seedForChapter('ch02', ['story', 'learn']);
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    const key = `${viewport.width}x${viewport.height}`;
    const context = await newContext(viewport, progress);
    const page = await context.newPage();
    track(page, `library-${key}`);
    await page.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="continue-learning"]');
    await assertNoHorizontalOverflow(page, `home ${key}`);
    await assertVisibleControlsNamed(page, `home ${key}`);
    await assertNoOverlappingButtons(page, `home ${key}`);
    await page.screenshot({ path: path.join(EVIDENCE, `home-${key}.png`) });
    await gotoHash(page, '#/chapter/ch02/practice');
    await waitStage(page, 'practice');
    await page.waitForSelector('.activity-resource');
    await assertNoHorizontalOverflow(page, `practice ${key}`);
    await assertVisibleControlsNamed(page, `practice ${key}`);
    await page.screenshot({ path: path.join(EVIDENCE, `practice-${key}.png`) });
    await gotoHash(page, '#/cards');
    await page.waitForSelector('[data-testid="card-category-model"]');
    await assertNoHorizontalOverflow(page, `cards ${key}`);
    assert(await page.locator('.library-card').count() === 38, 'card library should show 38 cards');
    await click(page, '[data-testid="card-category-memory"]');
    assert(await page.locator('.library-card').count() === 4, 'memory filter should show four cards');
    await page.screenshot({ path: path.join(EVIDENCE, `cards-${key}.png`) });
    await gotoHash(page, '#/glossary');
    await page.waitForSelector('[data-testid="glossary-search"]');
    await page.fill('[data-testid="glossary-search"]', 'Prompt Injection');
    assert((await bodyText(page)).includes('提示词注入'), 'glossary search should find Chinese term');
    await assertNoHorizontalOverflow(page, `glossary ${key}`);
    await page.screenshot({ path: path.join(EVIDENCE, `glossary-${key}.png`) });
    await gotoHash(page, '#/sources');
    await page.waitForSelector('.source-grid');
    assert((await bodyText(page)).includes('cwc-workshops'), 'sources page should name cwc-workshops');
    await assertNoHorizontalOverflow(page, `sources ${key}`);
    await page.screenshot({ path: path.join(EVIDENCE, `sources-${key}.png`) });
    await context.close();
  }
}

async function testSettingsModeSwitchAndReset() {
  const progress = seedAllChapters();
  const context = await newContext({ width: 1280, height: 720 }, progress);
  const page = await context.newPage();
  track(page, 'settings');
  await page.goto(`${BASE}/#/settings`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="mode-native_claude"]');
  const status = await page.evaluate(async () => (await fetch('/api/status')).json());
  if (!status.modes.deepseek) {
    assert(await page.locator('[data-testid="mode-deepseek"]').isDisabled(), 'DeepSeek mode must be disabled without a key');
  }
  await click(page, '[data-testid="mode-native_claude"]');
  assert((await page.locator('[data-testid="mode-badge"]').getAttribute('class')).includes('mode-native'), 'mode badge should reflect Native Claude Mode');
  await click(page, '[data-testid="mode-simulation"]');
  assert((await page.locator('[data-testid="mode-badge"]').getAttribute('class')).includes('mode-simulation'), 'simulation mode should be restorable');
  await assertVisibleControlsNamed(page, 'settings');
  await assertNoHorizontalOverflow(page, 'settings');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-testid="download-progress"]')]);
  assert(download.suggestedFilename() === 'ai-engineer-academy-progress.json', 'progress download name');
  const saved = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  assert(!JSON.stringify(saved).includes('DEEPSEEK_API_KEY') && !JSON.stringify(saved).includes('sk-'), 'progress export must not contain API keys');
  await page.screenshot({ path: path.join(EVIDENCE, 'settings-1280.png') });
  await click(page, '[data-testid="font-preset-xlarge"]');
  assert(await page.evaluate(() => document.documentElement.style.getPropertyValue('--font-scale')) === '1.3', 'font scale should be changeable before reset');
  await click(page, '[data-testid="font-family-serif"]');
  assert(await page.evaluate(() => document.documentElement.dataset.fontFamily) === 'serif', 'font family should be changeable before reset');
  await click(page, '[data-testid="reset-progress"]');
  await page.waitForSelector('[data-testid="reset-modal"]');
  await click(page, '[data-testid="reset-confirm"]');
  await page.waitForSelector('[data-testid="start-onboarding"]');
  assert(page.url().includes('#/onboarding'), 'reset should return to onboarding');
  const afterReset = await page.evaluate(() => JSON.parse(localStorage.getItem('aie-academy-progress-v1')));
  assert(Object.keys(afterReset.chapters).length === 0, 'reset should clear chapters');
  assert(afterReset.settings.fontScale === 1, 'reset should restore the default font scale');
  assert(await page.evaluate(() => document.documentElement.style.getPropertyValue('--font-scale')) === '1', 'reset should restore the rendered font scale');
  assert(afterReset.settings.fontFamily === 'editorial', 'reset should restore the default font family');
  assert(await page.evaluate(() => document.documentElement.dataset.fontFamily) === 'editorial', 'reset should restore the rendered font family');
  await context.close();
}

async function testFontSizeControl() {
  // Seed once through localStorage rather than addInitScript: addInitScript would
  // overwrite the saved font scale again on reload and hide persistence bugs.
  const context = await openContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  track(page, 'font-size');
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
    'aie-academy-progress-v1',
    JSON.stringify(seedForChapter('ch02', ['story', 'learn']))
  ]);
  await page.goto(`${BASE}/?font-test=1#/settings`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="font-preset-xlarge"]');
  assert((await page.locator('[data-testid="font-scale-value"]').innerText()).includes('100%'), 'font control should start at 100%');
  assert(await page.evaluate(() => document.documentElement.dataset.fontFamily) === 'editorial', 'font family should start as editorial');
  await click(page, '[data-testid="font-preset-xlarge"]');
  assert((await page.locator('[data-testid="font-scale-value"]').innerText()).includes('130%'), 'font preset should show 130%');
  assert(await page.locator('[data-testid="font-scale"]').inputValue() === '1.3', 'font slider should reflect the preset');
  const scale = await page.evaluate(() => document.documentElement.style.getPropertyValue('--font-scale'));
  assert(scale === '1.3', 'font scale CSS variable should be 1.3');
  const rootSize = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  assert(rootSize === '20.8px', 'root font size should scale to 130%');
  const savedScale = await page.evaluate(() => JSON.parse(localStorage.getItem('aie-academy-progress-v1')).settings.fontScale);
  assert(savedScale === 1.3, 'font scale should be saved in local progress');
  await click(page, '[data-testid="font-family-sans"]');
  assert(await page.evaluate(() => document.documentElement.dataset.fontFamily) === 'sans', 'sans font family should apply');
  assert((await page.evaluate(() => getComputedStyle(document.querySelector('.library-head h1')).fontFamily)).includes('Avenir Next'), 'sans style should change headings to the sans stack');
  await click(page, '[data-testid="font-family-serif"]');
  assert(await page.evaluate(() => document.documentElement.dataset.fontFamily) === 'serif', 'serif font family should apply');
  assert((await page.evaluate(() => getComputedStyle(document.querySelector('.library-head h1')).fontFamily)).includes('Songti SC'), 'serif style should add the Songti fallback');
  assert(await page.evaluate(() => JSON.parse(localStorage.getItem('aie-academy-progress-v1')).settings.fontFamily) === 'serif', 'font family should be saved');
  await assertNoHorizontalOverflow(page, 'settings font 130%');
  await page.screenshot({ path: path.join(EVIDENCE, 'font-scale-130-1280.png') });

  await gotoHash(page, '#/');
  await page.waitForSelector('[data-testid="continue-learning"]');
  await assertNoHorizontalOverflow(page, 'home font 130%');
  await assertNoOverlappingButtons(page, 'home font 130%');
  await page.screenshot({ path: path.join(EVIDENCE, 'home-font-130-1280.png') });
  await gotoHash(page, '#/chapter/ch02/practice');
  await waitStage(page, 'practice');
  await page.waitForSelector('.activity-resource');
  await assertNoHorizontalOverflow(page, 'practice font 130%');
  await page.screenshot({ path: path.join(EVIDENCE, 'practice-font-130-1280.png') });

  await gotoHash(page, '#/settings');
  await page.waitForSelector('[data-testid="font-preset-xlarge"]');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('[data-testid="font-preset-xlarge"]');
  assert((await page.locator('[data-testid="font-scale-value"]').innerText()).includes('130%'), 'font scale should survive reload');
  assert(await page.evaluate(() => document.documentElement.style.getPropertyValue('--font-scale')) === '1.3', 'font CSS should survive reload');
  assert(await page.evaluate(() => document.documentElement.dataset.fontFamily) === 'serif', 'font family should survive reload');
  assert((await page.locator('[data-testid="font-family-note"]').innerText()).includes('书卷宋体'), 'font family label should survive reload');
  await click(page, '[data-testid="font-family-editorial"]');
  assert(await page.evaluate(() => document.documentElement.dataset.fontFamily) === 'editorial', 'editorial font family should be restorable');
  await page.locator('[data-testid="font-scale"]').evaluate((input) => {
    input.value = '1.1';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  assert((await page.locator('[data-testid="font-scale-value"]').innerText()).includes('110%'), 'slider should update the displayed value');
  assert(await page.evaluate(() => document.documentElement.style.getPropertyValue('--font-scale')) === '1.1', 'slider should update the CSS scale');
  await click(page, '[data-testid="reset-font-scale"]');
  assert((await page.locator('[data-testid="font-scale-value"]').innerText()).includes('100%'), 'reset should restore 100%');
  assert(await page.evaluate(() => document.documentElement.style.getPropertyValue('--font-scale')) === '1', 'reset should restore the root scale');
  await context.close();
}

async function main() {
  await ensureServer();
  if (!singleProcess) browser = await chromium.launch({ channel: 'chrome', headless: true });
  const status = await (await fetch(`${BASE}/api/status`)).json();
  await runTest('first run: onboarding → ch00 six stages → reload → ch01', testFirstRun);
  await runTest('hints, solution, local tutor, and secure API boundary', testHintsTutorAndApiBoundary);
  await runTest('all ten chapters: every stage completes in a real browser', testAllChapters);
  await runTest('library, glossary, sources, and 3 viewports', testLibraryAndViewports);
  await runTest('settings mode switch, no-key boundary, progress export, and reset', testSettingsModeSwitchAndReset);
  await runTest('font settings: size and family apply, persist, reset, and survive 130% reflow', testFontSizeControl);

  const failures = results.filter((r) => r.status === 'fail');
  const noExternal = externalRequests.length === 0;
  if (!noExternal) {
    results.push({ name: 'no external network requests', status: 'fail', error: externalRequests.slice(0, 10).join(', ') });
  } else {
    results.push({ name: 'no external network requests', status: 'pass' });
  }
  if (consoleErrors.length) {
    results.push({ name: 'no console/page errors', status: 'fail', error: consoleErrors.slice(0, 10).join(' | ') });
  } else {
    results.push({ name: 'no console/page errors', status: 'pass' });
  }
  const paidTutorCall = tutorResponses.filter((entry) => entry.status === 200);
  if (paidTutorCall.length) {
    results.push({ name: 'no successful AI tutor API calls during no-key run', status: 'fail', error: JSON.stringify(paidTutorCall) });
  } else {
    results.push({ name: 'no successful AI tutor API calls during no-key run', status: 'pass', note: 'Only refused local probes (400/503) were observed.' });
  }
  const summary = {
    result: failures.length === 0 && noExternal && !consoleErrors.length && !paidTutorCall.length ? 'pass' : 'fail',
    generatedAt: new Date().toISOString(),
    baseUrl: BASE,
    browser: singleProcess ? 'Chrome Headless Shell via Playwright' : 'Chrome via Playwright',
    viewports: ['1280x720', '1440x900', '1920x1080'],
    serverModes: status.modes,
    durationMs: Date.now() - startedAt,
    results,
    externalRequests,
    consoleErrors,
    tutorResponses
  };
  fs.writeFileSync(path.join(EVIDENCE, 'e2e-summary.json'), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
  if (summary.result !== 'pass') process.exitCode = 1;
}

try {
  await main();
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) {
    server.kill('SIGTERM');
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}
