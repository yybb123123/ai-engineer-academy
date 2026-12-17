import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const records = JSON.parse(fs.readFileSync(new URL('../translation_final_zh.json', import.meta.url), 'utf8'));
const byId = new Map(records.map((record) => [record.id, record]));
const BANNED_UI = new Set([
  'Home', 'Cards', 'Glossary', 'Sources', 'Portfolio', 'Settings', 'Story',
  'Learn', 'Practice', 'Challenge', 'Lab', 'Review', 'Continue Learning',
  'Start', 'Next', 'Back', 'Submit', 'Retry', 'Hint', 'Ask Tutor',
  'Accept mission', 'Current Objective', 'Why This Matters',
  'Completion Criteria', 'Onboarding', 'How to Play', 'Card Library',
  'Show full solution', 'Simulation Mode', 'DeepSeek Mode', 'Native Claude Mode'
]);

test('final Chinese resource covers all records and preserves protected fields', () => {
  assert.equal(records.length, 4352);
  assert.equal(new Set(records.map((record) => record.id)).size, records.length);
  assert.equal(records.filter((record) => record.protected).length, 49);
  assert.equal(records.filter((record) => !record.protected).length, 4303);
  for (const record of records) {
    assert.equal(typeof record.final_zh, 'string', `${record.id} final_zh`);
    assert.ok(record.final_zh.length > 0, `${record.id} empty`);
    assert.equal(typeof record.original_en === 'string' || record.original_en === null, true, `${record.id} original_en`);
    assert.equal(Array.isArray(record.placeholders), true, `${record.id} placeholders`);
  }
});

test('navigation, stage labels and common actions use the approved Chinese terms', () => {
  const expected = {
    'ui.app.topbar.s0043': '首页',
    'ui.app.topbar.s0046': '技术卡牌',
    'ui.app.topbar.s0049': '技术术语表',
    'ui.app.topbar.s0052': '教材来源',
    'ui.app.topbar.s0055': '学习成果',
    'ui.app.topbar.s0058': '设置',
    'ui.mission-meta.module.s0002': '剧情',
    'ui.mission-meta.module.s0003': '知识学习',
    'ui.mission-meta.module.s0004': '引导练习',
    'ui.mission-meta.module.s0005': '独立挑战',
    'ui.mission-meta.module.s0006': '实战实验',
    'ui.mission-meta.module.s0007': '知识复盘',
    'ui.mission-rail.renderMissionRail.t0006.m0002': '当前任务',
    'ui.mission-rail.renderMissionRail.t0006.m0003': '为什么要学习这个知识',
    'ui.mission-rail.renderMissionRail.t0006.m0005': '任务完成标准',
    'ui.mission-rail.renderMissionRail.s0038': '查看解答',
    'ui.app.boot.t0047.m0003': '重新尝试'
  };
  for (const [id, value] of Object.entries(expected)) {
    assert.equal(byId.get(id)?.final_zh, value, id);
  }
});

test('ordinary English interface labels are not left in the final UI resource', () => {
  for (const record of records) {
    if (record.protected) continue;
    if (!(record.source_file.startsWith('public/js/') || record.source_file === 'server/server.mjs')) continue;
    assert.equal(BANNED_UI.has(record.final_zh.trim()), false, `${record.id}: ${record.final_zh}`);
  }
});

test('AI tutor prompts are Chinese while preserving placeholders', () => {
  const prompts = records.filter((record) => record.id.startsWith('prompt.tutor.'));
  assert.equal(prompts.length, 11);
  for (const prompt of prompts) {
    assert.match(prompt.final_zh, /[\u3400-\u9fff]/, prompt.id);
  }
  assert.deepEqual(byId.get('prompt.tutor.userContent').placeholders, ['{{context}}', '{{message}}']);
  assert.deepEqual(byId.get('prompt.tutor.appContext').placeholders, [
    '{{chapter.number}}', '{{chapter.title}}', '{{meta.stageLabel}}',
    '{{meta.objective}}', '{{p0}}', '{{chapter.story.premise}}'
  ]);
});
