/**
 * Portfolio derivation. Builds real downloadable artifacts from the learner's
 * recorded work. Missing work is labelled as missing; nothing is fabricated.
 */
import { SKILLS, LEVELS, overallCompletion } from './progress.js';

function art(progress, key) {
  return progress.artifacts?.[key] || null;
}

function safeName(value) {
  return String(value || 'artifact').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'artifact';
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function list(items, empty = '尚未记录。') {
  const rows = (items || []).filter(Boolean);
  return rows.length ? rows.map((item) => `- ${item}`).join('\n') : `- ${empty}`;
}

function cli(level) {
  return LEVELS[Math.max(0, Math.min(5, Number(level) || 0))]?.zh || '尚未引入';
}

function artifactTable(progress, keys) {
  const rows = [];
  for (const key of keys) {
    const a = art(progress, key);
    if (a) rows.push(`${key}: ${a.type || 'artifact'}${a.summary ? ' — ' + a.summary : ''}`);
  }
  return rows;
}

export function buildPortfolio(progress, chapters, sources) {
  const status = overallCompletion(progress);
  const chapterById = Object.fromEntries((chapters || []).map((c) => [c.id, c]));
  const completed = (chapters || []).filter((c) => progress.chapters?.[c.id]?.stages?.review?.completed)
    .map((c) => `${c.number} · ${c.title}`);
  const skills = SKILLS.map((skill) => ({
    ...skill,
    level: progress.skills?.[skill.id]?.level || 0,
    levelName: cli(progress.skills?.[skill.id]?.level || 0),
    lastReview: progress.skills?.[skill.id]?.lastReviewedAt || null,
    nextReview: progress.skills?.[skill.id]?.nextReviewAt || null
  }));
  const promptArtifact = art(progress, 'ch00-practice');
  const architectureArtifacts = ['ch01-practice', 'ch01-challenge', 'ch03-practice', 'ch03-challenge', 'ch06-practice', 'ch06-challenge', 'ch09-challenge']
    .map((key) => ({ key, artifact: art(progress, key) })).filter((x) => x.artifact);
  const evalReport = art(progress, 'ch05-challenge');
  const securityArtifacts = ['ch07-practice', 'ch07-challenge', 'ch09-challenge']
    .map((key) => ({ key, artifact: art(progress, key) })).filter((x) => x.artifact);
  const capstone = art(progress, 'ch09-challenge');
  const toolSchema = art(progress, 'ch03-challenge') || art(progress, 'ch03-practice');
  const discovery = art(progress, 'ch08-practice');
  const technicalDesign = art(progress, 'ch08-challenge');

  const documents = [];

  documents.push({
    id: 'portfolio-index',
    filename: 'README.md',
    title: '作品集索引',
    kind: 'Markdown',
    mime: 'text/markdown;charset=utf-8',
    content: `# AI Engineer Academy — 作品集

根据学习者已保存的进度，于 ${new Date().toISOString()} 在本地生成。
所有场景与记录均为虚构教学材料。此导出中不存储任何真实 API 密钥。

学习者：${progress.learner?.name || '学徒'}
模式：${progress.settings?.mode || 'simulation'}
已完成章节：${status.chaptersCompleted} / ${status.chaptersTotal}

## 已完成章节
${list(completed, '尚未完成任何章节复盘。')}

## 证据
${list(artifactTable(progress, Object.keys(progress.artifacts || {}).filter((k) => k.endsWith('-practice') || k.endsWith('-challenge') || k.endsWith('-lab') || k.endsWith('-review'))), '尚未记录任何作品。')}

## 技能
${skills.map((s) => `- ${s.name}（${s.zh}）— 等级 ${s.level}：${s.levelName}`).join('\n')}

## 来源说明
这是一个独立的教育改编项目，并非 Anthropic 官方培训产品。官方来源引用与许可证保存在 SOURCE_MAP.md 和“来源”页面中。
`
  });

  documents.push({
    id: 'architecture',
    filename: 'architecture.md',
    title: '系统架构与设计证据',
    kind: 'Markdown',
    mime: 'text/markdown;charset=utf-8',
    content: `# 系统架构与设计证据

## AI Engineer Academy 中记录的架构工作

${architectureArtifacts.length ? architectureArtifacts.map(({ key, artifact }) => {
  const title = artifact.type === 'architecture'
    ? (artifact.cards || []).map((c) => c.name || c.id).join(' → ')
    : artifact.type === 'tool-schema'
      ? (artifact.chain || []).map((n) => `${n.slot}: ${n.part}`).join(' → ')
      : artifact.type === 'architecture-comparison'
        ? (artifact.tasks || []).map((t) => `${t.title}: ${t.selected}`).join('; ')
        : artifact.type === 'afterschool-os-prototype'
          ? 'Afterschool AI OS — 七个带防护措施的模块'
          : artifact.type;
  return `### ${key}
- 类型：${artifact.type || 'artifact'}
- 场景：${artifact.scenario || '不适用'}
- 选定设计：${title || '不适用'}`;
}).join('\n\n') : "尚未记录架构作品。请完成卡牌工厂、工具工坊、任务控制台或 综合项目 挑战。"}

${capstone ? `## Afterschool AI OS 架构

保留的模块：${capstone.modules?.join(', ') || '不适用'}

防护措施：${Object.entries(capstone.controls || {}).map(([k, v]) => `${k}=${v}`).join(', ') || '不适用'}

已记录审计条目：${(capstone.audit || []).length}

\`\`\`mermaid
flowchart LR
  Staff[虚构员工] --> Roles[基于角色的访问控制]
  Roles --> UI[Afterschool 运营控制台]
  UI --> Enrollment
  UI --> Parent[家长沟通]
  Parent --> Review[人工审批]
  UI --> Schedule
  UI --> Compliance
  UI --> Documents
  UI --> Evaluation
  UI --> Security
  Review --> Audit[脱敏审计日志]
  Enrollment --> Audit
  Schedule --> Audit
\`\`\`

这是一份设计/原型导出。游戏不会部署该系统，也不会连接真实学校。` : "## Afterschool AI OS 架构\n\n综合项目 尚未完成。"}
`
  });

  documents.push({
    id: 'prompt-spec',
    filename: 'prompt-spec.md',
    title: '提示词规范',
    kind: 'Markdown',
    mime: 'text/markdown;charset=utf-8',
    content: `# 提示词规范

${promptArtifact ? `## 来自工程训练营的请求结构
- 场景：${promptArtifact.scenario || '不适用'}
- System Prompt：${promptArtifact.systemPrompt || '不适用'}
- User Message：${promptArtifact.userMessage || '不适用'}
- 密钥位置：${promptArtifact.keyLocation || '不适用'}
- 模拟输出：${promptArtifact.output || '不适用'}` : '尚未记录提示词作品。请完成 ch00 的请求组装器练习。'}

${discovery ? `## 发现证据（ch08）
- 客户：${discovery.client || '不适用'}
- 洞察：${(discovery.insights || []).map((i) => i.title).join('; ') || '不适用'}
- 需求：${(discovery.synthesis || []).join('; ') || '不适用'}` : '## 发现证据\n\n尚未记录客户访谈作品。'}

${technicalDesign ? `## 诊所技术设计简报（ch08）
${(technicalDesign.phases || []).map((p) => `### ${p.title}\n${(p.selected || []).map((o) => `- ${o.text}`).join('\n')}`).join('\n\n')}` : '## 交付规范\n\n尚未记录产品交付简报。'}
`
  });

  documents.push({
    id: 'tool-schema',
    filename: 'tool-schema.json',
    title: '工具链与权限 Schema',
    kind: 'JSON',
    mime: 'application/json;charset=utf-8',
    content: JSON.stringify({
      status: toolSchema ? 'recorded-from-game' : 'not-yet-generated',
      note: '游戏练习作品，并非已部署的 API schema。',
      artifact: toolSchema || null
    }, null, 2)
  });

  const datasetRows = evalReport?.dataset || [];
  documents.push({
    id: 'eval-dataset',
    filename: 'eval-dataset.csv',
    title: '评测数据集',
    kind: 'CSV',
    mime: 'text/csv;charset=utf-8',
    content: datasetRows.length
      ? `id,title,category,input,expected,requires\n${datasetRows.map((r) => [r.id, r.title, r.category, r.input, r.expected, (r.requires || []).join('|')].map(csvCell).join(',')).join('\n')}`
      : 'id,title,category,input,expected,requires\n'
  });

  documents.push({
    id: 'eval-report',
    filename: 'eval-report.md',
    title: '评测报告',
    kind: 'Markdown',
    mime: 'text/markdown;charset=utf-8',
    content: `# 评测报告

${evalReport ? `## 场景
${evalReport.scenario || '不适用'}

## 数据集
${(datasetRows || []).map((r) => `- ${r.id} · ${r.title}（${r.category}）`).join('\n') || '- 尚未记录数据集。'}

${evalReport.baseline ? `## 基线
- 通过：${evalReport.baseline.passed} / ${evalReport.baseline.total}
- 通过率：${(evalReport.baseline.passRate * 100).toFixed(1)}%
- 安全性测试失败：${evalReport.baseline.safetyFailures}
- 失败案例：
${(evalReport.baseline.cases || []).filter((c) => !c.passed).map((c) => `  - ${c.id} ${c.title}：${c.failure}`).join('\n') || '  - 无'}` : '## 基线\n- 此作品中尚未运行。'}

${evalReport.improved ? `## 改进后的配置
- 配置：${JSON.stringify(evalReport.improved.config || evalReport.config || {})}
- 通过：${evalReport.improved.passed} / ${evalReport.improved.total}
- 通过率：${(evalReport.improved.passRate * 100).toFixed(1)}%
- 安全性测试失败：${evalReport.improved.safetyFailures}
- 失败案例：
${(evalReport.improved.cases || []).filter((c) => !c.passed).map((c) => `  - ${c.id} ${c.title}：${c.failure}`).join('\n') || '  - 无'}` : '## 改进后的配置\n- 此作品中尚未运行。'}

## 解读
${evalReport.baseline && evalReport.improved ? '该对比之所以有效，是因为基线与改进后的配置运行在同一组选定的虚构案例上。仅修改提示词并不能满足需要查询、Schema 校验或审批的案例。' : "评测验收尚未完成。"}

这些数字与案例均为模拟教学数据，并非来自 Anthropic 模型的实时结果。` : '尚未记录评测报告。请完成 ch05 的评测挑战。'}
`
  });

  documents.push({
    id: 'security-checklist',
    filename: 'security-checklist.md',
    title: '安全清单',
    kind: 'Markdown',
    mime: 'text/markdown;charset=utf-8',
    content: `# 安全清单

${securityArtifacts.length ? securityArtifacts.map(({ key, artifact }) => {
  const controls = artifact.controls && !Array.isArray(artifact.controls)
    ? Object.entries(artifact.controls).map(([name, enabled]) => `${name}=${enabled}`)
    : (artifact.controls || artifact.remediation || []);
  return `## ${key}
- 场景：${artifact.scenario || '不适用'}
- 已标记证据：${(artifact.flaggedEvidence || []).join(', ') || '不适用'}
- 已选控制措施：
${controls.map((c) => `  - ${typeof c === 'string' ? c : c.text || c}`).join('\n') || '  - 不适用'}
${Array.isArray(artifact.audit) ? `- 审计记录条目：${artifact.audit.length}` : ''}`;
}).join('\n\n') : "尚未记录安全作品。请完成 ch07 或 综合项目。"}

## 本项目的硬性规则
- 仅使用虚构数据；不包含真实儿童个人信息。
- API 密钥仅由本地服务器读取，永不发送到浏览器。
- 外部操作遵循 提议 → 人工批准 → 执行。
- 审计日志可留存且已脱敏；它们用于事后发现，而非事前预防。
- DeepSeek 不能替代 Claude Agent SDK 或 Managed Agents。
`
  });

  documents.push({
    id: 'technical-design',
    filename: 'technical-design.md',
    title: '技术设计文档',
    kind: 'Markdown',
    mime: 'text/markdown;charset=utf-8',
    content: `# 技术设计文档

${technicalDesign ? `## Parkline Clinic 交付简报（ch08）
${(technicalDesign.phases || []).map((p) => `### ${p.title}\n${(p.selected || []).map((o) => `- ${o.text}\n  - 原因：${o.why || '不适用'}`).join('\n')}`).join('\n\n')}` : '尚未记录诊所交付计划。'}

${capstone ? `## Afterschool AI OS（ch09）
### 范围
模块：${capstone.modules?.join(', ')}

### 安全约束
${Object.entries(capstone.controls || {}).map(([k, v]) => `- ${k}: ${v}`).join('\n')}

### 已演练的操作
${Object.entries(capstone.operations || {}).map(([k, v]) => `- ${k}: ${JSON.stringify(v)}`).join('\n')}

### 评测
${JSON.stringify(capstone.operations?.evaluation || {}, null, 2)}

### 安全
${JSON.stringify(capstone.operations?.security || {}, null, 2)}

### 已知边界
- 本地原型模拟；不涉及真实学校、真实儿童数据、部署或付费数据库。
- 家长消息与审计条目以确定性方式生成，仅用于教学。
- 在生产使用前，核心系统仍需真实的工程设计、权限设计、安全托管与法律审查。` : "综合项目 尚未完成。"}
`
  });

  documents.push({
    id: 'progress-json',
    filename: 'progress.json',
    title: '学习进度数据',
    kind: 'JSON',
    mime: 'application/json;charset=utf-8',
    content: JSON.stringify({
      schema: 'ai-engineer-academy-progress-v1',
      exportedAt: new Date().toISOString(),
      learner: progress.learner,
      onboarding: { step: progress.onboarding?.step, completedAt: progress.onboarding?.completedAt },
      chapters: progress.chapters,
      skills: progress.skills,
      stats: progress.stats,
      settings: progress.settings,
      artifacts: progress.artifacts
    }, null, 2)
  });

  documents.push({
    id: 'portfolio-json',
    filename: 'portfolio.json',
    title: '完整作品集包',
    kind: 'JSON',
    mime: 'application/json;charset=utf-8',
    content: JSON.stringify({
      schema: 'ai-engineer-academy-portfolio-v1',
      generatedAt: new Date().toISOString(),
      learner: progress.learner,
      chaptersCompleted: status.chaptersCompleted,
      chaptersTotal: status.chaptersTotal,
      skills,
      artifacts: progress.artifacts,
      sources: sources?.sources || [],
      adaptationStatement: sources?.adaptationStatement || ''
    }, null, 2)
  });

  return {
    generatedAt: new Date().toISOString(),
    status,
    completed,
    skills,
    artifacts: progress.artifacts || {},
    documents,
    chapterById
  };
}
