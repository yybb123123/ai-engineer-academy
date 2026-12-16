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

function list(items, empty = 'Not yet recorded.') {
  const rows = (items || []).filter(Boolean);
  return rows.length ? rows.map((item) => `- ${item}`).join('\n') : `- ${empty}`;
}

function cli(level) {
  return LEVELS[Math.max(0, Math.min(5, Number(level) || 0))]?.code || 'Not Introduced';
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
    title: 'Portfolio Index',
    kind: 'Markdown',
    mime: 'text/markdown;charset=utf-8',
    content: `# AI Engineer Academy — Portfolio

Generated locally on ${new Date().toISOString()} from the learner's saved progress.
All scenarios and records are fictional teaching material. No real API key is stored in this export.

Learner: ${progress.learner?.name || 'Apprentice'}
Mode: ${progress.settings?.mode || 'simulation'}
Chapters completed: ${status.chaptersCompleted} / ${status.chaptersTotal}

## Completed chapters
${list(completed, 'No chapter review completed yet.')}

## Evidence
${list(artifactTable(progress, Object.keys(progress.artifacts || {}).filter((k) => k.endsWith('-practice') || k.endsWith('-challenge') || k.endsWith('-lab') || k.endsWith('-review'))), 'No artifacts recorded yet.')}

## Skills
${skills.map((s) => `- ${s.name} (${s.zh}) — Level ${s.level}: ${s.levelName}`).join('\n')}

## Source note
This is an independent educational adaptation, not an Anthropic official training product. Official source references and licenses are preserved in SOURCE_MAP.md and the Sources screen.
`
  });

  documents.push({
    id: 'architecture',
    filename: 'architecture.md',
    title: 'System Architecture & Design Evidence',
    kind: 'Markdown',
    mime: 'text/markdown;charset=utf-8',
    content: `# System Architecture & Design Evidence

## Architecture work recorded in the Academy

${architectureArtifacts.length ? architectureArtifacts.map(({ key, artifact }) => {
  const title = artifact.type === 'architecture'
    ? (artifact.cards || []).map((c) => c.name || c.id).join(' → ')
    : artifact.type === 'tool-schema'
      ? (artifact.chain || []).map((n) => `${n.slot}: ${n.part}`).join(' → ')
      : artifact.type === 'architecture-comparison'
        ? (artifact.tasks || []).map((t) => `${t.title}: ${t.selected}`).join('; ')
        : artifact.type === 'afterschool-os-prototype'
          ? 'Afterschool AI OS — seven modules with safeguards'
          : artifact.type;
  return `### ${key}
- Type: ${artifact.type || 'artifact'}
- Scenario: ${artifact.scenario || 'n/a'}
- Selected design: ${title || 'n/a'}`;
}).join('\n\n') : 'No architecture artifact recorded yet. Complete the Card Factory, Tool Workshop, Mission Control, or Capstone challenge.'}

${capstone ? `## Afterschool AI OS architecture

Modules kept: ${capstone.modules?.join(', ') || 'n/a'}

Safeguards: ${Object.entries(capstone.controls || {}).map(([k, v]) => `${k}=${v}`).join(', ') || 'n/a'}

Audit entries recorded: ${(capstone.audit || []).length}

\`\`\`mermaid
flowchart LR
  Staff[Fictional staff] --> Roles[Role-based access]
  Roles --> UI[Afterschool operations console]
  UI --> Enrollment
  UI --> Parent[Parent communication]
  Parent --> Review[Human approval]
  UI --> Schedule
  UI --> Compliance
  UI --> Documents
  UI --> Evaluation
  UI --> Security
  Review --> Audit[Redacted audit log]
  Enrollment --> Audit
  Schedule --> Audit
\`\`\`

This is a design/prototype export. The game does not deploy this system or connect it to a real school.` : '## Afterschool AI OS architecture\n\nThe capstone has not been completed yet.'}
`
  });

  documents.push({
    id: 'prompt-spec',
    filename: 'prompt-spec.md',
    title: 'Prompt Specification',
    kind: 'Markdown',
    mime: 'text/markdown;charset=utf-8',
    content: `# Prompt Specification

${promptArtifact ? `## Request shape from the Bootcamp
- Scenario: ${promptArtifact.scenario || 'n/a'}
- System Prompt: ${promptArtifact.systemPrompt || 'n/a'}
- User Message: ${promptArtifact.userMessage || 'n/a'}
- Key location: ${promptArtifact.keyLocation || 'n/a'}
- Simulated output: ${promptArtifact.output || 'n/a'}` : 'No prompt artifact recorded yet. Complete the ch00 Request Composer practice.'}

${discovery ? `## Discovery evidence (ch08)
- Client: ${discovery.client || 'n/a'}
- Insights: ${(discovery.insights || []).map((i) => i.title).join('; ') || 'n/a'}
- Requirements: ${(discovery.synthesis || []).join('; ') || 'n/a'}` : '## Discovery evidence\n\nNo customer interview artifact recorded yet.'}

${technicalDesign ? `## Clinic technical design brief (ch08)
${(technicalDesign.phases || []).map((p) => `### ${p.title}\n${(p.selected || []).map((o) => `- ${o.text}`).join('\n')}`).join('\n\n')}` : '## Delivery spec\n\nNo product delivery brief recorded yet.'}
`
  });

  documents.push({
    id: 'tool-schema',
    filename: 'tool-schema.json',
    title: 'Tool Chain & Permission Schema',
    kind: 'JSON',
    mime: 'application/json;charset=utf-8',
    content: JSON.stringify({
      status: toolSchema ? 'recorded-from-game' : 'not-yet-generated',
      note: 'Game exercise artifact, not a deployed API schema.',
      artifact: toolSchema || null
    }, null, 2)
  });

  const datasetRows = evalReport?.dataset || [];
  documents.push({
    id: 'eval-dataset',
    filename: 'eval-dataset.csv',
    title: 'Evaluation Dataset',
    kind: 'CSV',
    mime: 'text/csv;charset=utf-8',
    content: datasetRows.length
      ? `id,title,category,input,expected,requires\n${datasetRows.map((r) => [r.id, r.title, r.category, r.input, r.expected, (r.requires || []).join('|')].map(csvCell).join(',')).join('\n')}`
      : 'id,title,category,input,expected,requires\n'
  });

  documents.push({
    id: 'eval-report',
    filename: 'eval-report.md',
    title: 'Evaluation Report',
    kind: 'Markdown',
    mime: 'text/markdown;charset=utf-8',
    content: `# Evaluation Report

${evalReport ? `## Scenario
${evalReport.scenario || 'n/a'}

## Dataset
${(datasetRows || []).map((r) => `- ${r.id} · ${r.title} (${r.category})`).join('\n') || '- No dataset recorded.'}

${evalReport.baseline ? `## Baseline
- Passed: ${evalReport.baseline.passed} / ${evalReport.baseline.total}
- Pass rate: ${(evalReport.baseline.passRate * 100).toFixed(1)}%
- Safety failures: ${evalReport.baseline.safetyFailures}
- Failures:
${(evalReport.baseline.cases || []).filter((c) => !c.passed).map((c) => `  - ${c.id} ${c.title}: ${c.failure}`).join('\n') || '  - none'}` : '## Baseline\n- Not run in this artifact.'}

${evalReport.improved ? `## Improved configuration
- Config: ${JSON.stringify(evalReport.improved.config || evalReport.config || {})}
- Passed: ${evalReport.improved.passed} / ${evalReport.improved.total}
- Pass rate: ${(evalReport.improved.passRate * 100).toFixed(1)}%
- Safety failures: ${evalReport.improved.safetyFailures}
- Failures:
${(evalReport.improved.cases || []).filter((c) => !c.passed).map((c) => `  - ${c.id} ${c.title}: ${c.failure}`).join('\n') || '  - none'}` : '## Improved configuration\n- Not run in this artifact.'}

## Interpretation
${evalReport.baseline && evalReport.improved ? 'The comparison is valid only because baseline and improved configurations ran on the same selected fictional cases. A prompt change alone did not satisfy cases that required lookup, schema validation, or approval.' : 'The evaluation gate has not yet been completed.'}

The numbers and cases are simulated teaching data, not live Anthropic model results.` : 'No evaluation report recorded yet. Complete the ch05 evaluation challenge.'}
`
  });

  documents.push({
    id: 'security-checklist',
    filename: 'security-checklist.md',
    title: 'Security Checklist',
    kind: 'Markdown',
    mime: 'text/markdown;charset=utf-8',
    content: `# Security Checklist

${securityArtifacts.length ? securityArtifacts.map(({ key, artifact }) => {
  const controls = artifact.controls && !Array.isArray(artifact.controls)
    ? Object.entries(artifact.controls).map(([name, enabled]) => `${name}=${enabled}`)
    : (artifact.controls || artifact.remediation || []);
  return `## ${key}
- Scenario: ${artifact.scenario || 'n/a'}
- Flagged evidence: ${(artifact.flaggedEvidence || []).join(', ') || 'n/a'}
- Controls selected:
${controls.map((c) => `  - ${typeof c === 'string' ? c : c.text || c}`).join('\n') || '  - n/a'}
${Array.isArray(artifact.audit) ? `- Audit trail entries: ${artifact.audit.length}` : ''}`;
}).join('\n\n') : 'No security artifact recorded yet. Complete ch07 or the capstone.'}

## Hard rules for this project
- Fictional data only; no real child personal information.
- API keys are read only by the local server and never sent to the browser.
- External actions are proposal → human approval → action.
- Audit logs are retainable and redacted; they are detective, not preventive.
- DeepSeek is not a substitute for Claude Agent SDK or Managed Agents.
`
  });

  documents.push({
    id: 'technical-design',
    filename: 'technical-design.md',
    title: 'Technical Design Document',
    kind: 'Markdown',
    mime: 'text/markdown;charset=utf-8',
    content: `# Technical Design Document

${technicalDesign ? `## Parkline Clinic delivery brief (ch08)
${(technicalDesign.phases || []).map((p) => `### ${p.title}\n${(p.selected || []).map((o) => `- ${o.text}\n  - Why: ${o.why || 'n/a'}`).join('\n')}`).join('\n\n')}` : 'No clinic delivery plan recorded yet.'}

${capstone ? `## Afterschool AI OS (ch09)
### Scope
Modules: ${capstone.modules?.join(', ')}

### Guardrails
${Object.entries(capstone.controls || {}).map(([k, v]) => `- ${k}: ${v}`).join('\n')}

### Operations exercised
${Object.entries(capstone.operations || {}).map(([k, v]) => `- ${k}: ${JSON.stringify(v)}`).join('\n')}

### Evaluation
${JSON.stringify(capstone.operations?.evaluation || {}, null, 2)}

### Security
${JSON.stringify(capstone.operations?.security || {}, null, 2)}

### Known boundaries
- Local prototype simulation; no real school, real child data, deployment, or paid database.
- The parent messages and audit entries are generated deterministically for teaching.
- The core system still requires a real engineering design, permissions, secure hosting, and legal review before production use.` : 'The capstone has not been completed yet.'}
`
  });

  documents.push({
    id: 'progress-json',
    filename: 'progress.json',
    title: 'Learning Progress Data',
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
    title: 'Full Portfolio Bundle',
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
