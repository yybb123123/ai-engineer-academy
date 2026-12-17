#!/usr/bin/env node
/**
 * Real-browser localization audit against an already-running server.
 *
 * It uses isolated Playwright browser contexts and injected test progress. It
 * never opens a persistent profile and therefore cannot alter a learner's
 * real localStorage progress.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import {
  CH_IDS, seedAllChapters, seedForChapter, injectProgress, gotoHash, waitStage
} from './e2e-helpers.mjs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4320';
const VIEWPORTS = [
  { key: '1280', width: 1280, height: 720 },
  { key: '1440', width: 1440, height: 900 },
  { key: '1920', width: 1920, height: 1080 }
];
const STAGES = ['story', 'learn', 'practice', 'challenge', 'lab', 'review'];
const MAIN_PAGES = [
  { route: '#/', name: 'home', wait: '[data-testid="continue-learning"]' },
  { route: '#/cards', name: 'cards', wait: '[data-testid="card-category-model"]' },
  { route: '#/glossary', name: 'glossary', wait: '[data-testid="glossary-search"]' },
  { route: '#/sources', name: 'sources', wait: '.source-grid' },
  { route: '#/portfolio', name: 'portfolio', wait: '[data-testid="download-portfolio"]' },
  { route: '#/settings', name: 'settings', wait: '[data-testid="mode-simulation"]' }
];

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outDir = path.join(process.cwd(), 'tests/evidence', `localization-audit-${stamp}`);
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
const failures = [];

function slug(value) {
  return value.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
}

function inspectPage(page) {
  return page.evaluate(() => {
    const text = document.body.innerText || '';
    const visible = [];
    for (const el of document.querySelectorAll('body *')) {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || style.visibility === 'hidden' || style.display === 'none') continue;
      const ownsText = Array.from(el.childNodes).some((node) => node.nodeType === 3 && (node.textContent || '').trim());
      if (!ownsText) continue;
      const overflowX = style.overflowX;
      const overflowY = style.overflowY;
      const hiddenX = overflowX === 'hidden' || overflowX === 'clip';
      const hiddenY = overflowY === 'hidden' || overflowY === 'clip';
      const clippedX = hiddenX && el.scrollWidth > el.clientWidth + 2;
      const clippedY = hiddenY && el.scrollHeight > el.clientHeight + 2;
      if (clippedX || clippedY) {
        visible.push({
          tag: el.tagName.toLowerCase(),
          cls: typeof el.className === 'string' ? el.className.slice(0, 90) : '',
          text: (el.innerText || '').trim().slice(0, 90),
          client: [el.clientWidth, el.clientHeight],
          scroll: [el.scrollWidth, el.scrollHeight]
        });
      }
    }
    return {
      title: document.title,
      textLength: text.trim().length,
      replacementCharacter: text.includes('\uFFFD'),
      mojibake: /(?:Ã.|Â.|â€|ï¿½)/.test(text),
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      clipped: visible.slice(0, 40),
      clippedCount: visible.length,
      bodyPreview: text.trim().slice(0, 220)
    };
  });
}

async function auditPage(page, label, route, screenshot) {
  await gotoHash(page, route);
  await page.waitForTimeout(180);
  const state = await inspectPage(page);
  const consoleErrors = page.__auditConsoleErrors.slice();
  const pageErrors = page.__auditPageErrors.slice();
  const serious = state.replacementCharacter || state.mojibake || state.horizontalOverflow
    || state.textLength < 20 || consoleErrors.length > 0 || pageErrors.length > 0;
  const record = {
    viewport: label,
    route,
    screenshot,
    status: serious ? 'fail' : 'pass',
    ...state,
    consoleErrors,
    pageErrors
  };
  results.push(record);
  if (serious) failures.push(`${label} ${route}: serious rendering/console issue`);
  return record;
}

function watch(page, bucket) {
  page.__auditConsoleErrors = [];
  page.__auditPageErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') page.__auditConsoleErrors.push(message.text().slice(0, 400));
  });
  page.on('pageerror', (error) => {
    page.__auditPageErrors.push(String(error.message || error).slice(0, 400));
  });
}

async function auditViewport(viewport) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const page = await context.newPage();
  watch(page);
  await injectProgress(page, seedAllChapters());
  await page.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
  for (const item of MAIN_PAGES) {
    const screenshot = path.join(outDir, `${viewport.key}-${item.name}.png`);
    await gotoHash(page, item.route);
    await page.waitForSelector(item.wait, { timeout: 15000 });
    await page.waitForTimeout(180);
    const state = await inspectPage(page);
    const record = {
      viewport: viewport.key,
      route: item.route,
      screenshot: path.basename(screenshot),
      status: state.replacementCharacter || state.mojibake || state.horizontalOverflow || state.textLength < 20 ? 'fail' : 'pass',
      ...state,
      consoleErrors: page.__auditConsoleErrors.slice(),
      pageErrors: page.__auditPageErrors.slice()
    };
    results.push(record);
    if (record.status === 'fail') failures.push(`${viewport.key} ${item.route}: main page issue`);
    await page.screenshot({ path: screenshot, fullPage: true });
  }
  for (const chapter of CH_IDS) {
    for (const stage of STAGES) {
      const route = `#/chapter/${chapter}/${stage}`;
      const filename = `${viewport.key}-${chapter}-${stage}.png`;
      await gotoHash(page, route);
      await waitStage(page, stage);
      await page.waitForTimeout(120);
      const state = await inspectPage(page);
      const record = {
        viewport: viewport.key,
        route,
        screenshot: filename,
        status: state.replacementCharacter || state.mojibake || state.horizontalOverflow || state.textLength < 20 ? 'fail' : 'pass',
        ...state,
        consoleErrors: page.__auditConsoleErrors.slice(),
        pageErrors: page.__auditPageErrors.slice()
      };
      results.push(record);
      if (record.status === 'fail') failures.push(`${viewport.key} ${route}: chapter issue`);
      await page.screenshot({ path: path.join(outDir, filename), fullPage: true });
    }
  }
  if (viewport.key === '1280') {
    await gotoHash(page, '#/chapter/ch01/story');
    await waitStage(page, 'story');
    await page.locator('[data-testid="ask-tutor"]').click();
    await page.waitForSelector('[data-testid="tutor-input"]');
    await page.waitForTimeout(150);
    const modal = await inspectPage(page);
    await page.screenshot({ path: path.join(outDir, '1280-ai-tutor.png'), fullPage: true });
    results.push({
      viewport: '1280',
      route: '#/chapter/ch01/story → AI Tutor',
      screenshot: '1280-ai-tutor.png',
      status: modal.replacementCharacter || modal.mojibake || modal.textLength < 20 ? 'fail' : 'pass',
      ...modal,
      consoleErrors: page.__auditConsoleErrors.slice(),
      pageErrors: page.__auditPageErrors.slice()
    });
    if (modal.replacementCharacter || modal.mojibake || modal.textLength < 20) failures.push('1280 AI Tutor: issue');
  }
  await context.close();

  const freshContext = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  const fresh = await freshContext.newPage();
  watch(fresh);
  await fresh.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await fresh.waitForSelector('[data-testid="start-onboarding"]');
  const freshHome = await inspectPage(fresh);
  await fresh.screenshot({ path: path.join(outDir, `${viewport.key}-fresh-onboarding.png`), fullPage: true });
  results.push({ viewport: viewport.key, route: '(fresh) → onboarding welcome', screenshot: `${viewport.key}-fresh-onboarding.png`, status: freshHome.replacementCharacter || freshHome.mojibake || freshHome.horizontalOverflow ? 'fail' : 'pass', ...freshHome, consoleErrors: fresh.__auditConsoleErrors.slice(), pageErrors: fresh.__auditPageErrors.slice() });
  await gotoHash(fresh, '#/onboarding');
  await fresh.waitForTimeout(200);
  const onboarding = await inspectPage(fresh);
  await fresh.screenshot({ path: path.join(outDir, `${viewport.key}-onboarding.png`), fullPage: true });
  results.push({ viewport: viewport.key, route: '#/onboarding', screenshot: `${viewport.key}-onboarding.png`, status: onboarding.replacementCharacter || onboarding.mojibake || onboarding.horizontalOverflow ? 'fail' : 'pass', ...onboarding, consoleErrors: fresh.__auditConsoleErrors.slice(), pageErrors: fresh.__auditPageErrors.slice() });
  await freshContext.close();

  const lockedContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const locked = await lockedContext.newPage();
  watch(locked);
  await injectProgress(locked, seedForChapter('ch01', []));
  await locked.goto(`${BASE}/#/chapter/ch05/story`, { waitUntil: 'networkidle' });
  await locked.waitForSelector('.locked-page');
  const lockedState = await inspectPage(locked);
  await locked.screenshot({ path: path.join(outDir, '1280-locked-ch05.png'), fullPage: true });
  results.push({ viewport: '1280', route: '#/chapter/ch05/story (locked, isolated save)', screenshot: '1280-locked-ch05.png', status: lockedState.replacementCharacter || lockedState.mojibake || lockedState.horizontalOverflow ? 'fail' : 'pass', ...lockedState, consoleErrors: locked.__auditConsoleErrors.slice(), pageErrors: locked.__auditPageErrors.slice() });
  await lockedContext.close();
}

for (const viewport of VIEWPORTS) {
  await auditViewport(viewport);
}
await browser.close();

const summary = {
  result: failures.length ? 'fail' : 'pass',
  generatedAt: new Date().toISOString(),
  baseUrl: BASE,
  browser: 'Chrome via Playwright (headless, isolated contexts)',
  progressSource: 'isolated injected test progress; no persistent browser profile',
  viewports: VIEWPORTS.map((viewport) => `${viewport.width}x${viewport.height}`),
  screenshots: results.length,
  checks: results.length,
  seriousFailures: failures,
  clippedPageCount: results.filter((item) => item.clippedCount > 0).length,
  pages: results
};
fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify({
  result: summary.result,
  baseUrl: summary.baseUrl,
  checks: summary.checks,
  screenshots: summary.screenshots,
  clippedPageCount: summary.clippedPageCount,
  seriousFailures: summary.seriousFailures,
  output: outDir
}, null, 2));
if (summary.result !== 'pass') process.exitCode = 1;
