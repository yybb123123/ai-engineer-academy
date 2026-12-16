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

const sourceMapMd = `# Source Map — AI Engineer Academy

> **Independent educational adaptation.** This project is not an official Anthropic training product, and the generated descriptions must not be presented as Anthropic-authored course material.

This file is generated from \`curriculum/sources.json\` and \`curriculum/chapters/*.json\` by \`scripts/export_docs.mjs\`. Every chapter points to a real inspected file in an upstream repository. The game's own scenarios, names, model profiles, numeric examples, and client records are fictional teaching material.

## Upstream repositories and licenses

${sourcesData.sources.map((s) => `- **${s.name}** (\`${s.repo}\`) — [${s.url}](${s.url}) — commit \`${s.commit || 'not pinned'}\` — **${s.license}** — local: \`${s.localPath || 'n/a'}\`${s.licenseNote ? `\n  - License note: ${s.licenseNote}` : ''}${s.boundary ? `\n  - Boundary: ${s.boundary}` : ''}`).join('\n')}

${sourcesData.adaptationStatement}

### What is primary and what is supplementary

- \`cwc-workshops\` is the **primary workshop source** for agent building blocks, evals, model selection, memory/context, multi-agent architecture, tool/MCP patterns, deployment, and the product workflow. Its README states the workshop materials are not maintained by Anthropic and do not accept contributions.
- \`courses\` supplements beginner API fundamentals (Chapter 00) and tool use / prompt evaluation lessons. Its license is **CC-BY-NC-4.0**; treat this adaptation as non-commercial educational material.
- \`agent-sdk-workshop\` supplies supplementary agent-loop, tool, subagent, and memory examples. Its primitives are Claude Agent SDK-specific and are **not** reimplemented on DeepSeek.
- \`claude-cookbooks\` supplies supplementary orchestrator/worker, security-review, and human-in-the-loop patterns. The original security-review notebook is a Managed Agents workflow.
- \`agent_skills\` (Jane Street) supplies the Socratic tutoring method: 0–5 skill levels, short diagnostics, one main question at a time, earned progress, and spaced review.
- \`Game-Anything\` supplies the lightweight plain-ESM game stack conventions, local-serve mindset, Game-Anything manifest/CLI study, and Playwright verification approach. No Game-Anything game or art asset was copied.

## Chapter-by-chapter traceability

${chapters.map((c) => {
  const refs = c.provenance.refs.map((ref) => {
    const source = sourceMap[ref.source] || {};
    return `  - **${source.name || ref.source} — ${ref.officialTitle}**  
    Path: \`${ref.path}\`  
    Original: [GitHub](${ref.url})  
    Used points: ${ref.points.join('; ')}  
    Official content: ${ref.official}  
    Game adaptation: ${ref.adaptation}  
    Added teaching supplement: ${ref.supplement}`;
  }).join('\n');
  return `### ${c.number} · ${c.title}

- Mechanism: ${c.mechanism}
- Client (fictional): ${c.client}
- Summary: ${c.provenance.summary}
- Source references:
${refs}`;
}).join('\n\n')}

## Laboratory source mapping and native boundaries

| Ch | Lab / reference path | Native requirement | DeepSeek boundary |
|---|---|---|---|
${chapters.map((c) => `| ${c.id} | \`${c.lab.reference.path}\` | ${c.lab.native.requires.join(', ').replace(/\|/g, '/')} | ${c.lab.native.boundary.replace(/\|/g, '/')} |`).join('\n')}

The runnable simulated labs are under \`labs/chXX/simulate.py\`. They are local Python scripts and are clearly labeled \`simulated: true\`. The original Anthropic experiments are not executed by this app. Native Claude experiments require their own Anthropic environment; DeepSeek is never presented as a replacement for Claude Agent SDK or Managed Agents.

## Game-Anything verification note

The local Game-Anything checkout was inspected at commit \`5583153eb942ab2e9d895acaa24a727dfe5f70c8\` (MIT). This project deliberately keeps its own Node server because the learning app needs \`/api/lab/run\`, \`/api/status\`, and the optional DeepSeek tutor proxy. The Game-Anything CLI's \`ga serve\` and browser harness are built around a frozen Game-Anything game folder and do not mount this app's server APIs. \`ga doctor\` also reports local package, bundled browser, and host-skill checks that are not installed here (see \`tests/evidence/ga-doctor.log\`). We therefore use a real Playwright/Chrome browser suite with Open Graph-style flow coverage and evidence files, not a claim that \`ga validate\` passed.

## Attribution and license files

Upstream license texts are copied under \`licenses/\`. See \`THIRD_PARTY_NOTICES.md\` and the Sources screen in the game. This project does not use real children's information; every school, student, parent, staff member, model, benchmark, price, latency, and quality number in the game is fictional teaching data unless clearly described as an official source.
`;

const curriculumMd = `# Curriculum — AI Engineer Academy

**From Apprentice to AI Engineer.** This is a local, comic-card engineering simulator built around six mandatory stages per chapter: Story → Learn → Practice → Challenge → Lab → Review.

## At a glance

| # | Chapter | Mechanism | Practice → Challenge | Main skills |
|---|---|---|---|---|
${chapters.map((c) => `| ${c.number} | ${c.title} | ${c.mechanism} | ${c.practice.type} → ${c.challenge.type} | ${c.skills.join(', ')} |`).join('\n')}

## Learning loop used in every chapter

1. **Story** — a fictional client, a concrete failure, and a mission brief. Dialogue and illustration are separated in layout; dialogue never overlays a face.
2. **Learn** — a concept-card deck from the Technical Glossary, one interactive demonstration, a deliberately wrong/right comparison, and key takeaways. Terms are explained in English with Chinese support.
3. **Practice** — guided work on the story's domain with a new exercise, explicit steps, immediate feedback, repeat attempts, and four progressive hints.
4. **Challenge** — an independent task with a different scenario and data set; the player must transfer the concept. Multiple reasonable designs are accepted where the data permits (for example optional session memory or email confirmation in card assembly).
5. **Lab** — a real local Python simulation with editable parameters, actual JSON output, expected results, common errors, validation criteria, source path, and a labeled Native Claude experiment with its own requirements.
6. **Review** — a one-question-at-a-time knowledge check from the chapter's evidence, a skill-map update, blind-spot summary, and spaced review scheduling.

## The ten chapters

${chapters.map((c) => `### ${c.number} · ${c.title} — ${c.subtitle}

**Client:** ${c.client}  
**Mechanism:** ${c.mechanism} — ${c.mechanismBlurb}  
**Practice:** ${c.practice.title} (\`${c.practice.type}\`)  
**Challenge:** ${c.challenge.title} (\`${c.challenge.type}\`)  
**Lab:** ${c.lab.title} — \`labs/${c.id}/simulate.py\`

**Objectives**
${c.objectives.map((o) => `- ${o}`).join('\n')}

**Learn concepts**
${c.learn.conceptIds.map((term) => `- \`${term}\``).join('\n')}

**Source summary:** ${c.provenance.summary}

**Review check:** ${c.review.knowledgeCheck.length} questions; reflection prompts: ${c.review.reflectionPrompts.length}.
`).join('\n')}

## Skills and mastery

The game tracks 11 skill families: LLM fundamentals, API/prompting, agent loops, model selection, tools/MCP, context/memory, evaluation, multi-agent design, security, product lifecycle, and systems integration. Each starts at Level 0 and can rise to Level 5.

- Level 1 is introduced by learning/diagnostic evidence.
- Level 2 needs a passing practice check (≥70).
- Level 3 needs a strong practice check (≥80, at most one hint) and a passing challenge (≥70).
- Level 4 needs two independent checks (zero hints, ≥80) in different stages, including a challenge or lab.
- Level 5 needs three independent checks (zero hints, ≥90) in different stages, including a review and a challenge/lab.
- A failed review (<60) lowers the level by one and schedules an earlier review.

One multiple-choice answer or one hint-assisted click never grants mastery. Hints are recorded; using them reduces the independence evidence. Spaced reviews are scheduled at 1, 3, or 7 days depending on review performance.

## Technical card library

${cards.cards.length} cards across ${cards.categories.length} categories: ${cards.categories.map((c) => c.label).join(', ')}. Every card includes a name, Chinese label, illustration/icon, technical definition, function, input, output, limitations, cost/complexity, and usage example.

## Glossary and language rules

${glossary.terms.length} technical terms live in \`curriculum/glossary.json\`. Ordinary interface controls are English (\`Start\`, \`Continue\`, \`Practice\`, \`Challenge\`, \`Lab\`, \`Review\`, \`Run\`, \`Next\`, \`Back\`, \`Submit\`, \`Hint\`). Technical terms first appear with English and Chinese support, and teaching explanations are mainly Chinese with English technical terms preserved.

## Data-driven structure

- Chapter content: \`curriculum/chapters/chXX.json\` (the actual files are in \`curriculum/chapters/\`).
- Cards, glossary, diagnostic, tutorial, sources: \`curriculum/*.json\`.
- Simulation labs: \`labs/chXX/simulate.py\`, registered in \`labs/manifest.json\`.
- Settings and progress logic: \`public/js/progress.js\` (pure rules), \`public/js/app.js\` (local persistence).
- Native Claude and DeepSeek boundaries: chapter lab metadata plus \`server/server.mjs\`.
`;

fs.writeFileSync(path.join(ROOT, 'SOURCE_MAP.md'), sourceMapMd);
fs.writeFileSync(path.join(ROOT, 'CURRICULUM.md'), curriculumMd);
console.log('Wrote SOURCE_MAP.md and CURRICULUM.md');
