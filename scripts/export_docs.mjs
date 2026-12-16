#!/usr/bin/env node
/**
 * Generates SOURCE_MAP.md and CURRICULUM.md from the same structured data the
 * game uses. Run: node scripts/export_docs.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ids = ['ch00', 'ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07', 'ch08', 'ch09'];
const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const chapters = ids.map((id) => read(`curriculum/chapters/${id}.json`));
const sourcesData = read('curriculum/sources.json');
const cards = read('curriculum/cards.json');
const glossary = read('curriculum/glossary.json');
const sourceMap = Object.fromEntries(sourcesData.sources.map((source) => [source.id, source]));

const sourceMapMd = `# 来源映射 — AI Engineer Academy

> **独立教育改编。** 本项目不是 Anthropic 官方培训产品，生成的说明不得被呈现为 Anthropic 撰写的课程材料。

本文件由 \`scripts/export_docs.mjs\` 根据 \`curriculum/sources.json\` 和 \`curriculum/chapters/*.json\` 生成。每一章都指向上游仓库中一个经过实际检查的真实文件。游戏自身的场景、名称、模型配置、数值示例和客户记录均为虚构教学材料。

## 上游仓库与许可证

${sourcesData.sources.map((s) => `- **${s.name}** (\`${s.repo}\`) — [${s.url}](${s.url}) — commit \`${s.commit || '未固定'}\` — **${s.license}** — 本地：\`${s.localPath || '无'}\`${s.licenseNote ? `\n  - 许可证说明：${s.licenseNote}` : ''}${s.boundary ? `\n  - 边界：${s.boundary}` : ''}`).join('\n')}

${sourcesData.adaptationStatement}

### 主要来源与补充来源

- \`cwc-workshops\` 是 Agent 构建模块、评测、模型选择、记忆/上下文、多 Agent 架构、工具/MCP 模式、部署和产品工作流方面的**主要工作坊来源**。其 README 说明这些工作坊材料不由 Anthropic 维护，也不接受贡献。
- \`courses\` 补充初学者 API 基础（第 00 章）以及工具使用/提示词评测课程。其许可证为 **CC-BY-NC-4.0**；请将本改编视为非商业性教育材料。
- \`agent-sdk-workshop\` 提供补充的 Agent 循环、工具、子 Agent 和记忆示例。其原语是 Claude Agent SDK 特有的，**不会**在 DeepSeek 上重新实现。
- \`claude-cookbooks\` 提供补充的编排器/工作者、安全审查和人工参与（human-in-the-loop）模式。原始安全审查 notebook 是一个 Managed Agents 工作流。
- \`agent_skills\`（Jane Street）提供苏格拉底式辅导方法：0–5 级技能、简短诊断、一次一个主问题、凭表现获得的进度，以及间隔复习。
- \`Game-Anything\` 提供轻量纯 ESM 游戏技术栈约定、本地服务理念、Game-Anything manifest/CLI 研究，以及 Playwright 验证方法。未复制任何 Game-Anything 游戏或美术资源。

## 逐章来源追溯

${chapters.map((c) => {
  const refs = c.provenance.refs.map((ref) => {
    const source = sourceMap[ref.source] || {};
    return `  - **${source.name || ref.source} — ${ref.officialTitle}**  
    路径：\`${ref.path}\`  
    原始来源：[GitHub](${ref.url})  
    使用要点：${ref.points.join('；')}  
    官方内容：${ref.official}  
    游戏改编：${ref.adaptation}  
    新增教学补充：${ref.supplement}`;
  }).join('\n');
  return `### ${c.number} · ${c.title}

- 机制：${c.mechanism}
- 客户（虚构）：${c.client}
- 摘要：${c.provenance.summary}
- 来源引用：
${refs}`;
}).join('\n\n')}

## 实验来源映射与原生边界

| 章 | 实验 / 参考路径 | 原生要求 | DeepSeek 边界 |
|---|---|---|---|
${chapters.map((c) => `| ${c.id} | \`${c.lab.reference.path}\` | ${c.lab.native.requires.join(', ').replace(/\|/g, '/')} | ${c.lab.native.boundary.replace(/\|/g, '/')} |`).join('\n')}

可运行的模拟实验位于 \`labs/chXX/simulate.py\`。它们是本地 Python 脚本，并明确标注 \`simulated: true\`。本应用不会执行原始 Anthropic 实验。原生 Claude 实验需要其自身的 Anthropic 环境；DeepSeek 绝不会被呈现为 Claude Agent SDK 或 Managed Agents 的替代品。

## Game-Anything 验证说明

本地 Game-Anything 检出已在 commit \`5583153eb942ab2e9d895acaa24a727dfe5f70c8\`（MIT）上检查过。本项目刻意保留自己的 Node 服务器，因为学习应用需要 \`/api/lab/run\`、\`/api/status\` 以及可选的 DeepSeek 导师代理。Game-Anything CLI 的 \`ga serve\` 和浏览器测试装置围绕一个冻结的 Game-Anything 游戏文件夹构建，不会挂载本应用的服务器 API。\`ga doctor\` 还会报告本地软件包、内置浏览器和宿主技能检查，而本环境并未安装这些内容（见 \`tests/evidence/ga-doctor.log\`）。因此我们使用真实的 Playwright/Chrome 浏览器测试套件，覆盖 Open Graph 风格的流程并保留证据文件，而不是声称 \`ga validate\` 已通过。

## 署名与许可证文件

上游许可证文本已复制到 \`licenses/\` 下。参见 \`THIRD_PARTY_NOTICES.md\` 以及游戏中的“来源”界面。本项目不使用真实的儿童信息；游戏中的每个学校、学生、家长、教职员工、模型、基准、价格、延迟和质量数字都是虚构教学数据，除非明确描述为官方来源。
`;

const curriculumMd = `# 课程 — AI Engineer Academy

**从学徒到 AI 工程师。** 这是一个本地漫画卡牌式工程模拟器，每章围绕六个必学阶段构建：剧情 → 学习 → 练习 → 挑战 → 实验 → 复盘。

## 概览

| # | 章节 | 机制 | 练习 → 挑战 | 主要技能 |
|---|---|---|---|---|
${chapters.map((c) => `| ${c.number} | ${c.title} | ${c.mechanism} | ${c.practice.type} → ${c.challenge.type} | ${c.skills.join(', ')} |`).join('\n')}

## 各章通用的学习闭环

1. **剧情** — 一个虚构客户、一次具体失败和一份任务简介。对话与插画在布局上分离；对话永远不会覆盖角色面部。
2. **学习** — 来自技术术语表的概念卡牌组、一个交互式演示、一组刻意设置的错误/正确对照，以及关键要点。术语保留英文，并可中英对照。
3. **练习** — 围绕剧情领域进行引导式练习，包含一道新题、明确的步骤、即时反馈、可重复尝试，以及四级渐进提示。
4. **挑战** — 一道采用不同场景和数据集的独立任务；学习者必须迁移运用概念。在数据允许的情况下，接受多种合理设计（例如卡牌组装中可选的会话记忆或邮件确认）。
5. **实验** — 一个真实的本地 Python 模拟，包含可编辑参数、实际 JSON 输出、预期结果、常见错误、验证标准、来源路径，以及一个标注为原生 Claude 的实验（需满足其自身要求）。
6. **复盘** — 基于本章证据的一次一题知识检查、技能图谱更新、盲点总结，以及间隔复习安排。

## 十个章节

${chapters.map((c) => `### ${c.number} · ${c.title} — ${c.subtitle}

**客户：** ${c.client}  
**机制：** ${c.mechanism} — ${c.mechanismBlurb}  
**练习：** ${c.practice.title} (\`${c.practice.type}\`)  
**挑战：** ${c.challenge.title} (\`${c.challenge.type}\`)  
**实验：** ${c.lab.title} — \`labs/${c.id}/simulate.py\`

**目标**
${c.objectives.map((o) => `- ${o}`).join('\n')}

**学习概念**
${c.learn.conceptIds.map((term) => `- \`${term}\``).join('\n')}

**来源摘要：** ${c.provenance.summary}

**复盘检查：** ${c.review.knowledgeCheck.length} 道题；反思提示：${c.review.reflectionPrompts.length} 道。
`).join('\n')}

## 技能与掌握度

游戏追踪 11 个技能族：LLM 基础、API/提示词工程、Agent 循环、模型选择、工具/MCP、上下文/记忆、评测、多 Agent 设计、安全、产品生命周期和系统集成。每个技能族从 0 级开始，最高可升至 5 级。

- 1 级需要学习或诊断证据。
- 2 级需要通过练习检查（≥70）。
- 3 级需要高分通过练习检查（≥80，最多使用一次提示），并通过挑战（≥70）。
- 4 级需要在不同阶段完成两项独立检查（零提示，≥80），其中至少一项是挑战或实验。
- 5 级需要在不同阶段完成三项独立检查（零提示，≥90），其中至少包含一次复盘和一次挑战/实验。
- 复盘失败（<60）会使等级降低一级，并安排提前复习。

仅凭一次多选题作答或一次使用提示的点击，永远不会获得掌握度。提示会被记录；使用提示会减少独立性证据。间隔复习根据复盘表现安排在 1、3 或 7 天后。

## 技术卡牌库

${cards.cards.length} 张卡牌，分为 ${cards.categories.length} 个类别：${cards.categories.map((c) => c.label).join('、')}。每张卡牌包含名称、中文标签、插画/图标、技术定义、功能、输入、输出、局限、成本 / 复杂度，以及使用示例。

## 术语表与语言规则

游戏在 \`curriculum/glossary.json\` 中收录了 ${glossary.terms.length} 个技术术语。界面与普通控件使用中文（例如 \`开始\`、\`继续学习\`、\`练习\`、\`挑战\`、\`实验\`、\`复盘\`、\`运行\`、\`下一步\`、\`返回\`、\`提交\`、\`提示\`）。技术术语保留英文，并可中英对照；教学说明以中文为主，同时保留英文技术术语。

## 数据驱动结构

- 章节内容：\`curriculum/chapters/chXX.json\`（实际文件位于 \`curriculum/chapters/\`）。
- 卡牌、术语表、诊断、教程、来源：\`curriculum/*.json\`。
- 模拟实验：\`labs/chXX/simulate.py\`，登记在 \`labs/manifest.json\`。
- 设置与进度逻辑：\`public/js/progress.js\`（纯规则）、\`public/js/app.js\`（本地持久化）。
- 原生 Claude 与 DeepSeek 的边界：章节实验元数据以及 \`server/server.mjs\`。
`;

fs.writeFileSync(path.join(ROOT, 'SOURCE_MAP.md'), sourceMapMd);
fs.writeFileSync(path.join(ROOT, 'CURRICULUM.md'), curriculumMd);
console.log('Wrote SOURCE_MAP.md and CURRICULUM.md');
