#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { validateFormattedText } from './import-validation.mjs';

const input = path.resolve(process.argv[2] || '/Users/guoliangzhong/Downloads/translation_complete.json');
const records = JSON.parse(fs.readFileSync(input, 'utf8'));
const CJK_RE = /[\u3400-\u9fff]/;
const finalById = new Map();
const previousById = new Map();
const problems = [];
let autoRestoredEnglishUi = 0;

for (const record of records) {
  const previous = record.protected ? record.current_zh : (record.revised_zh || record.current_zh);
  previousById.set(record.id, previous);
  finalById.set(record.id, previous);
}

function setFinal(id, value) {
  if (!finalById.has(id)) throw new Error(`未知记录：${id}`);
  finalById.set(id, value);
}

function replaceIn(id, from, to) {
  const value = finalById.get(id);
  if (!value.includes(from)) throw new Error(`${id} 中找不到待替换文本：${from}`);
  finalById.set(id, value.replace(from, to));
}

function replaceAll(from, to, include = () => true) {
  for (const record of records) {
    if (!include(record)) continue;
    const value = finalById.get(record.id);
    if (value.includes(from)) finalById.set(record.id, value.split(from).join(to));
  }
}

// 1) Undo the previous round's English-only ordinary interface labels while
// keeping every Chinese revision that was genuinely an improvement.
for (const record of records) {
  if (record.protected) continue;
  if (!(record.source_file.startsWith('public/js/') || record.source_file === 'server/server.mjs')) continue;
  if (!record.revised_zh || record.revised_zh === record.current_zh) continue;
  if (CJK_RE.test(record.revised_zh)) continue;
  finalById.set(record.id, record.current_zh);
  autoRestoredEnglishUi += 1;
}

// 2) Restore the canonical Chinese navigation and learning-stage names.
setFinal('ui.app.topbar.s0046', '技术卡牌');
setFinal('ui.app.topbar.s0049', '技术术语表');
setFinal('ui.app.topbar.s0052', '教材来源');
setFinal('ui.app.topbar.s0055', '学习成果');
setFinal('ui.library.renderHomeView.t0003.m0015', '剧情 → 知识学习 → 引导练习 → 独立挑战 → 实战实验 → 知识复盘');
replaceIn('ui.library.renderHomeView.t0003.m0018', '>卡牌库</a>', '>技术卡牌库</a>');
replaceIn('ui.library.renderHomeView.t0003.m0018', '>来源与许可</a>', '>教材来源与许可</a>');
setFinal('ui.library.renderHomeView.s0072', '知识复盘');
setFinal('ui.mission.renderMissionView.t0005.m0001', '教材来源');
setFinal('ui.mission.nextInfoFor.s0080', '学习成果');
setFinal('ui.mission.renderCompletedStageSummary.s0159', '学习成果');
setFinal('ui.mission-rail.renderMissionRail.t0006.m0002', '当前任务');
setFinal('ui.mission-rail.renderMissionRail.t0006.m0003', '为什么要学习这个知识');
setFinal('ui.mission-rail.renderMissionRail.t0006.m0005', '任务完成标准');
setFinal('ui.mission-rail.renderMissionRail.s0038', '查看解答');
setFinal('ui.activities-core.renderCardBuilder.t0015.m0006', '打开技术卡牌库');
setFinal('ui.app.boot.t0047.m0003', '重新尝试');
setFinal('ui.mission-meta.module.s0002', '剧情');
setFinal('ui.mission-meta.module.s0003', '知识学习');
setFinal('ui.mission-meta.module.s0004', '引导练习');
setFinal('ui.mission-meta.module.s0005', '独立挑战');
setFinal('ui.mission-meta.module.s0006', '实战实验');
setFinal('ui.mission-meta.module.s0007', '知识复盘');

// 3) Keep the whole interface Chinese, including the portfolio page and its CTAs.
replaceIn('ui.mission.renderCompletedStageSummary.t0037.m0000', '打开作品集', '打开学习成果');
replaceIn('ui.mission.renderCompletedStageSummary.s0164', '打开作品集，导出你积累的作品。', '打开学习成果，导出你积累的成果。');
replaceIn('ui.progress.nextAction.s0156', '打开作品集', '打开学习成果');
replaceIn('ui.onboarding.renderFieldPath.s0160', '打开作品集', '查看学习成果');
setFinal('ui.library.renderPortfolioView.t0031.m0000', '学习成果');
replaceIn('ui.library.renderPortfolioView.t0031.m0008', '下载作品集 JSON', '下载学习成果 JSON');
replaceIn('ui.library.renderPortfolioView.t0032.m0000', '作品集仍在成长。你现在可以导出，但部分产物会显示“尚未生成”。', '学习成果仍在积累。你现在可以导出，但部分成果会显示“尚未生成”。');

// 4) Repair mixed English labels that survived the first pass.
replaceAll('Native Claude Mode', '原生 Claude 模式');
replaceIn('ui.app.topbar.t0002.m0003', '在 Settings 中切换运行模式', '在设置中切换运行模式');
for (const record of records) {
  if (!/^ch\d\d\.lab\.title$/.test(record.id)) continue;
  const value = finalById.get(record.id);
  const next = value.replace(/^Lab\s+(\d+)/, '实战实验 $1');
  if (next !== value) finalById.set(record.id, next);
}

// 5) Chinese wording for the lesson-native command instructions and the project name.
replaceIn('ch07.lab.native.command', 'Open sources/claude-cookbooks/managed_agents/CMA_agent_security_review.ipynb and follow the prerequisites. Do not run in Simulation Mode.', '在 Claude Code 中打开 sources/claude-cookbooks/managed_agents/CMA_agent_security_review.ipynb，并按其中的前置要求操作。不要在模拟模式中运行。');
replaceIn('ch08.lab.native.command', 'Open sources/cwc-workshops/how-we-claude-code/phase-1-exploration/PROMPT.MD in Claude Code, then follow the README phases.', '在 Claude Code 中打开 sources/cwc-workshops/how-we-claude-code/phase-1-exploration/PROMPT.MD，然后按 README 中的各阶段继续操作。');
setFinal('ch09.title', '综合项目');
setFinal('ch09.subtitle', 'Afterschool AI OS（课后教育 AI 操作系统）');
setFinal('ch09.story.title', 'Afterschool AI OS（课后教育 AI 操作系统）');

// 5b) Ensure every listed technical term has a Chinese explanation at its first lesson use.
replaceIn('ch00.objectives.1', '识别 API 请求中的主要部分', '识别 API（应用程序编程接口）请求中的主要部分');
replaceIn('ch03.story.panels.2.aside', 'MCP（Model Context Protocol）标准化了', 'MCP（模型上下文协议，Model Context Protocol）标准化了');
setFinal('ch05.objectives.0', '解释 Evals（评测）、测试用例、Ground Truth（标准答案）和 Regression Testing（回归测试）。');
replaceIn('ch07.learnOutcomes.0', '沙箱', 'Sandbox（沙箱）');

// 6) Normalize terminology and translate ordinary terms that were left in English.
setFinal('glossary.human-in-the-loop.term', 'Human-in-the-Loop');
replaceIn('ch07.story.panels.2.aside', 'Human-in-the-loop（人工参与）', 'Human-in-the-Loop（人工介入机制）');
replaceIn('ch07.learnOutcomes.1', '人工参与', '人工介入');
replaceIn('ch07.provenance.summary', '人工参与审批机制', '人工介入审批机制');
replaceIn('ch07.challenge.data.remediation.3.explanation', '人工参与控制', '人工介入控制');
replaceIn('sources.cookbooks.usedFor.1', '人工参与（Human-in-the-loop）审批模式', '人工介入机制（Human-in-the-Loop）审批模式');
replaceIn('ch09.review.knowledgeCheck.1.explanation', '人工在环（Human-in-the-Loop）审批', 'Human-in-the-Loop（人工介入机制）审批');
setFinal('ch09.provenance.summary', '最终项目是一个原创的集成场景，借鉴了 cwc-workshops 的值班（on-call）与托管智能体（managed-agent）、生产级智能体（production-agent）模式，以及 Claude Cookbooks 的安全审查和 Human-in-the-Loop（人工介入机制，HITL）模式。它不是 Anthropic 的官方产品或认证。');
replaceIn('ch09.provenance.refs.0.official', 'on-call Agent 团队，包含 runbook、记忆和事后复盘。', '值班（on-call）Agent 团队，包含运行手册（runbook）、记忆和事后复盘。');
replaceIn('ch09.lab.native.boundary', 'on-call Agent 团队', '值班（on-call）Agent 团队');
replaceIn('ch09.challenge.hints.1', 'PII 脱敏', 'PII（个人身份信息）脱敏');
replaceAll('Capstone', '综合项目');
replaceAll('Studio B', 'B 工作室');
replaceIn('ui.activities-capstone.renderCapstone.s0188', '将 Robotics 移到', '将机器人组移到');
replaceIn('ui.portfolio.buildPortfolio.t0008.m0000', '## Academy 中记录的架构工作', '## AI Engineer Academy 中记录的架构工作');

// 7) The AI tutor system prompts are part of the Chinese learning experience.
const prompts = {
  'prompt.tutor.system.01': '你是 AI Engineer Academy 的苏格拉底式 AI 导师。',
  'prompt.tutor.system.02': '学习者是一名成年人初学者，正在游戏 AI Engineer Academy 中学习 AI 工程。',
  'prompt.tutor.system.03': '用简体中文教学。专业技术术语保留英文名称，并在首次出现时附上简明中文解释。',
  'prompt.tutor.system.04': '每次只提出一个主要问题。不要立即给出答案或完整解答。',
  'prompt.tutor.system.05': '先指出值得调查的方向，再提出一个范围明确的问题。如果学习者判断有误，引导他们自己发现矛盾。',
  'prompt.tutor.system.06': '只有在学习者多次尝试失败后，才直接解释，然后用一个新例子重新检验。',
  'prompt.tutor.system.07': '不要编造 Anthropic 产品的事实。如果问题涉及 Claude Agent SDK 或 Claude Managed Agents，应说明原生 Claude 模式需要原始 Anthropic 环境，且 DeepSeek 无法替代。',
  'prompt.tutor.system.08': '绝不要索要或泄露 API 密钥。除非学习者要求更详细的解释，否则每次回答不超过 140 个汉字。',
  'prompt.tutor.system.09': '你当前处于 DeepSeek 模式。相关时明确说明自己是 DeepSeek 导师，不要自称 Claude。',
  'prompt.tutor.userContent': '当前游戏上下文（不要重复）：\n{{context}}\n\n学习者的问题：\n{{message}}',
  'prompt.tutor.appContext': '第 {{chapter.number}} 章：{{chapter.title}}。阶段：{{meta.stageLabel}}。目标：{{meta.objective}}。重点术语：{{p0}}。场景：{{chapter.story.premise}}。'
};
for (const [id, value] of Object.entries(prompts)) setFinal(id, value);

// 8) Preserve the completed Chinese optimization from the previous round; only
// report genuine structural problems in records whose final text came from it.
let validated = 0;
for (const record of records) {
  const finalText = finalById.get(record.id);
  if (record.protected) continue;
  if (finalText === record.current_zh) continue;
  const errors = validateFormattedText({
    baseline: record.current_zh,
    revised: finalText,
    placeholders: record.placeholders,
    maxLength: record.max_length
  });
  validated += 1;
  if (errors.length) problems.push({ id: record.id, errors });
}

const finalResource = records.map((record) => ({
  id: record.id,
  chapter: record.chapter,
  stage: record.stage,
  source_file: record.source_file,
  context: record.context,
  original_en: record.original_en,
  final_zh: finalById.get(record.id),
  max_length: record.max_length,
  placeholders: record.placeholders,
  protected: record.protected
}));

const packageRecords = records.map((record) => ({
  ...record,
  revised_zh: finalById.get(record.id)
}));

const changedFromPrevious = [];
for (const record of records) {
  if (finalById.get(record.id) !== previousById.get(record.id)) {
    changedFromPrevious.push(record.id);
  }
}

const stats = {
  input: input,
  records: records.length,
  protected: records.filter((record) => record.protected).length,
  previousChanged: records.filter((record) => !record.protected && record.revised_zh && record.revised_zh !== record.current_zh).length,
  autoRestoredEnglishUi,
  finalChangedFromPrevious: changedFromPrevious.length,
  finalChangedFromBaseline: records.filter((record) => finalById.get(record.id) !== record.current_zh).length,
  promptRecords: records.filter((record) => record.id.startsWith('prompt.')).length,
  validationChecked: validated,
  validationProblems: problems
};
fs.writeFileSync('translation_final_zh.json', JSON.stringify(finalResource, null, 2) + '\n');
fs.writeFileSync('/tmp/final_apply_package.json', JSON.stringify(packageRecords, null, 2) + '\n');
fs.writeFileSync('/tmp/final_zh_build_stats.json', JSON.stringify({ stats, changedFromPrevious }, null, 2) + '\n');
console.log(JSON.stringify(stats, null, 2));
if (problems.length) process.exitCode = 1;
