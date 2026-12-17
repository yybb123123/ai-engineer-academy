# AI Engineer Academy

**从学徒到 AI 工程师**

一套本地运行、离线优先的游戏化 AI 工程学习系统：编辑式漫画 × 工程模拟器 × 技术卡牌游戏。它不是选择题网站，而是让玩家以学徒身份，在虚构工程师工作室里阅读漫画、组装系统卡牌、连接架构节点、跑评测、修复安全缺陷，最后交付一个可操作的 **Afterschool AI OS** 原型。

> 这是一个独立的教育改编项目，**不是 Anthropic 官方培训产品**。所有客户、学校、学生、家长、模型、成本、延迟和评测数字，除明确标注为官方来源外，都是虚构教学数据。来源、许可证和逐章映射见 [SOURCE_MAP.md](./SOURCE_MAP.md) 与 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。

![首页界面](tests/evidence/home-1920x1080.png)

## 快速开始

环境要求：macOS，Node.js ≥ 20.10，Python 3.8+（实验脚本只使用标准库）。不需要 Docker、数据库、本地大模型或云端部署。

```bash
cd ~/Projects/ai-engineer-academy
node --version
./scripts/start.sh
```

打开终端打印的本地地址：

**http://127.0.0.1:4320**

默认绑定 `127.0.0.1`，不会暴露到局域网或公网。停止：终端按 `Ctrl+C`。

首次启动会进入 欢迎 → 个人资料 → 能力检查 → 交互教程，然后进入第 00 章的任务 00。首页始终有醒目的 **继续学习**。进度保存在当前浏览器的 `localStorage` 中，刷新不会丢失已完成阶段、技能等级、提示使用记录和作品集。

如果重新克隆了项目而没有 `sources/` 目录，可以运行：

```bash
./scripts/fetch_sources.sh
```

这个脚本是可选的；课程内容和实验不依赖源仓库目录。源仓库只用于来源追溯和查看官方原始代码。

## iPhone、iPad 和 Mac 私有访问

Node 始终监听 Mac 的 `127.0.0.1`。默认端口为 4320，可通过项目根目录的 `.env` 或启动时的 `PORT` 环境变量更改。启动后使用终端打印的实际地址。切换端口前，请在旧地址导出已有进度。浏览器会按协议、主机和端口分别保存进度。

1. 在 Mac、iPhone 和 iPad 上安装官方 Tailscale，登录同一 tailnet，并在管理设置中启用 MagicDNS 和 HTTPS 证书。Tailnet 的访问规则决定哪些用户和设备能访问游戏及导师。
2. 在 Mac 启动项目，记下终端确认绑定的端口。运行 `tailscale serve status` 查看现有路由，再用 `tailscale serve --bg http://127.0.0.1:<项目实际端口>` 配置私有 HTTPS。若 443 已有其他服务，选一个空闲的 HTTPS 端口，例如传入 `--https=8443`。把命令中的占位符替换成实际端口。
3. 将 Serve 输出的完整 HTTPS 源填入项目根目录 `.env` 的 `ALLOWED_ORIGINS`。可用逗号分隔多个精确来源。填入协议、域名及实际非默认端口，末尾不加斜线。保持 Funnel 关闭。
4. 重启 Node 后执行 `bash scripts/tailscale-check.sh <项目实际端口>`。脚本检测本地健康状态、Tailscale 登录、私有 Serve 路由、HTTPS 连通性和 API 来源，全部通过后才输出手机访问地址。
5. 在连接同一 tailnet 的 iPhone 或 iPad 上，用 Safari 打开该地址。用 Safari 的“分享 → 添加到主屏幕”。首次联网打开后，下载好的公共课程及模拟导师可离线使用。Python 实验、DeepSeek 和同步需要连接 Mac。Safari 和主屏幕应用可分别配对。

Tailscale 的 HTTPS 证书签发可能将节点域名记录到公开证书透明度日志。应用访问仍由 tailnet 访问规则控制。

### 迁移和同步学习进度

- 在 Mac 上执行 `node scripts/pair-device.mjs`，从终端取得配对码。分别在各设备的“设置”进行配对。配对创建有效期 30 天的 HttpOnly 会话。若配对码泄露，在 Mac 执行 `node scripts/pair-device.mjs --rotate`，使旧会话失效。
- 用保存着进度的原浏览器打开原地址，配对后点“同步进度”，将现有 localStorage 档案写入 Mac。然后在新设备上打开私有 HTTPS 地址，配对并同步。也可先导出进度 JSON，再在新地址导入。导入前会保存当前浏览器快照。
- 换设备前后手动同步。只有一侧发生修改时会上传或读取。两侧都有修改时会保留两份进度并提示冲突。可下载 Mac 和浏览器版本，或选“备份本地并读取 Mac 版本”。浏览器备份可从设置下载。
- Mac 在 `data/progress/revisions/` 保存连续编号的 JSON 版本。服务器先同步临时文件，再原子发布到新版本路径。并发或过期写入返回冲突。可将该目录纳入 Mac 私有备份，也可通过设置导入某个版本的 JSON。进度目录、配对码和 `.env` 都被 Git 忽略。

### 登录后自动启动

```bash
cd ~/Projects/ai-engineer-academy
bash scripts/launch-agent.sh install
bash scripts/launch-agent.sh uninstall
```

安装前退出同端口的手动实例。需要自定义端口时将实际 `PORT` 写入项目根目录的 `.env`。LaunchAgent 在当前 Mac 用户登录后启动 Node，进程退出后尝试重新启动。卸载会停止服务并移除该 LaunchAgent。日志位于项目的 `data/logs/`，进度位于 `data/progress/`。

移动端实测范围见 [移动端兼容性报告](./docs/MOBILE_COMPATIBILITY_REPORT.md)。

## 项目位置

`~/Projects/ai-engineer-academy`

与原有 `~/Projects/AI-Engineering-Game-Lab` 完全独立。开发过程中只读取了原项目的 Game-Anything 版本、许可证和技术约定，**没有修改、覆盖或提交原项目**；原项目 `git status` 保持干净。

## 目录结构

```text
ai-engineer-academy/
├── server/server.mjs          # 本地 Node HTTP 服务器；无框架；只绑定 127.0.0.1
├── public/                    # 无需构建的原生 ES Modules 前端
│   ├── index.html
│   ├── styles.css
│   └── js/
│       ├── app.js             # 路由、持久化、导师、来源弹窗
│       ├── onboarding.js      # 欢迎 → 个人资料 → 能力检查 → 交互教程
│       ├── mission.js         # 剧情/学习/练习/挑战/实验/复盘界面壳
│       ├── activities-*.js    # 14 种可交互任务引擎
│       ├── learn.js           # 10 种学习交互演示
│       ├── preboot.js         # 启动前恢复已保存的字体设置
│       ├── mission-labs.js    # 本地 Python 实验界面
│       ├── mission-review.js  # 复盘知识检查
│       ├── progress.js        # 纯函数：技能等级、解锁、间隔复习
│       ├── portfolio.js       # 从真实进度生成可下载作品集
│       ├── library.js         # 首页、卡牌、术语、来源、设置
│       └── art.js             # 100% 原创 inline SVG 角色、场景和图标
├── curriculum/
│   ├── chapters/ch00.json … ch09.json
│   ├── cards.json             # 38 张技术卡牌，8 类
│   ├── glossary.json          # 65 个中英一致术语
│   ├── diagnostic.json        # 5 题初始能力诊断
│   ├── tutorial.json          # 3 步交互式教程
│   └── sources.json           # 上游仓库、commit、许可证、使用说明
├── labs/chXX/simulate.py      # 10 个真实运行的本地模拟实验
├── sources/                   # 实际检查过的官方仓库 checkout（Git 忽略）
├── tests/                     # 单元/数据/实验 + Playwright Chrome E2E
├── scripts/                   # start/verify/fetch_sources/export_docs
├── docs/                      # 设计、测试报告、限制、可视化审查
├── SOURCE_MAP.md
├── CURRICULUM.md
├── DESIGN.md
└── THIRD_PARTY_NOTICES.md
```

## 学习设计

每一章都必须经过六个阶段：

**剧情 → 知识学习 → 引导练习 → 独立挑战 → 实战实验 → 知识复盘**

- 剧情：漫画分镜、客户端、冲突与任务。人物插画和对话区在布局上分开，对话不覆盖人脸。
- 知识学习：概念卡牌、互动图示、错误/正确对照、要点。中文界面与中文教学解释，技术术语保留英文。
- 引导练习：故事场景中的引导练习，明确步骤、即时反馈、可重复尝试、4 层渐进提示。
- 独立挑战：不同公司、不同数据、不同约束的独立迁移任务。多个合理方案在可行处允许多选。
- 实战实验：真实本地 Python 脚本（参数、运行、JSON 输出、验证标准、常见错误、源码路径、原生边界）；模拟结果永远标记“模拟数据”，不会冒充 API 结果。
- 知识复盘：一次只问一个问题的知识检查、证据化技能更新、盲点、复习任务、间隔复习。

### 十个章节

| # | 章节 | 交互机制 |
|---|---|---|
| 00 | 工程训练营 | 请求检查台：请求解剖、代码拼图、请求参数实验 |
| 01 | Agent 基础 | Agent 组装工厂：卡牌系统搭建 |
| 02 | 模型选择 | AI 模型市场：资源权衡、模拟评测、路由 |
| 03 | 工具与 MCP | AI 工具工坊：节点架构、JSON Schema 校验、权限 |
| 04 | 上下文与记忆 | 记忆管理实验室：日志调试、策略模拟 |
| 05 | Agent 评测 | AI 质检实验室：测试集审计、评测工作台 |
| 06 | 多 Agent 架构 | AI 任务控制台：架构对比、单/多 Agent 取舍 |
| 07 | Agent 安全 | AI 安全运营中心：安全取证与修复 |
| 08 | AI 软件开发生命周期 | AI 产品工作室：客户访谈、项目交付评审 |
| 09 | 最终项目 | Afterschool AI OS：七模块本地可操作原型 |

完整内容、概念、来源和技能映射见 [CURRICULUM.md](./CURRICULUM.md)。

### 技术卡牌

38 张卡牌，8 个分类：模型、工具、记忆、架构、评测、安全、问题、客户需求。每张包含名称、插画、技术定义、功能、输入、输出、局限、成本/复杂度、使用示例。卡牌既出现在卡牌库，也实际参与 ch01 组装、ch03 工具权限、ch06 架构选择与 ch07 安全判断。

### 自适应技能系统

11 个技能族，每项等级 0–5：

- 等级 0：尚未引入
- 等级 1：能够识别
- 等级 2：理解概念
- 等级 3：在引导下应用
- 等级 4：独立解决问题
- 等级 5：掌握并能处理边界

等级由练习、挑战、实验、复盘的证据共同决定；一次选择题或一次使用提示的点击不会给出“掌握”等级。提示使用会被记录，降低“独立完成”证据。复盘失败会降一级并提前复习。复习间隔基准为 1/3/7 天；使用提示或章节内存在薄弱证据时会进一步缩短间隔。算法在 `public/js/progress.js`，并有无浏览器依赖的单元测试。

### 游戏机制

卡牌系统搭建、节点架构、资源权衡、调试模拟、客户访谈、代码谜题、评测实验、安全调查、架构对比、项目交付——每一章的练习和挑战使用不同场景和数据，其中至少包含 14 种任务渲染器。所有互动都直接对应教学目标，没有金币、抽卡、随机宝箱或重复点击奖励。

## 字体设置

进入 **设置 → 显示 → 字体** 即可调整整个游戏界面的字号和字体风格：

- 字号范围 **90%–130%**，滑块步进 5%。
- 提供“小 90%”“标准 100%”“大 115%”“特大 130%”四个字号预设，以及“恢复标准字号”按钮。
- 字体风格提供 **编辑风（默认）**、**清晰黑体**、**书卷宋体** 三档；默认恢复原始设计。
- 滑块的键盘操作可用；所有修改立即生效。
- 字号与字体风格保存在当前浏览器的进度中，刷新后会恢复，并随进度 JSON 一起导出。
- 重置本地进度会把字号恢复为 100%、字体风格恢复为编辑风。
- 在 1280×720 下实测 130%：所有十个章节的六个阶段、首页和设置页均无横向溢出。
- 代码、命令、文件路径、官方标题和标准技术术语仍保留英文原文；字体设置只改变排版，不改变这些内容。

## 本地化资源（迁移准备）

**2026-12-16 最终中文化已完成：** 运行时文字已直接更新到课程 JSON、UI JS、服务端和实验源码；正式语言资源为根目录的 `translation_final_zh.json`。审计清单 `translation_export.json` / `translation_export.md` 与 `i18n/` 基线也已同步到最终中文状态。

`i18n/` 仍作为语言审计与后续迁移资源层保留；当前界面从课程 JSON 和前端源码读取文字。该层导入器只写入语言资源，不修改运行时源码、课程、答题逻辑、进度或存档；导入前会自动备份，默认只做 dry run。

```bash
node scripts/i18n/import-translations.mjs translation_export.json          # 校验
node scripts/i18n/import-translations.mjs translation_export.json --apply   # 备份并写入
```

架构评估、迁移顺序和限制见 [docs/I18N_AUDIT.md](./docs/I18N_AUDIT.md)，资源说明见 [i18n/README.md](./i18n/README.md)。

## 运行模式

| 模式 | 触发方式 | 行为 | 边界 |
|---|---|---|---|
| **模拟模式** | 默认；无任何密钥可用 | 全部课程、交互、实验、导师离线脚本可用 | 不调用任何外部 AI API；实验输出是本地 Python 的实际模拟输出 |
| **DeepSeek 模式** | 在 `.env` 设置 `DEEPSEEK_API_KEY`，重启服务器，在设置中主动切换 | 可选苏格拉底式导师；需在弹窗内勾选“可能收费”，才会发送一次请求 | 仅用于兼容的导师交互；不替代 Claude Agent SDK / Managed Agents |
| **原生 Claude 模式** | 设置中可切换，显示原创实验指导 | 说明原始 Anthropic 实验的需求与命令 | 本应用 **不代理** Anthropic 请求；原始实验由用户在外部环境用 Anthropic 密钥运行 |

所有核心学习功能在无 API 密钥下可用。测试服务器强制以空密钥启动，真实浏览器测试验证了无外部网络请求、导师无付费调用、DeepSeek 在无密钥时被 503 拒绝。

### DeepSeek API 配置

```bash
cp .env.example .env
# 编辑 .env，填入：
DEEPSEEK_API_KEY=your-key-here
DEEPSEEK_MODEL=deepseek-chat
DEEPSEEK_BASE_URL=https://api.deepseek.com

./scripts/start.sh
```

约束：

- 密钥只由本地服务器从环境变量读取，**永远不会发到浏览器**；状态接口只返回布尔值。
- 页面没有自动调用；只有用户在导师弹窗勾选同意并点击 **询问 DeepSeek（单次请求）** 才会请求。
- 默认关闭；不配置密钥时设置里的 DeepSeek 按钮不可选。
- 不要把密钥写入源码、README、前端、进度导出或 Git。`.env` 已被 `.gitignore` 忽略。
- 本次交付没有调用付费 DeepSeek API，所以“DeepSeek 真的回包”没有实机验证；只验证了无密钥边界、模拟模式和服务器防护。见 [docs/LIMITATIONS.md](./docs/LIMITATIONS.md)。

### 原生 Claude 实验边界

以下功能保留为外部原始实验，不伪装成本地可运行：

- Claude Agent SDK 的 `AgentDefinition`、hooks、tool decorators
- Claude Managed Agents / 多 Agent 托管运行时
- Files API / code execution 沙箱
- Memory tool 与 context editing beta
- Managed Agents 的 security review、Dreaming、memory stores

每章实验都有 `native` 对象，列出原始仓库路径、原始依赖、运行命令、不可迁移项和边界说明。UI 中明确显示 DeepSeek 无法替代 Claude Agent SDK / Managed Agents。

## 本地安全与隐私

- HTTP 服务器只监听 `127.0.0.1`；默认无公网暴露。
- 仅 Node 内建模块，无 Express/Next/数据库/Docker。
- CSP、`X-Content-Type-Options`、无 referrer、无 iframe 嵌入。
- 静态文件路径经过 canonicalize 检查，拒绝路径穿越。
- `/api/lab/run` 只接受 `ch00`–`ch09` 的允许列表，以受限环境变量启动本地 Python，10 秒超时，不接受任意 shell。
- 进度只保存在当前浏览器；没有账号、云同步、遥测。
- 所有学校、学生、家长、员工、客户记录均为虚构；UI 明确提示，代码中不包含真实儿童信息。
- 不修改原有 Game-Anything 项目；本项目的 `.env` 和所有本地进度数据都不进 Git。

## 测试与验证

```bash
npm test                          # Node 单元 / 数据 / 实验测试
npm run test:e2e                  # 真实 Chrome Playwright（自动起 4399 本地服务器）
bash scripts/verify.sh --full     # 全量：静态、单元、数据、实验、浏览器
```

验证结果保存到：

- `tests/evidence/summary.json`（verify 总结果）
- `tests/evidence/e2e-summary.json`（浏览器逐项结果）
- `tests/evidence/*.log`（实际命令输出）
- `tests/evidence/*.png`（界面截图）

最近一次完整验证的详细信息与结论见 [docs/TEST_REPORT.md](./docs/TEST_REPORT.md)。测试要求系统 Chrome（Playwright 使用 `channel: 'chrome'`，不额外下载浏览器）。在本次 M1 / 8GB / macOS 环境实测通过。

## 来源与许可证

- 逐章知识映射、commit、官方内容/游戏改编/补充内容：见 [SOURCE_MAP.md](./SOURCE_MAP.md)。
- 第三方许可证、版权归属、不可迁移边界：见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
- 游戏内来源页面与每章页头的 **来源** 按钮显示官方仓库名、原课程名、文件路径、GitHub 链接、知识点、官方/改编/补充说明。
- `cwc-workshops`（Apache-2.0）是主要工作坊来源；`courses` 为 API 基础和 Tool Use 补充（CC-BY-NC-4.0，非商业）；`claude-cookbooks` 为 MIT 补充；`agent-sdk-workshop` 为 Apache-2.0 补充；`janestreet/agent_skills` 为 MIT 补充；Game-Anything 为 MIT。
- 本项目不包含真实书籍原文或付费资料；不含真实 API 密钥。

## Game-Anything 使用说明

本项目沿用 Game-Anything 的轻量技术路线：Node.js ≥ 20.10、原生 ES Modules、无 bundler、无重型框架、本地运行、真实浏览器验证。原始 Game-Anything 仓库未被修改。

当前 Game-Anything CLI 的 `ga doctor` 在独立项目目录中报告：本地 package 未安装、Playwright Chromium 未安装、各 host skill 目录不完整；这是因为它面向冻结的 Game-Anything 游戏目录和其安装方式。`ga serve` / `ga validate` 也不挂载本项目的 `/api/lab/run` 与 `/api/status`。因此本项目使用真实 Chrome + Playwright 的完整流程测试作为验收依据，而不是声称 `ga validate` 通过；`ga doctor` 输出保存在 `tests/evidence/ga-doctor.log`。本项目的技术栈和验证方式与 Game-Anything 保持一致。

## 进一步添加官方课程

1. 在 `curriculum/sources.json` 添加仓库、commit、URL、许可证和使用说明。
2. 在 `curriculum/chapters/` 增加 `chXX.json`，包含剧情/学习/练习/挑战/实验/复盘、来源 `provenance.refs`、技能和素材。
3. 在 `public/js/progress.js` 的 `CHAPTER_IDS` 注册章节；如有新技能，同时添加到 `SKILLS` 与诊断/复核数据。
4. 添加 `labs/chXX/simulate.py` 并注册到 `labs/manifest.json`；模拟始终输出 `simulated: true`。
5. 如需要新交互，在 `public/js/activities-*.js` 增加渲染器并在 `activities.js` 分发；不要复制粘贴占据位页面。
6. 运行 `node scripts/export_docs.mjs` 重新生成 `SOURCE_MAP.md` 和 `CURRICULUM.md`。
7. 增加/更新 `tests/data.test.mjs` 和 `tests/labs.test.mjs`，运行 `bash scripts/verify.sh --full`。

详细结构见 [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)。

## 已知边界

完整列表见 [docs/LIMITATIONS.md](./docs/LIMITATIONS.md)。最重要的三条：

1. **不是生产软件**：Afterschool AI OS 是本地、确定性的教学原型；没有真实学校集成、认证、云端部署或正式合规审查。
2. **原生 Claude 不迁移**：没有 Anthropic 代理；Agent SDK / Managed Agents / Files API / context editing beta 等原始实验必须在外部运行。
3. **DeepSeek 未做实机付费调用**：交付环境没有密钥，也没有授权付费调用；只验证了配置路径、UI 防护、服务器边界和模拟模式。DeepSeek 交互仅限苏格拉底式导师，不等价于完整实验套件。

## 许可证

本项目原创代码、原创场景、原创卡牌和原创文档以 MIT 许可证提供；官方来源内容及其衍生教学解释仍受各自上游许可证约束；其中 `anthropics/courses` 为 **CC-BY-NC-4.0**，因此本项目整体仅供非商业教育使用。许可证全文与归属见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) 与 `licenses/`。
