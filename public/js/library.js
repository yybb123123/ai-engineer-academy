import { escapeHtml, qsa, downloadText, openModal } from './dom.js';
import { portrait, icon } from './art.js';
import {
  nextAction, overallCompletion, chapterUnlocked, stageCompleted, firstIncompleteStage,
  getDueReviews, SKILLS, LEVELS, ONBOARDING_STEPS
} from './progress.js';
import { STAGE_LABELS } from './mission-meta.js';
import { buildPortfolio } from './portfolio.js';

const STAGE_ORDER = ['story', 'learn', 'practice', 'challenge', 'lab', 'review'];

function levelBar(level) {
  const active = Math.max(0, Math.min(5, Number(level) || 0));
  return `<span class="level-dots" aria-label="Level ${active} of 5">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= active ? 'on' : ''}"></i>`).join('')}</span>`;
}

export function renderHomeView(view, ctx) {
  const { progress, chapters } = ctx;
  const next = nextAction(progress, chapters);
  const status = overallCompletion(progress);
  const due = getDueReviews(progress);
  const onboardingIndex = ONBOARDING_STEPS.findIndex((s) => s.id === progress.onboarding.step);
  const nextChapter = next.chapterId ? ctx.chaptersById[next.chapterId] : null;
  const nextStage = next.stage ? STAGE_LABELS[next.stage] : null;

  view.innerHTML = `<div class="home-view">
    <section class="home-hero">
      <div class="home-hero-copy">
        <div class="kicker">COHORT 00 · EDITORIAL ENGINEERING SIMULATOR</div>
        <h1>AI Engineer <em>Academy</em></h1>
        <p class="hero-subtitle">From Apprentice to AI Engineer</p>
        <p class="hero-claim">Ten issues. One fictional studio. Build working systems, debug the ones that fail, and learn to prove your choices with evidence.</p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-huge" href="${escapeHtml(next.route)}" data-testid="continue-learning">Continue Learning <span aria-hidden="true">→</span></a>
          <button class="btn btn-dark" type="button" data-home-how data-testid="home-how">How it works</button>
        </div>
        <p class="microcopy">Simulation-first. No API key, account, cloud, or paid database required.</p>
        <div class="hero-meta">
          <span><b>${status.chaptersCompleted} / ${status.chaptersTotal}</b> chapters complete</span>
          <span><b>${progress.stats.totalTasks || 0}</b> stage runs recorded</span>
          <span><b>${ctx.modeLabel()}</b></span>
        </div>
      </div>
      <aside class="home-cover" aria-label="Academy cover">
        <div class="cover-frame">
          <div class="cover-stamp">ISSUE 00</div>
          ${portrait('kilo', { accent: '#D9552F', label: 'Kilo, the Academy bench bot' })}
          <div class="cover-caption"><strong>Kilo</strong><span>Bench bot · Studio 03</span></div>
        </div>
        <div class="cover-side-note">
          <div class="section-kicker">NEXT SHIFT</div>
          <strong>${escapeHtml(nextChapter ? `${nextChapter.number} · ${nextChapter.title}` : 'Field Training')}</strong>
          <span>${escapeHtml(nextStage ? `Stage: ${nextStage}` : progress.onboarding.step === 'done' ? 'All chapters complete' : 'Onboarding')}</span>
          <p>Progress and evidence stay in this browser.</p>
        </div>
      </aside>
    </section>

    ${progress.onboarding.step !== 'done' ? `<section class="path-strip" aria-label="Onboarding path">
      <div class="section-head"><div><div class="kicker">FIRST DAY PATH</div><h2>You are not thrown in alone.</h2></div><span class="path-current">Step ${Math.max(1, onboardingIndex + 1)} / ${ONBOARDING_STEPS.length}</span></div>
      <ol class="onboarding-milestones">${ONBOARDING_STEPS.map((step, i) => `<li class="${i < onboardingIndex ? 'done' : i === onboardingIndex ? 'current' : ''}"><span>${i < onboardingIndex ? '✓' : String(i + 1).padStart(2, '0')}</span>${escapeHtml(step.label)}</li>`).join('')}</ol>
    </section>` : ''}

    ${due.length ? `<section class="due-reviews"><div class="section-head"><div><div class="kicker">SPACED REVIEW</div><h2>Due now</h2></div></div><div class="due-list">${due.map((skill) => `<a class="due-chip" href="#/chapter/${escapeHtml(skill.chapter)}/review">${escapeHtml(skill.name)} · ${escapeHtml(skill.zh)}</a>`).join('')}</div></section>` : ''}

    <section class="chapter-section">
      <div class="section-head">
        <div><div class="kicker">CHAPTER MAP</div><h2>The ten issues</h2></div>
        <span class="section-note">Story → Learn → Practice → Challenge → Lab → Review</span>
      </div>
      <div class="chapter-grid">${chapters.map((chapter) => {
        const unlocked = chapterUnlocked(progress, chapter.id);
        const complete = stageCompleted(progress, chapter.id, 'review');
        const inProgress = Object.values(progress.chapters?.[chapter.id]?.stages || {}).some((s) => s.completed);
        const target = firstIncompleteStage(progress, chapter.id) || 'review';
        const isNext = next.chapterId === chapter.id;
        const pips = STAGE_ORDER.map((stage) => {
          const done = stageCompleted(progress, chapter.id, stage);
          return `<i class="${done ? 'on' : ''}" title="${escapeHtml(STAGE_LABELS[stage])}${done ? ' complete' : ''}"></i>`;
        }).join('');
        const inside = `<div class="chapter-tile-top"><span class="chapter-number">${escapeHtml(chapter.number)}</span><span class="chapter-status ${complete ? 'done' : inProgress ? 'progress' : unlocked ? 'open' : 'locked'}">${complete ? 'COMPLETE' : inProgress ? 'IN PROGRESS' : unlocked ? 'OPEN' : 'LOCKED'}</span></div>
          <h3>${escapeHtml(chapter.title)}</h3>
          <p class="chapter-subtitle">${escapeHtml(chapter.subtitle)}</p>
          <div class="chapter-mechanism">${escapeHtml(chapter.mechanism)}</div>
          <div class="chapter-tile-bottom"><span class="chapter-pips" aria-label="Stage completion">${pips}</span><span class="chapter-minutes">${escapeHtml(chapter.minutes)} min · ${escapeHtml(chapter.difficulty)}</span></div>
          ${unlocked ? `<span class="chapter-open-label">${isNext && !complete ? 'Next shift' : complete ? 'Review' : 'Open'} →</span>` : `<span class="chapter-open-label">After ${escapeHtml(previousNumber(chapter.id))} review</span>`}`;
        return unlocked
          ? `<a class="chapter-tile ${complete ? 'is-complete' : ''} ${isNext ? 'is-next' : ''}" href="#/chapter/${escapeHtml(chapter.id)}/${escapeHtml(target)}" data-testid="chapter-tile-${escapeHtml(chapter.id)}"><div class="chapter-stripe" style="background:${escapeHtml(chapter.art.accent)}"></div>${inside}</a>`
          : `<div class="chapter-tile is-locked" data-testid="chapter-tile-${escapeHtml(chapter.id)}"><div class="chapter-stripe" style="background:#B8AD99"></div>${inside}</div>`;
      }).join('')}</div>
    </section>

    <section class="home-footer-note">
      <div class="kicker">THE POINT</div>
      <p>The goal is not a score. The goal is to build AI systems you can explain, evaluate, secure, and hand to a team.</p>
      <div class="action-row">
        <a class="btn btn-quiet" href="#/cards">Card Library</a>
        <a class="btn btn-quiet" href="#/glossary">Technical Glossary</a>
        <a class="btn btn-quiet" href="#/sources">Sources & Licenses</a>
      </div>
    </section>
  </div>`;

  view.querySelector('[data-home-how]').addEventListener('click', () => {
    openModal({
      title: 'How the Academy Works',
      wide: true,
      testId: 'how-modal',
      body: `<div class="modal-rich">
        <p class="lead-copy">Each chapter is a six-stage shift. You learn through a story, practice on guided work, transfer the idea to a new task, connect it to a real lab source, and then review with evidence.</p>
        <div class="loop-strip">${STAGE_ORDER.map((stage, i) => `<div class="loop-step"><span>${String(i + 1).padStart(2, '0')}</span><div><strong>${escapeHtml(STAGE_LABELS[stage])}</strong><small>${escapeHtml({ story: 'Client and problem', learn: 'Concepts and visual model', practice: 'Guided build', challenge: 'New transfer task', lab: 'Runnable local sim + native source', review: 'Skill update and spacing' }[stage])}</small></div></div>`).join('')}</div>
        <div class="modal-grid">
          <div><h3>Earn levels, don't collect clicks</h3><p>Skills use levels 0–5. Practice, an independent challenge, a lab, and later review all contribute evidence. Hints reduce independence evidence.</p></div>
          <div><h3>Local-first</h3><p>Progress is stored in this browser. The local server only reads a key from .env if you later opt into DeepSeek Mode. The page never receives key values.</p></div>
          <div><h3>Source-faithful</h3><p>Official Anthropic workshop references are named and linked. Every scenario, model number, cost, and school record is fictional teaching material.</p></div>
          <div><h3>No Claude illusion</h3><p>Simulation is labeled. Native Claude labs require Anthropic-specific features and are never claimed to run on DeepSeek.</p></div>
        </div>
      </div>`
    });
  });
}

function previousNumber(chapterId) {
  const index = Number(String(chapterId).replace('ch', ''));
  return String(Math.max(0, index - 1)).padStart(2, '0');
}

export function renderCardsView(view, ctx) {
  let category = 'all';
  view.innerHTML = `<div class="library-view">
    <header class="library-head"><div><div class="kicker">TECHNICAL CARD LIBRARY</div><h1>Cards are real design objects.</h1><p>Each card has a definition, function, input, output, limit, cost, and example. Mix them in the building chapters; check the complete card here before committing to a design.</p></div><span class="library-count">${ctx.cards.length} cards</span></header>
    <div class="filter-row" role="group" aria-label="Card categories">${[{ id: 'all', label: 'All Cards' }, ...ctx.cardCategories].map((cat) => `<button class="chip-button ${cat.id === category ? 'is-active' : ''}" type="button" data-card-filter="${escapeHtml(cat.id)}" data-testid="card-category-${escapeHtml(cat.id)}">${escapeHtml(cat.label)}</button>`).join('')}</div>
    <div class="card-library" data-card-library></div>
  </div>`;
  const host = view.querySelector('[data-card-library]');
  function paint() {
    const cards = category === 'all' ? ctx.cards : ctx.cards.filter((card) => card.category === category);
    host.innerHTML = cards.map((card) => `<article class="library-card category-${escapeHtml(card.category)}">
      <header class="library-card-head"><div class="card-art">${icon(card.icon, { size: 36 })}</div><div><div class="kicker">${escapeHtml(card.category)}</div><h2>${escapeHtml(card.name)}</h2><div class="card-zh">${escapeHtml(card.zh)}</div></div></header>
      <dl class="card-fields">
        <div><dt>Technical Definition</dt><dd>${escapeHtml(card.definition)}</dd></div>
        <div><dt>Function</dt><dd>${escapeHtml(card.function)}</dd></div>
        <div><dt>Input</dt><dd>${escapeHtml(card.input)}</dd></div>
        <div><dt>Output</dt><dd>${escapeHtml(card.output)}</dd></div>
        <div><dt>Limitations</dt><dd>${escapeHtml(card.limitations)}</dd></div>
        <div><dt>Cost / Complexity</dt><dd>${escapeHtml(card.cost)}</dd></div>
        <div><dt>Usage Example</dt><dd>${escapeHtml(card.example)}</dd></div>
      </dl>
    </article>`).join('');
  }
  view.querySelectorAll('[data-card-filter]').forEach((button) => button.addEventListener('click', () => {
    category = button.dataset.cardFilter;
    view.querySelectorAll('[data-card-filter]').forEach((b) => b.classList.toggle('is-active', b === button));
    paint();
  }));
  paint();
}

export function renderGlossaryView(view, ctx) {
  let query = '';
  view.innerHTML = `<div class="library-view">
    <header class="library-head"><div><div class="kicker">TECHNICAL GLOSSARY</div><h1>One term, one meaning.</h1><p>English technical terms with consistent Chinese explanations. Terms first appear in a chapter with a short definition; this is the full reference.</p></div><span class="library-count">${ctx.glossary.length} terms</span></header>
    <label class="search-field"><span class="sr-only">Search glossary</span><input type="search" placeholder="Search terms, Chinese, or definitions…" data-glossary-search data-testid="glossary-search" autocomplete="off"></label>
    <div class="glossary-grid" data-glossary-list></div>
  </div>`;
  const list = view.querySelector('[data-glossary-list]');
  function paint() {
    const lowered = query.trim().toLowerCase();
    const terms = ctx.glossary.filter((term) => !lowered || [term.term, term.zh, term.definition, term.example].join(' ').toLowerCase().includes(lowered));
    list.innerHTML = terms.length ? terms.map((term) => `<article class="glossary-card">
      <div class="glossary-head"><h2>${escapeHtml(term.term)}</h2><span>${escapeHtml(term.zh)}</span></div>
      <p>${escapeHtml(term.definition)}</p>
      <div class="glossary-example"><strong>Example</strong> ${escapeHtml(term.example)}</div>
      <div class="term-chapters">${(term.chapters || []).map((ch) => `<a class="term-link" href="#/chapter/${escapeHtml(ch)}/learn">${escapeHtml(ch.toUpperCase())}</a>`).join('')}</div>
    </article>`).join('') : `<div class="empty-state"><strong>No term matches that search.</strong><p>Try a shorter phrase or a Chinese translation.</p></div>`;
  }
  view.querySelector('[data-glossary-search]').addEventListener('input', (event) => {
    query = event.target.value;
    paint();
  });
  paint();
}

export function renderSourcesView(view, ctx) {
  const sources = ctx.sources.sources || [];
  view.innerHTML = `<div class="library-view">
    <header class="library-head"><div><div class="kicker">SOURCE FIDELITY</div><h1>Real sources. Honest boundaries.</h1><p>This is an independent educational adaptation, not an official Anthropic training product. Each official repository is named, linked, and licensed below.</p></div></header>
    <div class="callout-neutral source-statement">${escapeHtml(ctx.sources.adaptationStatement || '')}</div>
    <div class="source-grid">${sources.map((source) => `<article class="source-card">
      <div class="source-card-head"><div><div class="kicker">${escapeHtml(source.repo)}</div><h2>${escapeHtml(source.name)}</h2></div><span class="license-tag">${escapeHtml(source.license)}</span></div>
      <p>${escapeHtml(source.note || source.boundary || source.usedFor?.join(' · ') || '')}</p>
      <ul>${(source.usedFor || []).map((point) => `<li>${escapeHtml(point)}</li>`).join('')}</ul>
      <div class="source-meta"><code>${escapeHtml(source.commit ? source.commit.slice(0, 12) : 'local')}</code><span>${escapeHtml(source.localPath || '')}</span></div>
      <div class="action-row"><a class="btn btn-quiet btn-small" href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">Open repository</a>${source.commit ? `<a class="btn btn-quiet btn-small" href="${escapeHtml(source.url)}/tree/${escapeHtml(source.commit)}" target="_blank" rel="noopener noreferrer">Pinned tree</a>` : ''}</div>
    </article>`).join('')}</div>
    <section class="chapter-source-list">
      <div class="section-head"><div><div class="kicker">CHAPTER MAPPING</div><h2>Where each lesson came from</h2></div></div>
      <div class="source-mapping">${ctx.chapters.map((chapter) => `<article class="mapping-card"><div><span class="chapter-number small">${escapeHtml(chapter.number)}</span><h3>${escapeHtml(chapter.title)}</h3></div><p>${escapeHtml(chapter.provenance.summary || '')}</p><div class="mapping-links">${chapter.provenance.refs.map((ref) => `<a href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ref.officialTitle)} <span>↗</span></a>`).join('')}</div><button class="btn btn-quiet btn-small" type="button" data-open-chapter-source="${escapeHtml(chapter.id)}">Open chapter source notes</button></article>`).join('')}</div>
    </section>
  </div>`;
  view.querySelectorAll('[data-open-chapter-source]').forEach((button) => button.addEventListener('click', () => ctx.openSources(button.dataset.openChapterSource)));
}

export function renderPortfolioView(view, ctx) {
  const portfolio = buildPortfolio(ctx.progress, ctx.chapters, ctx.sources);
  view.innerHTML = `<div class="library-view portfolio-view">
    <header class="library-head"><div><div class="kicker">PROJECT PORTFOLIO</div><h1>Evidence you can take outside the game.</h1><p>These files are generated from your real recorded work. Empty or incomplete work is labeled; nothing is fabricated.</p></div><span class="library-count">${ctx.progress.artifacts ? Object.keys(ctx.progress.artifacts).length : 0} artifacts</span></header>
    <div class="portfolio-stats">
      <div><span>CHAPTERS COMPLETE</span><strong>${portfolio.status.chaptersCompleted} / ${portfolio.status.chaptersTotal}</strong></div>
      <div><span>SKILLS TRACKED</span><strong>${portfolio.skills.length}</strong></div>
      <div><span>EXPORT FILES</span><strong>${portfolio.documents.length + 1}</strong></div>
      <div><span>LOCAL MODE</span><strong>${escapeHtml(ctx.modeLabel())}</strong></div>
    </div>
    ${ctx.progress.onboarding.step !== 'done' ? `<div class="callout-warn">The portfolio is still growing. You can export now, but some artifacts will say “not yet generated”.</div>` : ''}
    <div class="portfolio-actions">
      <button class="btn btn-primary" type="button" data-download-portfolio data-testid="download-portfolio">Download Portfolio JSON</button>
      <button class="btn btn-dark" type="button" data-download-python data-testid="download-python-prototype">Download Python Prototype Simulation</button>
      <a class="btn btn-quiet" href="#/settings">Progress settings</a>
    </div>
    <div class="portfolio-doc-grid">${portfolio.documents.map((doc) => `<article class="portfolio-doc">
      <div class="portfolio-doc-head"><div><div class="kicker">${escapeHtml(doc.kind)}</div><h2>${escapeHtml(doc.title)}</h2><code>${escapeHtml(doc.filename)}</code></div><button class="btn btn-quiet btn-small" type="button" data-download-doc="${escapeHtml(doc.id)}" data-testid="download-doc-${escapeHtml(doc.id)}">Download</button></div>
      <details><summary>Preview</summary><pre class="code-block portfolio-preview">${escapeHtml(doc.content.slice(0, 6000))}${doc.content.length > 6000 ? '\n… [preview truncated; download for full file]' : ''}</pre></details>
    </article>`).join('')}</div>
    <section class="portfolio-artifact-list">
      <div class="section-head"><div><div class="kicker">RECORDED ARTIFACTS</div><h2>Working evidence</h2></div></div>
      ${Object.keys(ctx.progress.artifacts || {}).length ? `<div class="artifact-grid">${Object.entries(ctx.progress.artifacts).map(([key, artifact]) => `<article class="artifact-card"><div class="kicker">${escapeHtml(key)}</div><h3>${escapeHtml(artifact.type || 'artifact')}</h3><p>${escapeHtml(artifact.summary || 'Recorded from a completed stage.')}</p></article>`).join('')}</div>` : `<div class="empty-state"><strong>No artifacts yet.</strong><p>Complete a stage to create evidence. The capstone will add the Afterschool AI OS prototype record.</p></div>`}
    </section>
  </div>`;
  const byId = Object.fromEntries(portfolio.documents.map((doc) => [doc.id, doc]));
  view.querySelectorAll('[data-download-doc]').forEach((button) => button.addEventListener('click', () => {
    const doc = byId[button.dataset.downloadDoc];
    if (!doc) return;
    downloadText(doc.filename, doc.content, doc.mime || 'text/plain;charset=utf-8');
  }));
  view.querySelector('[data-download-portfolio]').addEventListener('click', () => {
    const doc = byId['portfolio-json'];
    if (doc) downloadText(doc.filename, doc.content, doc.mime);
  });
  view.querySelector('[data-download-python]').addEventListener('click', () => ctx.downloadPythonPrototype());
}

export function renderSettingsView(view, ctx) {
  const { status, progress } = ctx;
  const modes = status.modes || {};
  const missingProfile = !progress.learner.name ? 'Apprentice' : progress.learner.name;
  const skillRows = SKILLS.map((skill) => {
    const level = progress.skills[skill.id]?.level || 0;
    return `<div class="settings-skill-row"><div><strong>${escapeHtml(skill.name)}</strong><small>${escapeHtml(skill.zh)}</small></div>${levelBar(level)}<span>L${level} · ${escapeHtml(LEVELS[level].code)}</span></div>`;
  }).join('');
  view.innerHTML = `<div class="library-view settings-view">
    <header class="library-head"><div><div class="kicker">LOCAL SETTINGS</div><h1>Your studio, your data.</h1><p>Choose the run mode. Simulation Mode is always available. Your progress stays in this browser and never includes API key values.</p></div></header>
    <div class="settings-grid">
      <section class="settings-card">
        <div class="section-kicker">Run mode</div>
        <div class="mode-cards">
          ${modeCard('simulation', 'Simulation Mode', 'All core learning, labs, practice, challenges, and local tutor guidance run without any external AI API.', true, progress.settings.mode === 'simulation', 'SIMULATION')}
          ${modeCard('deepseek', 'DeepSeek Mode', 'Optional Socratic tutoring via the local server. You must opt in to each paid request. Not a replacement for Claude Agent SDK or Managed Agents.', Boolean(modes.deepseek), progress.settings.mode === 'deepseek', 'DEEPSEEK')}
          ${modeCard('native_claude', 'Native Claude Mode', 'Guidance for the original Anthropic experiments. This app never proxies Anthropic. Run those labs outside the game with your own environment.', true, progress.settings.mode === 'native_claude', 'NATIVE CLAUDE')}
        </div>
        <div class="callout-neutral compact">
          <strong>Server status:</strong> DeepSeek key configured: ${modes.deepseek ? 'yes' : 'no'}; Anthropic key configured (for your external native run): ${modes.nativeClaude ? 'yes' : 'no'}. Only booleans reach the page.
        </div>
        <div class="action-row"><button class="btn btn-quiet" type="button" data-refresh-status data-testid="refresh-status">Refresh server status</button></div>
        <details class="setup-help"><summary>How to enable DeepSeek Mode</summary><p>Copy <code>.env.example</code> to <code>.env</code> in the project folder, set <code>DEEPSEEK_API_KEY</code>, then restart the local server. Never paste a key into a source file or this page.</p><p>The tutor will label DeepSeek answers. Simulation Tutor stays available without a key.</p></details>
      </section>
      <section class="settings-card">
        <div class="section-kicker">Profile</div>
        <dl class="profile-list"><div><dt>Name</dt><dd>${escapeHtml(missingProfile)}</dd></div><div><dt>Coding experience</dt><dd>${escapeHtml(progress.learner.codingExperience || 'Not set')}</dd></div><div><dt>Goal</dt><dd>${escapeHtml(progress.learner.goal || 'Not set')}</dd></div></dl>
        <p class="microcopy">Profile data is local. It is never sent to the tutor or any API.</p>
      </section>
      <section class="settings-card settings-skills">
        <div class="section-kicker">Skill map</div>
        <div class="settings-skill-list">${skillRows}</div>
      </section>
      <section class="settings-card">
        <div class="section-kicker">Local data</div>
        <p>Progress is saved in <code>localStorage</code> under <code>aie-academy-progress-v1</code>. Export a backup before clearing browser data.</p>
        <div class="action-row">
          <button class="btn btn-dark" type="button" data-download-progress data-testid="download-progress">Download progress JSON</button>
          <button class="btn btn-danger" type="button" data-reset-progress data-testid="reset-progress">Reset local progress</button>
        </div>
        <p class="microcopy">Reset is irreversible and asks for confirmation. No API keys are stored in progress.</p>
      </section>
      <section class="settings-card">
        <div class="section-kicker">Boundaries</div>
        <ul class="boundary-list">
          <li>No local LLM. No Docker. No paid database. No cloud deployment.</li>
          <li>Simulation data is labeled; it is never shown as a real model result.</li>
          <li>Native Claude labs stay outside this app because Agent SDK and Managed Agents are not interchangeable with DeepSeek.</li>
          <li>No real children's data: the Afterschool AI OS uses fictional records only.</li>
        </ul>
      </section>
    </div>
  </div>`;
  view.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => {
    ctx.setMode(button.dataset.mode);
  }));
  view.querySelector('[data-refresh-status]').addEventListener('click', async () => {
    await ctx.refreshStatus();
  });
  view.querySelector('[data-download-progress]').addEventListener('click', () => {
    downloadText('ai-engineer-academy-progress.json', JSON.stringify(progress, null, 2), 'application/json;charset=utf-8');
  });
  view.querySelector('[data-reset-progress]').addEventListener('click', () => {
    openModal({
      title: 'Reset all local progress?',
      testId: 'reset-modal',
      body: `<p class="lead-copy">This clears your skill map, chapter progress, hints, portfolio artifacts, and onboarding. It cannot be undone unless you already exported a backup.</p>
        <div class="action-row"><button class="btn btn-danger" type="button" data-reset-confirm data-testid="reset-confirm">Yes, reset everything</button><button class="btn btn-quiet" type="button" data-modal-close>Cancel</button></div>`
    });
    const confirm = document.querySelector('[data-reset-confirm]');
    if (confirm) confirm.addEventListener('click', () => ctx.resetProgress());
  });
}

function modeCard(id, title, description, available, selected, short) {
  return `<button class="mode-card ${selected ? 'is-selected' : ''}" type="button" data-mode="${escapeHtml(id)}" data-testid="mode-${escapeHtml(id)}" ${available ? '' : 'disabled'} aria-pressed="${selected}">
    <span class="mode-card-kicker">${escapeHtml(short)}</span>
    <strong>${escapeHtml(title)}</strong>
    <p>${escapeHtml(description)}</p>
    <span class="mode-card-state">${selected ? 'ACTIVE' : available ? 'SELECT' : 'KEY NOT CONFIGURED'}</span>
  </button>`;
}
