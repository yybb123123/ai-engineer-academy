# 技术架构

## 1. 概述

AI Engineer Academy 是一个本地运行的双进程应用：

1. **Node HTTP 服务器**（`server/server.mjs`）——静态文件、本地实验执行、可选的 DeepSeek 代理，以及模式可用性。
2. **浏览器 ES Modules**（`public/js/*.js`）——全部界面、游戏逻辑、进度、SVG 美术和本地作品集生成。

不需要打包器、框架、数据库、Docker 或云服务。浏览器不能直接访问模型 API，也永远不会收到密钥值。

```text
Browser (127.0.0.1:4320)
  ├─ GET /, /styles.css, /js/*.js, /curriculum/*.json   (static)
  ├─ GET /api/status                                   (booleans only)
  ├─ POST /api/lab/run  {labId, mode:"simulation", params}
  │     └─ server spawns python3 labs/chXX/simulate.py with stdin JSON, no network/key
  └─ POST /api/tutor {mode:"deepseek", intent:"tutor", message, context}
        └─ only if key configured; explicit user consent; server calls DeepSeek
```

## 2. 项目布局与职责归属

| 区域 | 文件 | 负责方 / 规则 |
|---|---|---|
| 服务器 | `server/server.mjs` | 路由、静态文件安全、CSP、实验进程、导师代理 |
| 课程内容 | `curriculum/chapters/*.json`、`curriculum/*.json` | 学习内容的唯一来源；生成的文档由它派生 |
| 进度规则 | `public/js/progress.js` | 纯函数；不依赖 DOM 或存储；有单元测试 |
| 应用编排 | `public/js/app.js` | 路由、localStorage、模态框、导师、模式/档案 |
| 启动前字号 | `public/js/preboot.js` | 在主应用启动前从本地进度恢复 `--font-scale`，避免刷新跳变 |
| 新手引导 | `public/js/onboarding.js` | 欢迎 / 个人资料 / 能力检查 / 交互教程 |
| 任务外壳 | `public/js/mission.js` | 章节轨道、阶段标签页、阶段分发、完成摘要 |
| 阶段视图 | `mission-meta.js`、`mission-rail.js`、`mission-labs.js`、`mission-review.js` | 元数据、提示/导师侧栏、实验表单、复盘检查 |
| 活动 | `public/js/activities.js`、`activities-core.js`、`activities-eval.js`、`activities-capstone.js` | 14 个数据驱动的任务渲染器 |
| 学习互动 | `public/js/learn.js` | 10 个数据驱动的互动教学演示 |
| 资料库页面 | `public/js/library.js` | 首页、卡牌、术语表、来源、作品集、设置 |
| 作品集 | `public/js/portfolio.js` | 根据进度生成 Markdown/JSON/CSV/Python 参考文件 |
| SVG 美术 | `public/js/art.js` | 所有原创角色、图标和标志 |
| 实验 | `labs/chXX/simulate.py`、`labs/manifest.json` | 确定性的本地 Python 模拟 |

## 3. 阶段视图模型

`progress.js` 定义了严格顺序：

```js
const STAGE_ORDER = ['story', 'learn', 'practice', 'challenge', 'lab', 'review'];
```

`stageUnlocked` 检查：

- 章节已解锁（上一章的复盘已完成；`ch00` 始终开放）；
- 本章前一阶段已完成；
- 第一个阶段——剧情——始终开放。

应用读取路由 `#/chapter/<id>/<stage>`。章节外壳：

- 根据章节地图渲染章节轨道（chapter rail）；
- 渲染阶段标签页，并显示已完成/开放/锁定状态；
- 使用 `buildStageMeta` 构建阶段元数据；
- 渲染“阶段简报”侧栏，包含当前目标、为什么重要、操作步骤、完成标准、技能标签、可用提示、完整解答解锁入口和“向导师提问”按钮；
- 在 `#stage-content` 中渲染当前阶段；
- 渲染带完成门槛的“返回/下一步”。

如果章节或阶段被锁定，视图会显示明确的解锁条件，并给出前往所需前置工作的路由，而不是空白页或静默重定向。

## 4. 活动渲染器注册表

`public/js/activities.js` 按 `task.type` 分发。支持的类型：

- `requestComposer`
- `codePuzzle`
- `cardBuilder`
- `resourceSelect`
- `nodeBuilder`
- `triage`
- `simulator`
- `datasetAudit`
- `evalWorkbench`
- `archCompare`
- `securityInvestigation`
- `interview`
- `projectStudio`
- `capstone`

每个渲染器都会收到一个上下文，其中包含 `onSuccess({score, attempts, summary, artifact})`。应用的 `completeTaskStage` 通过 `applyOutcome` 记录证据，以 `${chapterId}-${stage}` 为键存储产物，清除重玩标记，保存，然后重新渲染为完成摘要。

渲染器只拥有临时控件状态。它们有意不在阶段中途持久化；已完成的证据会持久保存。这一点列在 [LIMITATIONS.md](./LIMITATIONS.md) 中。

## 5. 学习互动

`public/js/learn.js` 按 `interactive.type` 分发：

- `requestXray`
- `loopStepper`
- `tradeoffDials`
- `schemaXray`
- `contextBar`
- `miniChoice`
- `archMini`
- `permissionLadder`
- `projectTimeline`
- `moduleMap`

学习阶段要求打开全部概念标签页并完成互动演示后，“完成学习”按钮才会启用。完成学习会引入本章技能并解锁练习。

## 6. 进度与自适应证据

`progress.js` 包含：

- `createProgress()` / `normalizeProgress()`：版本 1 状态结构与防御性归一化。
- `applyDiagnostic()`：初始定位；只为已作答的技能定级；“不确定”保持未定级。
- `introduceSkills()`：第一次接触学习内容时设为 1 级。
- `recordSkillCheck()`：纯证据归约。跟踪阶段、得分、提示层级、尝试次数和独立完成标记。
- `markStageComplete()`：更新阶段状态、章节完成时间和新手引导进度。
- `scheduleReviews()`：记录 `nextReviewAt`、`lastReviewedAt`、`lastReviewScore`。
- `getDueReviews()`、`nextAction()`、`overallCompletion()`：派生视图。
- `chapterUnlocked()`、`stageUnlocked()`、`firstIncompleteStage()`：导航门槛。

技能等级规则：

- 练习 ≥70 → 至少 2 级；
- 强练习（≥80，≤1 个提示）+ 挑战 ≥70 → 至少 3 级；
- 在包含挑战/实验的不同阶段中有两次独立检查（≥80，零提示）→ 至少 4 级；
- 在包含复盘和挑战/实验的不同阶段中有三次独立检查（≥90，零提示）→ 5 级；
- 复盘检查低于 60 分则降一级，并安排一天后的复盘。

独立完成标记为 `hintLevel === 0 && score >= 80`。使用提示获得的高分仍会被记录，但不计入独立证据。

### 提示与完整解答门槛

侧栏在完成前把 `hintsUsed` 存在 `chapters[id].stages[stage]` 中。只有在用完四个提示后才会出现“显示完整解答”按钮，点击后设置 `solutionShown`。提示使用情况会作为 `hintLevel` 传入评估结果。剧情/学习阶段的提示不影响技能证据；练习/挑战/实验/复盘阶段的提示会影响。

### 复盘

`app.js` 中的 `completeReviewStage`：

1. 读取当前提示次数；
2. 为每个 `chapter.skills` 条目记录一次复盘检查；
3. 根据复盘得分安排间隔复习；
4. 将答案和得分存入 `progress.artifacts[chapterId-review]`；
5. 将复盘标记为完成（即使检查得分较低）；
6. 重新渲染。

由于复盘完成是显式动作，即使复盘未通过，下一章也会解锁，但技能等级和已安排的复习会反映这份较弱的证据。这符合学习设计：一次不理想的检查不会阻断进度；但掌握程度仍需通过证据赢得。

## 7. 新手引导流程

```
welcome → profile → assessment → tutorial → firstMission
        → guidedPractice → firstChallenge → firstLab → review → done
```

`assessmentDraft` 和 `tutorialDraft` 存储在 onboarding 下，因此刷新后可以继续完成未结束的步骤。教程最后一步的“开始任务 00”会设置 `tutorialDone`，引入初始技能，将 onboarding 置为 `firstMission`，并导航到 `#/chapter/ch00/story`。

教程本身包含三个互动：

1. 在请求工作台点击 System Prompt；
2. 点击 User Message；
3. 选择服务端 API 密钥的存放位置。

## 8. 本地持久化

- 键：浏览器 `localStorage` 中的 `aie-academy-progress-v1`。
- 每次有意义的变更都会保存（新手引导、阶段完成、使用提示、模式、字号、重置）。
- 设置中包含 `settings.fontScale`（0.9–1.3，默认 1.0）与 `settings.fontFamily`（`editorial` / `sans` / `serif`，默认 `editorial`）。前者由根 CSS 变量 `--font-scale` 控制全站字号，后者通过根元素 `data-font-family` 切换字体栈。
- 页面加载时，`preboot.js` 先恢复字号与字体风格；`boot()` 在读取进度后再次调用 `applyFontScale`、`applyFontFamily`。设置滑块、预设按钮、字体风格按钮和“恢复标准字号”会立即更新并保存。
- 把本地进度重置为全新对象时，也会把字号恢复为 100%、字体风格恢复为编辑风。
- 启动时，`normalizeProgress(JSON.parse(raw))` 会修复缺失字段，并把等级限制在 0–5。
- 如果存储损坏或不可用，应用会新建一份进度对象并显示一条提示；不会静默失败。
- 不会向服务器发送任何学习数据。可下载的进度 JSON 是本地副本。

## 9. 本地服务器 API

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/api/health` | 存活检查/版本 |
| GET | `/api/status` | 模拟/DeepSeek/原生模式的可用性；密钥是否存在仅以布尔值表示 |
| POST | `/api/lab/run` | 运行白名单内的本地模拟 |
| POST | `/api/tutor` | 可选的 DeepSeek 苏格拉底式导师（需要模式、密钥、来源检查） |

### 静态文件映射

- `/` 以及所有其他非 API 路径 → `public/`。
- `/curriculum/*` → `curriculum/*`。
- `/labs/*` → `labs/*`（用于下载 Python 原型）。
- `sources/` **不**通过 HTTP 提供。
- 路径会先归一化，并检查其是否位于允许的根目录内。

### 安全措施

- 仅绑定 `127.0.0.1`。
- CSP（自脚本/样式，加上数据属性使用的内联样式），禁止外部资源。
- `X-Content-Type-Options: nosniff`、`X-Frame-Options: DENY`、`Referrer-Policy: no-referrer`、权限策略。
- API POST 在携带同源 Origin 请求头时要求校验。
- 实验白名单模式 `^ch\d\d$` 且清单中存在；不使用 shell；仅通过 stdin 传入 JSON；10 秒超时；API 密钥环境变量不会传给 Python。
- DeepSeek 请求体限制、消息长度限制、最小 1.5 秒间隔、30 秒超时、不记录密钥；错误会被脱敏。
- 密钥永远不会出现在状态响应、HTML、JS、进度 JSON 或作品集导出中。

## 10. 实验模拟架构

每个 `labs/chXX/simulate.py`：

- 从 stdin 读取 `{labId, params}`；
- 只使用 Python 标准库；
- 输出带 `"simulated": true` 的确定性 JSON；
- 从不访问网络；
- 失败时返回明确的 `ok` 和教学原因。

服务器只传递 `PATH`、`PYTHONIOENCODING` 和 `PYTHONDONTWRITEBYTECODE`。界面永远不会把本地输出标记为 Anthropic API 的结果。

## 11. DeepSeek 与原生 Claude 的边界

### DeepSeek

- 仅当服务器环境中存在 `DEEPSEEK_API_KEY` 时启用。
- 浏览器只会拿到 `modes.deepseek: boolean`。
- 导师调用需要在模态框中显式勾选确认。
- 服务器的 System Prompt 指示模型以苏格拉底式教学，一次只问一个主要问题，避免编造 Anthropic 事实，并标注其 DeepSeek 上下文。
- 本地实验运行器或页面加载都不会调用 DeepSeek。
- 本次交付未进行实时回复测试（没有付费调用权限或密钥）。没有生成假的 DeepSeek 结果。

### 原生 Claude

- 原生 Claude 实验在章节实验元数据和界面中说明；应用从不代理 Anthropic。
- Claude Agent SDK 和 Managed Agents 的能力无法被 DeepSeek 替代；课程内容和边界说明中都写明了这一点。
- 本地模拟是独立的教学工具，不代表复现了这些 API。

## 12. 作品集生成

`buildPortfolio(progress, chapters, sources)` 根据真实状态派生文档：

- `README.md`（索引、完成情况、证据、技能地图）
- `architecture.md`（架构产物、Mermaid 设计、最终项目架构）
- `prompt-spec.md`
- `tool-schema.json`
- `eval-dataset.csv`
- `eval-report.md`
- `security-checklist.md`
- `technical-design.md`
- `progress.json`
- `portfolio.json`

缺失的产物会明确标注为尚未生成。Python 原型下载会获取 `/labs/ch09/simulate.py`（真实的本地模拟代码），并命名为 `afterschool_ai_os_simulation.py`。所有导出都在客户端生成；服务器不存储任何用户数据。

## 13. 测试架构

- `tests/unit.test.mjs`：纯进度规则。
- `tests/data.test.mjs`：课程结构、引用、卡牌/术语覆盖、源文件存在性。
- `tests/labs.test.mjs`：所有 Python 模拟、默认值、不安全输入、确定性。
- `tests/e2e.test.mjs`：真实 Chrome Playwright；覆盖新手引导、Ch00 全流程、刷新、下一章、提示/完整解答/导师、全部十章、3 种视口、资料库视图、下载、模式、重置、字体设置（130% 重排/持久化/恢复/字体风格）、无外部请求、无密钥边界。
- `tests/e2e-helpers.mjs`：可复用的浏览器求解器，尽可能从课程数据推导答案。
- `scripts/verify.sh --full`：运行静态语法检查、Node 测试和浏览器测试套件；写入 `tests/evidence/summary.json`。

## 14. 安全地添加功能

- 先添加章节数据；把界面当作数据的渲染器。
- 添加内容来源并提交；绝不为自编内容宣称官方地位。
- 如果新增技能，同时更新 `SKILLS` 目录以及诊断/复盘覆盖；不要静默创建未被引用的技能。
- 先添加模拟脚本再暴露实验按钮；在 `labs/manifest.json` 中注册。
- 如果新增活动类型，添加数据测试和一条 E2E 辅助/求解路径。
- 保持无密钥路径可用；模式/API 变更必须用空密钥服务器测试。
