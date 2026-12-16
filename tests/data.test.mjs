import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SKILLS, STAGE_ORDER } from '../public/js/progress.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CH_IDS = ['ch00', 'ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07', 'ch08', 'ch09'];
const SOURCE_DIRS = {
  cwc: 'sources/cwc-workshops',
  'agent-sdk': 'sources/agent-sdk-workshop',
  courses: 'sources/courses',
  cookbooks: 'sources/claude-cookbooks',
  jane: 'sources/agent_skills'
};
const readJson = (relative) => JSON.parse(fs.readFileSync(path.join(ROOT, relative), 'utf8'));
const chapters = Object.fromEntries(CH_IDS.map((id) => [id, readJson(`curriculum/chapters/${id}.json`)]));
const cardsData = readJson('curriculum/cards.json');
const glossaryData = readJson('curriculum/glossary.json');
const sourcesData = readJson('curriculum/sources.json');
const diagnostic = readJson('curriculum/diagnostic.json');
const tutorial = readJson('curriculum/tutorial.json');
const skillIds = new Set(SKILLS.map((skill) => skill.id));
const cardIds = new Set(cardsData.cards.map((card) => card.id));
const sourceIds = new Set(sourcesData.sources.map((source) => source.id));
const termIds = new Set(glossaryData.terms.map((term) => term.id));

test('curriculum contains all ten chapters in dependency order', () => {
  assert.deepEqual(Object.keys(chapters), CH_IDS);
  for (const id of CH_IDS) {
    const c = chapters[id];
    assert.equal(c.id, id);
    assert.ok(c.title && c.subtitle && c.mechanism && c.client);
    assert.equal(c.lab.id, id);
    assert.ok(c.objectives.length >= 3);
    assert.ok(c.learnOutcomes.length >= 2);
    assert.ok(c.story.panels.length >= 4);
    assert.ok(c.practice.skills.length >= 1);
    assert.ok(c.challenge.skills.length >= 1);
    assert.ok(c.review.knowledgeCheck.length >= 2);
    assert.ok(c.review.reflectionPrompts.length >= 2);
  }
});

test('every chapter has a distinct six-stage flow with real tasks, not placeholders', () => {
  const types = new Set();
  for (const id of CH_IDS) {
    const c = chapters[id];
    assert.deepEqual(Object.keys(c).sort().includes('story'), true);
    for (const stage of STAGE_ORDER) {
      assert.ok(c[stage] || (stage === 'lab' && c.lab) || (stage === 'review' && c.review));
      assert.ok(c[stage] && typeof c[stage] === 'object' || stage === 'lab' || stage === 'review');
    }
    assert.ok(![c.practice.id, c.challenge.id].includes(undefined));
    assert.notEqual(c.practice.id, c.challenge.id);
    assert.notEqual(c.practice.title, c.challenge.title);
    assert.notEqual(c.practice.data.scenario, c.challenge.data.scenario);
    assert.notEqual(JSON.stringify(c.practice.data), JSON.stringify(c.challenge.data));
    assert.equal(c.practice.hints.length, 4);
    assert.equal(c.challenge.hints.length, 4);
    assert.ok(c.practice.solution && c.challenge.solution);
    assert.ok(!/placeholder|lorem ipsum|coming soon/i.test(JSON.stringify(c)));
    types.add(c.practice.type);
    types.add(c.challenge.type);
  }
  assert.ok(types.size >= 10);
});

test('all skill references and diagnostic mappings are valid', () => {
  for (const id of CH_IDS) {
    const c = chapters[id];
    for (const skillId of c.skills) assert.ok(skillIds.has(skillId), `${id} bad skill ${skillId}`);
    for (const skillId of c.practice.skills) assert.ok(skillIds.has(skillId));
    for (const skillId of c.challenge.skills) assert.ok(skillIds.has(skillId));
  }
  for (const q of diagnostic.questions) {
    assert.ok(q.prompt && q.explanation && q.options.length >= 3);
    for (const skillId of Object.keys(q.skillLevels)) assert.ok(skillIds.has(skillId));
    assert.equal(q.options.filter((o) => o.correct).length, 1);
  }
});

test('all concept references resolve and every chapter includes a visual comparison', () => {
  for (const id of CH_IDS) {
    const c = chapters[id];
    assert.ok(c.learn.conceptIds.length >= 5);
    for (const term of c.learn.conceptIds) assert.ok(termIds.has(term), `${id} ${term}`);
    assert.ok(c.learn.interactive && c.learn.interactive.type);
    assert.ok(c.learn.comparison.bad.title && c.learn.comparison.good.title);
    assert.notEqual(c.learn.comparison.bad.title, c.learn.comparison.good.title);
    assert.ok(c.learn.comparison.bad.code !== c.learn.comparison.good.code);
  }
});

test('card library covers all eight categories with all required fields', () => {
  assert.equal(cardsData.categories.length, 8);
  assert.ok(cardsData.cards.length >= 30);
  for (const category of cardsData.categories) {
    assert.ok(cardsData.cards.some((card) => card.category === category.id), category.id);
  }
  for (const card of cardsData.cards) {
    for (const field of ['name', 'zh', 'icon', 'definition', 'function', 'input', 'output', 'limitations', 'cost', 'example']) {
      assert.ok(card[field], `${card.id} missing ${field}`);
    }
  }
});

test('all card references in chapter tasks exist in the card library', () => {
  for (const id of CH_IDS) {
    const raw = JSON.stringify(chapters[id]);
    // Card IDs only appear in rule/pool/optional lists; scan those containers recursively.
    const walk = (value, key = '') => {
      if (Array.isArray(value)) {
        if (['pool', 'cards', 'optional'].includes(key)) {
          for (const item of value) {
            if (typeof item === 'string') assert.ok(cardIds.has(item), `${id} missing card ${item}`);
          }
        }
        value.forEach((item) => walk(item, key));
      } else if (value && typeof value === 'object') {
        for (const [k, v] of Object.entries(value)) walk(v, k);
      }
    };
    walk(chapters[id]);
    assert.ok(raw.length > 1000);
  }
});

test('every chapter traces to official repositories with required attribution notes and a license', () => {
  for (const id of CH_IDS) {
    const c = chapters[id];
    assert.ok(c.provenance.adaptationStatement || c.provenance.summary);
    assert.ok(c.provenance.refs.length >= 1);
    for (const ref of c.provenance.refs) {
      assert.ok(sourceIds.has(ref.source), `${id} unknown source ${ref.source}`);
      assert.ok(ref.officialTitle && ref.path && /^https:\/\/github\.com\//.test(ref.url));
      assert.ok(ref.points.length >= 2);
      assert.ok(ref.official && ref.adaptation && ref.supplement);
      const relative = path.join(SOURCE_DIRS[ref.source], ref.path);
      assert.ok(fs.existsSync(path.join(ROOT, relative)), `${id} missing local source ${relative}`);
    }
  }
  for (const source of sourcesData.sources) {
    assert.ok(source.license && source.url && source.usedFor.length);
  }
  assert.match(sourcesData.adaptationStatement, /fictional|simulated|虚构|模拟/i);
});

test('lab definitions contain source, code path, requirements, expected output, common errors, validation, simulation, and native boundary', () => {
  const manifest = readJson('labs/manifest.json');
  for (const id of CH_IDS) {
    const lab = chapters[id].lab;
    assert.ok(lab.objective && lab.reference && lab.codePath);
    assert.ok(lab.requirements.length >= 2);
    assert.ok(lab.keyCode.length >= 1);
    assert.ok(lab.modifiableParams.length >= 2);
    assert.ok(lab.expectedOutput.length >= 1);
    assert.ok(lab.commonErrors.length >= 2);
    assert.ok(lab.validation.length >= 1);
    assert.ok(lab.simulation.params.length >= 3);
    assert.ok(lab.native && lab.native.title && lab.native.requirements === undefined || lab.native.title);
    assert.ok(lab.native.boundary && lab.native.requires.length >= 1);
    const packagePath = lab.codePath.replace(/^sources\//, '');
    const [repo, ...rest] = packagePath.split('/');
    const dir = { 'cwc-workshops': 'cwc-workshops', 'agent-sdk-workshop': 'agent-sdk-workshop', courses: 'courses', 'claude-cookbooks': 'claude-cookbooks' }[repo];
    assert.ok(dir, `${id} bad lab repo ${repo}`);
    assert.ok(fs.existsSync(path.join(ROOT, 'sources', dir, ...rest)), `${id} missing lab code ${packagePath}`);
    assert.ok(fs.existsSync(path.join(ROOT, 'labs', id, 'simulate.py')));
    assert.ok(manifest[id]);
    assert.equal(manifest[id].simulated, true);
  }
});

test('technical glossary and tutorial are complete enough for onboarding', () => {
  assert.ok(glossaryData.terms.length >= 50);
  for (const term of glossaryData.terms) {
    assert.ok(term.term && term.zh && term.definition && term.example);
    assert.ok(term.chapters.length >= 1);
    for (const c of term.chapters) assert.ok(CH_IDS.includes(c));
  }
  assert.equal(tutorial.steps.length, 3);
  assert.ok(tutorial.request.system && tutorial.request.user && tutorial.request.keyLocation);
  assert.ok(tutorial.steps.some((s) => s.kind === 'click-part'));
  assert.ok(tutorial.steps.some((s) => s.kind === 'choice'));
});

test('scenarios with synthetic data explicitly label simulation', () => {
  for (const id of ['ch02', 'ch09']) {
    const raw = JSON.stringify(chapters[id]);
    assert.match(raw, /simulat|fictional|teaching|模拟|虚构|教学/i);
  }
  assert.match(JSON.stringify(chapters.ch02.practice.data), /simulat|fictional|模拟|虚构/i);
  assert.match(JSON.stringify(chapters.ch02.challenge.data), /simulat|fictional|模拟|虚构/i);
  assert.match(chapters.ch09.challenge.data.scenario, /fictional|虚构/i);
  assert.match(JSON.stringify(chapters.ch09.challenge.data.controls), /real child data|真实.*(?:儿童|学生|孩子)|儿童.*真实/i);
});
