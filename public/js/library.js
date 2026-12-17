import { bindProgressSync } from './sync.js';
import { escapeHtml, qsa, downloadText, openModal } from './dom.js';
import { portrait, icon } from './art.js';
import {
  nextAction, overallCompletion, chapterUnlocked, stageCompleted, firstIncompleteStage,
  getDueReviews, SKILLS, LEVELS, ONBOARDING_STEPS,
  FONT_SCALE_MIN, FONT_SCALE_MAX, FONT_SCALE_DEFAULT, clampFontScale,
  normalizeFontFamily
} from './progress.js';
import { STAGE_LABELS } from './mission-meta.js';
import { buildPortfolio } from './portfolio.js';
import { cardCategoryLabel } from './activity-helpers.js';

const STAGE_ORDER = ['story', 'learn', 'practice', 'challenge', 'lab', 'review'];
const EXPERIENCE_LABELS = {
  new: '刚开始接触',
  some: '写过一些代码',
  working: '在职程序员',
  'ai-curious': '用过 AI API'
};
const FONT_PRESETS = [
  { value: 0.9, id: 'small', label: '小', percent: '90%' },
  { value: 1, id: 'standard', label: '标准', percent: '100%' },
  { value: 1.15, id: 'large', label: '大', percent: '115%' },
  { value: 1.3, id: 'xlarge', label: '特大', percent: '130%' }
];
const FONT_FAMILY_OPTIONS = [
  { id: 'editorial', label: '编辑风（默认）' },
  { id: 'sans', label: '清晰黑体' },
  { id: 'serif', label: '书卷宋体' }
];

function levelBar(level) {
  const active = Math.max(0, Math.min(5, Number(level) || 0));
  return `<span class="level-dots" aria-label="等级 ${active} / 5">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= active ? 'on' : ''}"></i>`).join('')}</span>`;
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
        <div class="kicker">AI 工程师实战训练营</div>
        <h1>AI Engineer <em>Academy</em></h1>
        <p class="hero-subtitle">从学徒到独立 AI 工程师</p>
        <p class="hero-claim">在模拟工程工作室中完成十大实战任务：搭建可运行的 AI 系统，排查故障，并通过测试结果验证你的技术决策。</p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-huge" href="${escapeHtml(next.route)}" data-testid="continue-learning">继续学习 <span aria-hidden="true">→</span></a>
          <button class="btn btn-dark" type="button" data-home-how data-testid="home-how">运作方式</button>
        </div>
        <p class="microcopy">默认使用模拟模式。无需 API 密钥、账号、云服务或付费数据库。</p>
        <div class="hero-meta">
          <span><b>${status.chaptersCompleted} / ${status.chaptersTotal}</b> 章已完成</span>
          <span>已记录 <b>${progress.stats.totalTasks || 0}</b> 次学习阶段运行</span>
          <span><b>${ctx.modeLabel()}</b></span>
        </div>
      </div>
      <aside class="home-cover" aria-label="学院封面">
        <div class="cover-frame">
          <div class="cover-stamp">第 00 章</div>
          ${portrait('kilo', { accent: '#D9552F', label: "Kilo，学院的 AI 实验室助手" })}
          <div class="cover-caption"><strong>Kilo</strong><span>实验室助手 · 工作室 03</span></div>
        </div>
        <div class="cover-side-note">
          <div class="section-kicker">下一阶段</div>
          <strong>${escapeHtml(nextChapter ? `${nextChapter.number} · ${nextChapter.title}` : "实战训练")}</strong>
          <span>${escapeHtml(nextStage ? `阶段：${nextStage}` : progress.onboarding.step === 'done' ? '所有章节已完成' : '新手引导')}</span>
          <p>学习进度与实践记录都保存在此浏览器中。</p>
        </div>
      </aside>
    </section>

    ${progress.onboarding.step !== 'done' ? `<section class="path-strip" aria-label="新手训练路线">
      <div class="section-head"><div><div class="kicker">新手训练路线</div><h2>跟随导师，完成你的第一个工程任务。</h2></div><span class="path-current">第 ${Math.max(1, onboardingIndex + 1)} / ${ONBOARDING_STEPS.length} 步</span></div>
      <ol class="onboarding-milestones">${ONBOARDING_STEPS.map((step, i) => `<li class="${i < onboardingIndex ? 'done' : i === onboardingIndex ? 'current' : ''}"><span>${i < onboardingIndex ? '✓' : String(i + 1).padStart(2, '0')}</span>${escapeHtml(step.label)}</li>`).join('')}</ol>
    </section>` : ''}

    ${due.length ? `<section class="due-reviews"><div class="section-head"><div><div class="kicker">间隔复习</div><h2>待复习</h2></div></div><div class="due-list">${due.map((skill) => `<a class="due-chip" href="#/chapter/${escapeHtml(skill.chapter)}/review">${escapeHtml(skill.name)} · ${escapeHtml(skill.zh)}</a>`).join('')}</div></section>` : ''}

    <section class="chapter-section">
      <div class="section-head">
        <div><div class="kicker">章节地图</div><h2>十大实战章节</h2></div>
        <span class="section-note">剧情 → 知识学习 → 引导练习 → 独立挑战 → 实战实验 → 知识复盘</span>
      </div>
      <div class="chapter-grid">${chapters.map((chapter) => {
        const unlocked = chapterUnlocked(progress, chapter.id);
        const complete = stageCompleted(progress, chapter.id, 'review');
        const inProgress = Object.values(progress.chapters?.[chapter.id]?.stages || {}).some((s) => s.completed);
        const target = firstIncompleteStage(progress, chapter.id) || 'review';
        const isNext = next.chapterId === chapter.id;
        const pips = STAGE_ORDER.map((stage) => {
          const done = stageCompleted(progress, chapter.id, stage);
          return `<i class="${done ? 'on' : ''}" title="${escapeHtml(STAGE_LABELS[stage])}${done ? ' 已完成' : ''}"></i>`;
        }).join('');
        const inside = `<div class="chapter-tile-top"><span class="chapter-number">${escapeHtml(chapter.number)}</span><span class="chapter-status ${complete ? 'done' : inProgress ? 'progress' : unlocked ? 'open' : 'locked'}">${complete ? '已完成' : inProgress ? '进行中' : unlocked ? '已开放' : '未解锁'}</span></div>
          <h3>${escapeHtml(chapter.title)}</h3>
          <p class="chapter-subtitle">${escapeHtml(chapter.subtitle)}</p>
          <div class="chapter-mechanism">${escapeHtml(chapter.mechanism)}</div>
          <div class="chapter-tile-bottom"><span class="chapter-pips" aria-label="阶段完成情况">${pips}</span><span class="chapter-minutes">${escapeHtml(chapter.minutes)} 分钟 · ${escapeHtml(chapter.difficulty)}</span></div>
          ${unlocked ? `<span class="chapter-open-label">${isNext && !complete ? '下一阶段' : complete ? "知识复盘" : '打开'} →</span>` : `<span class="chapter-open-label">第 ${escapeHtml(previousNumber(chapter.id))} 章复盘后</span>`}`;
        return unlocked
          ? `<a class="chapter-tile ${complete ? 'is-complete' : ''} ${isNext ? 'is-next' : ''}" href="#/chapter/${escapeHtml(chapter.id)}/${escapeHtml(target)}" data-testid="chapter-tile-${escapeHtml(chapter.id)}"><div class="chapter-stripe" style="background:${escapeHtml(chapter.art.accent)}"></div>${inside}</a>`
          : `<div class="chapter-tile is-locked" data-testid="chapter-tile-${escapeHtml(chapter.id)}"><div class="chapter-stripe" style="background:#B8AD99"></div>${inside}</div>`;
      }).join('')}</div>
    </section>

    <section class="home-footer-note">
      <div class="kicker">要点</div>
      <p>学习的目标不是拿高分，而是能够解释 AI 系统的设计、验证它的效果、保障安全，并将它交付给团队使用。</p>
      <div class="action-row">
        <a class="btn btn-quiet" href="#/cards">技术卡牌库</a>
        <a class="btn btn-quiet" href="#/glossary">技术术语表</a>
        <a class="btn btn-quiet" href="#/sources">教材来源与许可</a>
      </div>
    </section>
  </div>`;

  view.querySelector('[data-home-how]').addEventListener('click', () => {
    openModal({
      title: '学院如何运作',
      wide: true,
      testId: 'how-modal',
      body: `<div class="modal-rich">
        <p class="lead-copy">每章分为六个阶段：先了解客户故事，再学习概念、完成引导练习、在新场景中独立应用所学知识、运行实验并查看官方参考，最后根据学习表现进行复盘。</p>
        <div class="loop-strip">${STAGE_ORDER.map((stage, i) => `<div class="loop-step"><span>${String(i + 1).padStart(2, '0')}</span><div><strong>${escapeHtml(STAGE_LABELS[stage])}</strong><small>${escapeHtml({ story: '客户与问题', learn: '概念与可视化模型', practice: '引导式构建', challenge: "全新场景的独立任务", lab: "本地模拟实验与官方原版实验", review: "更新技能等级并安排间隔复习" }[stage])}</small></div></div>`).join('')}</div>
        <div class="modal-grid">
          <div><h3>用实际能力提升等级，而不是靠点击刷进度</h3><p>技能分为 0–5 级。练习、独立挑战、实验和后续复习的表现都是评估依据。使用提示会降低独立完成任务的能力评分。</p></div>
          <div><h3>本地运行，数据留在本机</h3><p>进度保存在此浏览器中。只有当你之后选择启用 DeepSeek 模式时，本地服务器才会从 .env 读取密钥。页面永远不会接收到密钥的实际内容。</p></div>
          <div><h3>教材来源可追溯</h3><p>每份 Anthropic 官方参考教材都注明名称及链接。游戏中的场景、模型编号、成本和学校记录均为虚构教学材料。</p></div>
          <div><h3>明确区分模拟与真实 API</h3><p>模拟内容均有标注。Claude 原版实验需要 Anthropic 专属功能，绝不声称可在 DeepSeek 上运行。</p></div>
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
    <header class="library-head"><div><div class="kicker">技术卡牌库</div><h1>卡牌是真实的设计对象。</h1><p>每张卡都有定义、功能、输入、输出、局限、成本和示例。在构建章节中组合使用它们；在确定设计前，先在这里查看完整卡牌。</p></div><span class="library-count">${ctx.cards.length} 张卡牌</span></header>
    <div class="filter-row" role="group" aria-label="卡牌分类">${[{ id: 'all', label: '所有卡牌' }, ...ctx.cardCategories].map((cat) => `<button class="chip-button ${cat.id === category ? 'is-active' : ''}" type="button" data-card-filter="${escapeHtml(cat.id)}" data-testid="card-category-${escapeHtml(cat.id)}">${escapeHtml(cat.label)}</button>`).join('')}</div>
    <div class="card-library" data-card-library></div>
  </div>`;
  const host = view.querySelector('[data-card-library]');
  function paint() {
    const cards = category === 'all' ? ctx.cards : ctx.cards.filter((card) => card.category === category);
    host.innerHTML = cards.map((card) => `<article class="library-card category-${escapeHtml(card.category)}">
      <header class="library-card-head"><div class="card-art">${icon(card.icon, { size: 36 })}</div><div><div class="kicker">${escapeHtml(cardCategoryLabel(card.category))}</div><h2>${escapeHtml(card.zh || card.name)}</h2><div class="card-zh">${escapeHtml(card.name)}</div></div></header>
      <dl class="card-fields">
        <div><dt>技术定义</dt><dd>${escapeHtml(card.definition)}</dd></div>
        <div><dt>功能</dt><dd>${escapeHtml(card.function)}</dd></div>
        <div><dt>输入</dt><dd>${escapeHtml(card.input)}</dd></div>
        <div><dt>输出</dt><dd>${escapeHtml(card.output)}</dd></div>
        <div><dt>局限</dt><dd>${escapeHtml(card.limitations)}</dd></div>
        <div><dt>成本 / 复杂度</dt><dd>${escapeHtml(card.cost)}</dd></div>
        <div><dt>使用示例</dt><dd>${escapeHtml(card.example)}</dd></div>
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
    <header class="library-head"><div><div class="kicker">技术术语表</div><h1>一词一义。</h1><p>英文技术术语配以统一的中文解释。术语会先在章节中以简短定义出现；这里是完整参考。</p></div><span class="library-count">${ctx.glossary.length} 个术语</span></header>
    <label class="search-field"><span class="sr-only">搜索术语表</span><input type="search" placeholder="搜索术语、中文或定义……" data-glossary-search data-testid="glossary-search" autocomplete="off"></label>
    <div class="glossary-grid" data-glossary-list></div>
  </div>`;
  const list = view.querySelector('[data-glossary-list]');
  function paint() {
    const lowered = query.trim().toLowerCase();
    const terms = ctx.glossary.filter((term) => !lowered || [term.term, term.zh, term.definition, term.example].join(' ').toLowerCase().includes(lowered));
    list.innerHTML = terms.length ? terms.map((term) => `<article class="glossary-card">
      <div class="glossary-head"><h2>${escapeHtml(term.term)}</h2><span>${escapeHtml(term.zh)}</span></div>
      <p>${escapeHtml(term.definition)}</p>
      <div class="glossary-example"><strong>示例</strong> ${escapeHtml(term.example)}</div>
      <div class="term-chapters">${(term.chapters || []).map((ch) => `<a class="term-link" href="#/chapter/${escapeHtml(ch)}/learn">第 ${escapeHtml(String(ch).replace('ch', ''))} 章</a>`).join('')}</div>
    </article>`).join('') : `<div class="empty-state"><strong>没有匹配该搜索的术语。</strong><p>请尝试更短的短语或中文译名。</p></div>`;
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
    <header class="library-head"><div><div class="kicker">来源忠实度</div><h1>真实来源，诚实边界。</h1><p>这是独立教育改编作品，并非 Anthropic 官方培训产品。下方列出了每个官方仓库的名称、链接和许可证。</p></div></header>
    <div class="callout-neutral source-statement">${escapeHtml(ctx.sources.adaptationStatement || '')}</div>
    <div class="source-grid">${sources.map((source) => `<article class="source-card">
      <div class="source-card-head"><div><div class="kicker">${escapeHtml(source.repo)}</div><h2>${escapeHtml(source.name)}</h2></div><span class="license-tag">${escapeHtml(source.license)}</span></div>
      <p>${escapeHtml(source.note || source.boundary || source.usedFor?.join(' · ') || '')}</p>
      <ul>${(source.usedFor || []).map((point) => `<li>${escapeHtml(point)}</li>`).join('')}</ul>
      <div class="source-meta"><code>${escapeHtml(source.commit ? source.commit.slice(0, 12) : '本地')}</code><span>${escapeHtml(source.localPath || '')}</span></div>
      <div class="action-row"><a class="btn btn-quiet btn-small" href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">打开仓库</a>${source.commit ? `<a class="btn btn-quiet btn-small" href="${escapeHtml(source.url)}/tree/${escapeHtml(source.commit)}" target="_blank" rel="noopener noreferrer">固定版本树</a>` : ''}</div>
    </article>`).join('')}</div>
    <section class="chapter-source-list">
      <div class="section-head"><div><div class="kicker">章节映射</div><h2>每节课的来源</h2></div></div>
      <div class="source-mapping">${ctx.chapters.map((chapter) => `<article class="mapping-card"><div><span class="chapter-number small">${escapeHtml(chapter.number)}</span><h3>${escapeHtml(chapter.title)}</h3></div><p>${escapeHtml(chapter.provenance.summary || '')}</p><div class="mapping-links">${chapter.provenance.refs.map((ref) => `<a href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ref.officialTitle)} <span>↗</span></a>`).join('')}</div><button class="btn btn-quiet btn-small" type="button" data-open-chapter-source="${escapeHtml(chapter.id)}">打开章节来源说明</button></article>`).join('')}</div>
    </section>
  </div>`;
  view.querySelectorAll('[data-open-chapter-source]').forEach((button) => button.addEventListener('click', () => ctx.openSources(button.dataset.openChapterSource)));
}

export function renderPortfolioView(view, ctx) {
  const portfolio = buildPortfolio(ctx.progress, ctx.chapters, ctx.sources);
  view.innerHTML = `<div class="library-view portfolio-view">
    <header class="library-head"><div><div class="kicker">学习成果</div><h1>可以带出游戏的证据。</h1><p>这些文件由你真实记录的工作生成。空白或不完整的工作都会有标注；不会编造任何内容。</p></div><span class="library-count">${ctx.progress.artifacts ? Object.keys(ctx.progress.artifacts).length : 0} 个产物</span></header>
    <div class="portfolio-stats">
      <div><span>已完成章节</span><strong>${portfolio.status.chaptersCompleted} / ${portfolio.status.chaptersTotal}</strong></div>
      <div><span>已追踪技能</span><strong>${portfolio.skills.length}</strong></div>
      <div><span>导出文件</span><strong>${portfolio.documents.length + 1}</strong></div>
      <div><span>本地模式</span><strong>${escapeHtml(ctx.modeLabel())}</strong></div>
    </div>
    ${ctx.progress.onboarding.step !== 'done' ? `<div class="callout-warn">学习成果仍在积累。你现在可以导出，但部分成果会显示“尚未生成”。</div>` : ''}
    <div class="portfolio-actions">
      <button class="btn btn-primary" type="button" data-download-portfolio data-testid="download-portfolio">下载学习成果 JSON</button>
      <button class="btn btn-dark" type="button" data-download-python data-testid="download-python-prototype">下载 Python 原型模拟</button>
      <a class="btn btn-quiet" href="#/settings">进度设置</a>
    </div>
    <div class="portfolio-doc-grid">${portfolio.documents.map((doc) => `<article class="portfolio-doc">
      <div class="portfolio-doc-head"><div><div class="kicker">${escapeHtml(doc.kind)}</div><h2>${escapeHtml(doc.title)}</h2><code>${escapeHtml(doc.filename)}</code></div><button class="btn btn-quiet btn-small" type="button" data-download-doc="${escapeHtml(doc.id)}" data-testid="download-doc-${escapeHtml(doc.id)}">下载</button></div>
      <details><summary>预览</summary><pre class="code-block portfolio-preview">${escapeHtml(doc.content.slice(0, 6000))}${doc.content.length > 6000 ? '\n… [预览已截断；下载以获取完整文件]' : ''}</pre></details>
    </article>`).join('')}</div>
    <section class="portfolio-artifact-list">
      <div class="section-head"><div><div class="kicker">已记录产物</div><h2>工作证据</h2></div></div>
      ${Object.keys(ctx.progress.artifacts || {}).length ? `<div class="artifact-grid">${Object.entries(ctx.progress.artifacts).map(([key, artifact]) => `<article class="artifact-card"><div class="kicker">${escapeHtml(key)}</div><h3>${escapeHtml(artifact.type || '产物')}</h3><p>${escapeHtml(artifact.summary || '记录自己完成的阶段。')}</p></article>`).join('')}</div>` : `<div class="empty-state"><strong>还没有产物。</strong><p>完成一个阶段即可创建证据。最终项目会添加 Afterschool AI OS 原型记录。</p></div>`}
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
  const fontScale = clampFontScale(progress.settings.fontScale);
  const fontPercent = Math.round(fontScale * 100);
  const fontFamily = normalizeFontFamily(progress.settings.fontFamily);
  const fontFamilyLabel = FONT_FAMILY_OPTIONS.find((option) => option.id === fontFamily)?.label || '编辑风';
  const missingProfile = !progress.learner.name ? '学徒' : progress.learner.name;
  const skillRows = SKILLS.map((skill) => {
    const level = progress.skills[skill.id]?.level || 0;
    return `<div class="settings-skill-row"><div><strong>${escapeHtml(skill.name)}</strong><small>${escapeHtml(skill.zh)}</small></div>${levelBar(level)}<span>等级 ${level} · ${escapeHtml(LEVELS[level].code)}</span></div>`;
  }).join('');
  view.innerHTML = `<div class="library-view settings-view">
    <header class="library-head"><div><div class="kicker">本地设置</div><h1>你的工作室，你的数据。</h1><p>选择运行模式。模拟模式始终可用。你的进度保存在此浏览器中，且绝不包括 API 密钥的实际内容。</p></div></header>
    <div class="settings-grid">
      <section class="settings-card settings-font">
        <div class="section-kicker">显示</div>
        <h2>字体</h2>
        <p>调整整个游戏界面的字号和字体风格。更改会立即生效，并保存在此浏览器中。</p>
        <div class="font-scale-row">
          <label for="font-scale">字号</label>
          <input id="font-scale" type="range" min="${FONT_SCALE_MIN}" max="${FONT_SCALE_MAX}" step="0.05" value="${fontScale}" data-font-scale data-testid="font-scale" aria-label="字号">
          <output for="font-scale" data-font-scale-value data-testid="font-scale-value">${fontPercent}%</output>
        </div>
        <div class="font-presets" role="group" aria-label="字号预设">
          ${FONT_PRESETS.map((preset) => `<button class="chip-button ${Math.abs(fontScale - preset.value) < 0.001 ? 'is-active' : ''}" type="button" data-font-preset="${preset.value}" data-testid="font-preset-${preset.id}" aria-pressed="${Math.abs(fontScale - preset.value) < 0.001}">${preset.label} ${preset.percent}</button>`).join('')}
        </div>
        <div class="font-family-label">字体风格</div>
        <div class="font-presets" role="group" aria-label="字体风格">
          ${FONT_FAMILY_OPTIONS.map((option) => `<button class="chip-button ${option.id === fontFamily ? 'is-active' : ''}" type="button" data-font-family="${option.id}" data-testid="font-family-${option.id}" aria-pressed="${option.id === fontFamily}">${option.label}</button>`).join('')}
        </div>
        <div class="action-row">
          <button class="btn btn-quiet btn-small" type="button" data-reset-font-scale data-testid="reset-font-scale">恢复标准字号</button>
        </div>
        <p class="microcopy font-scale-note">当前字号：<span data-font-scale-note data-testid="font-scale-note">${fontPercent}%</span>；字体风格：<span data-font-family-note data-testid="font-family-note">${escapeHtml(fontFamilyLabel)}</span>。界面中的代码、路径与技术术语保留原文。</p>
      </section>
      <section class="settings-card">
        <div class="section-kicker">运行模式</div>
        <div class="mode-cards">
          ${modeCard('simulation', '模拟模式', '所有核心学习、实验、练习、挑战和本地导师引导均无需任何外部 AI API 即可运行。', true, progress.settings.mode === 'simulation', '模拟')}
          ${modeCard('deepseek', 'DeepSeek 模式', '通过本地服务器提供的可选苏格拉底式辅导。每次付费请求都需要你主动确认。不能替代 Claude Agent SDK 或 Managed Agents。', Boolean(modes.deepseek), progress.settings.mode === 'deepseek', 'DEEPSEEK')}
          ${modeCard('native_claude', '原生 Claude 模式', '为 Anthropic 原始实验提供引导。本应用从不代理 Anthropic。请在你自己的环境中、游戏之外运行这些实验。', true, progress.settings.mode === 'native_claude', '原生 CLAUDE')}
        </div>
        <div class="callout-neutral compact">
          <strong>服务器状态：</strong>DeepSeek 密钥已配置：${modes.deepseek ? '是' : '否'}；Anthropic 密钥已配置（用于你的外部原生运行）：${modes.nativeClaude ? '是' : '否'}。只有布尔值会到达页面。
        </div>
        <div class="action-row"><button class="btn btn-quiet" type="button" data-refresh-status data-testid="refresh-status">刷新服务器状态</button></div>
        <details class="setup-help"><summary>如何启用 DeepSeek 模式</summary><p>在项目文件夹中将 <code>.env.example</code> 复制为 <code>.env</code>，设置 <code>DEEPSEEK_API_KEY</code>，然后重启本地服务器。切勿将密钥粘贴到源文件或此页面中。</p><p>导师会标注 DeepSeek 的回答。没有密钥时，离线导师仍然可用。</p></details>
      </section>
      <section class="settings-card">
        <div class="section-kicker">档案</div>
        <dl class="profile-list"><div><dt>姓名</dt><dd>${escapeHtml(missingProfile)}</dd></div><div><dt>编程经验</dt><dd>${escapeHtml(EXPERIENCE_LABELS[progress.learner.codingExperience] || progress.learner.codingExperience || '未设置')}</dd></div><div><dt>目标</dt><dd>${escapeHtml(progress.learner.goal || '未设置')}</dd></div></dl>
        <p class="microcopy">档案保存在当前浏览器。启用进度同步后，档案随进度保存到你的 Mac。</p>
      </section>
      <section class="settings-card settings-skills">
        <div class="section-kicker">技能掌握地图</div>
        <div class="settings-skill-list">${skillRows}</div>
      </section>
      <section class="settings-card">
        <div class="section-kicker">设备间进度同步</div>
        <p>在 Mac 终端运行 <code>node scripts/pair-device.mjs</code> 获取配对码。在每台设备配对一次，换设备前后点“同步进度”。</p>
        <form data-pair-form class="action-row">
          <label class="field"><span>Mac 配对码</span><input name="code" type="password" required minlength="64" maxlength="64" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
          <button class="btn btn-dark" type="submit">配对</button>
        </form>
        <div class="action-row">
          <button class="btn btn-primary" type="button" data-sync-now>同步进度</button>
          <button class="btn btn-quiet" type="button" data-sync-export>下载 Mac 进度</button>
          <button class="btn btn-quiet" type="button" data-sync-unpair>解除配对</button>
        </div>
        <div class="callout-warn compact" data-sync-confirm hidden>
          此浏览器和 Mac 都有进度。下载两个版本留存，或读取 Mac 版本并备份此浏览器进度。
          <button class="btn btn-quiet" type="button" data-sync-pull>备份本地并读取 Mac 版本</button>
        </div>
        <p role="status" data-sync-status></p>
      </section>
      <section class="settings-card">
        <div class="section-kicker">本地数据</div>
        <p>进度保存在 <code>localStorage</code> 的 <code>aie-academy-progress-v1</code> 键下。清除浏览器数据前请先导出备份。</p>
        <div class="action-row">
          <button class="btn btn-dark" type="button" data-download-progress data-testid="download-progress">下载进度 JSON</button>
          <button class="btn btn-danger" type="button" data-reset-progress data-testid="reset-progress">重置本地学习进度</button>
        </div>
        <label class="field"><span>导入进度 JSON（先备份当前进度）</span><input type="file" data-import-progress accept=".json,application/json"></label>
        <div class="action-row" data-local-backups hidden>
          <label class="field"><span>此浏览器的进度备份</span><select data-backup-select></select></label>
          <button class="btn btn-quiet" type="button" data-export-backup>下载选中备份</button>
        </div>
        <p class="microcopy">重置不可撤销，且会要求确认。进度中不存储任何 API 密钥。</p>
      </section>
      <section class="settings-card">
        <div class="section-kicker">边界</div>
        <ul class="boundary-list">
          <li>无本地 LLM。无 Docker。无付费数据库。无云端部署。</li>
          <li>模拟数据均有标注，绝不会显示为真实模型结果。</li>
          <li>Claude 原版实验保留在本应用之外，因为 Agent SDK 和 Managed Agents 无法与 DeepSeek 互换。</li>
          <li>不包含真实儿童数据：Afterschool AI OS 仅使用虚构记录。</li>
        </ul>
      </section>
    </div>
  </div>`;
  bindProgressSync(view, ctx);
  view.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => {
    ctx.setMode(button.dataset.mode);
  }));
  const fontInput = view.querySelector('[data-font-scale]');
  const fontValue = view.querySelector('[data-font-scale-value]');
  const fontNote = view.querySelector('[data-font-scale-note]');
  const fontPresetButtons = [...view.querySelectorAll('[data-font-preset]')];
  const fontFamilyNote = view.querySelector('[data-font-family-note]');
  const fontFamilyButtons = [...view.querySelectorAll('[data-font-family]')];
  function syncFontControls(scale) {
    const percent = Math.round(scale * 100);
    fontInput.value = String(scale);
    fontValue.textContent = `${percent}%`;
    fontNote.textContent = `${percent}%`;
    fontPresetButtons.forEach((button) => {
      const active = Math.abs(Number(button.dataset.fontPreset) - scale) < 0.001;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
  function applyFontSetting(scale) {
    const applied = ctx.setFontScale(scale);
    syncFontControls(applied);
  }
  fontInput.addEventListener('input', () => applyFontSetting(Number(fontInput.value)));
  fontPresetButtons.forEach((button) => {
    button.addEventListener('click', () => applyFontSetting(Number(button.dataset.fontPreset)));
  });
  view.querySelector('[data-reset-font-scale]').addEventListener('click', () => {
    applyFontSetting(FONT_SCALE_DEFAULT);
  });
  function syncFontFamilyControls(family) {
    const label = FONT_FAMILY_OPTIONS.find((option) => option.id === family)?.label || '编辑风（默认）';
    fontFamilyNote.textContent = label;
    fontFamilyButtons.forEach((button) => {
      const active = button.dataset.fontFamily === family;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
  fontFamilyButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const applied = ctx.setFontFamily(button.dataset.fontFamily);
      syncFontFamilyControls(applied);
    });
  });
  view.querySelector('[data-refresh-status]').addEventListener('click', async () => {
    await ctx.refreshStatus();
  });
  view.querySelector('[data-download-progress]').addEventListener('click', () => {
    downloadText('ai-engineer-academy-progress.json', JSON.stringify(progress, null, 2), 'application/json;charset=utf-8');
  });
  view.querySelector('[data-reset-progress]').addEventListener('click', () => {
    openModal({
      title: "重置所有本地学习进度？",
      testId: 'reset-modal',
      body: `<p class="lead-copy">这会清除你的技能掌握地图、章节进度、提示、作品集产物、字体设置和新手引导。除非你已经导出备份，否则无法撤销。</p>
        <div class="action-row"><button class="btn btn-danger" type="button" data-reset-confirm data-testid="reset-confirm">是，重置所有内容</button><button class="btn btn-quiet" type="button" data-modal-close>取消</button></div>`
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
    <span class="mode-card-state">${selected ? '已启用' : available ? '选择' : '密钥未配置'}</span>
  </button>`;
}
