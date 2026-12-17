#!/usr/bin/env node
/**
 * Chinese language-quality audit against a running server.
 *
 * It checks both the exported final resource and the rendered interface. The
 * browser portion uses an isolated context with injected test progress, so a
 * learner's real localStorage progress is never read or changed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import {
  CH_IDS, seedAllChapters, injectProgress, gotoHash, waitStage
} from './e2e-helpers.mjs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4320';
const STAGES = ['story', 'learn', 'practice', 'challenge', 'lab', 'review'];
const EXPECTED_NAV = ['首页', '技术卡牌', '技术术语表', '教材来源', '学习成果', '设置'];
const EXPECTED_STAGES = ['剧情', '知识学习', '引导练习', '独立挑战', '实战实验', '知识复盘'];
const CJK = /[\u3400-\u9fff]/;
const ALLOWED_ENGLISH_CONTROLS = new Set(['DEEPSEEK']);
const BANNED_UI_PHRASES = [
  'Home', 'Cards', 'Glossary', 'Sources', 'Portfolio', 'Settings', 'Story',
  'Learn', 'Practice', 'Challenge', 'Lab', 'Review', 'Continue Learning',
  'Start', 'Next', 'Back', 'Submit', 'Retry', 'Hint', 'Ask Tutor',
  'Accept mission', 'Current Objective', 'Why This Matters',
  'Completion Criteria', 'Onboarding', 'How to Play', 'Card Library',
  'Show full solution', 'Simulation Mode', 'DeepSeek Mode', 'Native Claude Mode'
];
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outDir = path.join(process.cwd(), 'tests/evidence', `language-audit-${stamp}`);
fs.mkdirSync(outDir, { recursive: true });

const staticResource = JSON.parse(fs.readFileSync('translation_final_zh.json', 'utf8'));
const staticFailures = [];
if (!Array.isArray(staticResource) || staticResource.length !== 4352) {
  staticFailures.push('translation_final_zh.json 不是 4,352 条数组');
}
if (new Set(staticResource.map((item) => item.id)).size !== staticResource.length) {
  staticFailures.push('translation_final_zh.json 存在重复 ID');
}
if (staticResource.some((item) => typeof item.final_zh !== 'string' || !item.final_zh)) {
  staticFailures.push('translation_final_zh.json 存在空 final_zh');
}
if (staticResource.filter((item) => item.protected).length !== 49) {
  staticFailures.push('translation_final_zh.json 受保护记录数不是 49');
}
for (const item of staticResource) {
  if (item.protected) continue;
  if (!(item.source_file.startsWith('public/js/') || item.source_file === 'server/server.mjs')) continue;
  if (BANNED_UI_PHRASES.includes(item.final_zh.trim())) {
    staticFailures.push(`${item.id} 仍是英文界面文案`);
  }
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await context.newPage();
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 300)); });
page.on('pageerror', (error) => consoleErrors.push(String(error.message || error).slice(0, 300)));
await injectProgress(page, seedAllChapters());
await page.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
await page.waitForSelector('[data-testid="continue-learning"]');

const failures = [...staticFailures];
const englishControls = new Set();
const navLabels = (await page.locator('nav.main-nav a').allInnerTexts()).map((label) => label.trim());
if (JSON.stringify(navLabels) !== JSON.stringify(EXPECTED_NAV)) {
  failures.push(`顶部导航不是预期中文：${JSON.stringify(navLabels)}`);
}

async function collectControls() {
  const labels = await page.evaluate(() => [...document.querySelectorAll('button, a, [role="button"]')]
    .filter((element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
    })
    .map((element) => (element.innerText || element.getAttribute('aria-label') || '').trim())
    .filter(Boolean));
  for (const label of labels) {
    if (!/[A-Za-z]/.test(label) || CJK.test(label)) continue;
    englishControls.add(label);
    if (!ALLOWED_ENGLISH_CONTROLS.has(label) && BANNED_UI_PHRASES.some((phrase) => label === phrase)) {
      failures.push(`可见英文控件：${label}`);
    }
  }
}

const mainRoutes = ['#/', '#/cards', '#/glossary', '#/sources', '#/portfolio', '#/settings'];
for (const route of mainRoutes) {
  await gotoHash(page, route);
  await page.waitForTimeout(150);
  await collectControls();
}

const stageLabelSets = new Set();
let auditedPages = mainRoutes.length;
for (const chapter of CH_IDS) {
  for (const stage of STAGES) {
    await gotoHash(page, `#/chapter/${chapter}/${stage}`);
    await waitStage(page, stage);
    await page.waitForTimeout(80);
    const tabs = (await page.locator('.stage-tab').allInnerTexts())
      .map((label) => label.split('\n').map((part) => part.trim()).filter((part) => CJK.test(part)).join(''));
    stageLabelSets.add(JSON.stringify(tabs));
    if (JSON.stringify(tabs) !== JSON.stringify(EXPECTED_STAGES)) {
      failures.push(`${chapter}/${stage} 阶段标签不是预期中文：${JSON.stringify(tabs)}`);
    }
    await collectControls();
    auditedPages += 1;
  }
}

await browser.close();
for (const label of englishControls) {
  if (BANNED_UI_PHRASES.includes(label)) failures.push(`可见英文控件：${label}`);
}
if (consoleErrors.length) failures.push(`页面错误：${consoleErrors.slice(0, 5).join(' | ')}`);

const summary = {
  result: failures.length ? 'fail' : 'pass',
  generatedAt: new Date().toISOString(),
  baseUrl: BASE,
  staticRecords: staticResource.length,
  auditedPages,
  expectedNav: EXPECTED_NAV,
  expectedStageLabels: EXPECTED_STAGES,
  observedStageLabelSets: [...stageLabelSets],
  englishOnlyControlLabels: [...englishControls].sort(),
  allowedEnglishControls: [...ALLOWED_ENGLISH_CONTROLS],
  ordinaryUiEnglishExceptions: [],
  failures: [...new Set(failures)],
  progressInjection: 'isolated injected test progress; no persistent profile'
};
fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify({ result: summary.result, staticRecords: summary.staticRecords, auditedPages: summary.auditedPages, englishOnlyControlLabels: summary.englishOnlyControlLabels, failures: summary.failures, output: outDir }, null, 2));
if (summary.result !== 'pass') process.exitCode = 1;
