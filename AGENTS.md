# AGENTS.md — AI Engineer Academy

本项目独立开发。现有的 `~/Projects/AI-Engineering-Game-Lab`（Game-Anything 学习游戏）仅作为只读参考，除非用户明确要求另行处理。未经署名不得修改或复制其中的内容。

## 0. 完成门禁

- 在声称“完成”“已修复”或“已验证”之前，先从本项目运行 `bash scripts/verify.sh --full`。
- 该命令的退出码必须为 0，且 `tests/evidence/summary.json` 中必须为 `"result": "pass"`。
- 未运行验证脚本即视为未验证。不要声称自己尚未运行的检查已通过。
- 不得为了让一次运行通过而删除、跳过或弱化测试。如果修改断言，必须说明旧断言错在哪里。
- 界面或流程变更需要真实浏览器/E2E 测试。仅源码构建成功不算验收。
- 引入新框架前，先沿用现有 Game-Anything 技术栈约定（Node 20+、纯 ES Modules、Playwright）。默认不要添加 Docker、数据库或本地 LLM。

## 1. 架构规则

- 前端：不使用打包器，不使用 React/Vue，不引入外部字体或 CDN 资源。
- 服务器：`server/server.mjs` 只使用 Node 内置模块；仅绑定 `127.0.0.1`。
- 密钥：API 密钥只存在于服务器环境变量中；源码、浏览器、进度数据、文档和 Git 中均不得出现密钥。
- 不要在页面加载或普通点击时发起外部 AI API 调用。
- 即使没有 API 密钥，所有核心学习路径也必须可用。
- 学习进度保存在本地（`localStorage`），刷新后必须保留。
- 字体设置保存在 `progress.settings.fontScale`（0.9–1.3）与 `progress.settings.fontFamily`（`editorial` / `sans` / `serif`）；`public/js/preboot.js` 在启动前恢复设置。CSS 字号使用 `rem`，保持 130% 下无横向溢出。
- 课程内容放在 `curriculum/*.json` 中，不要硬编码到界面。
- 实验保持为本地模拟脚本，并标记 `simulated: true`；原生 Claude 实验需要各自的 Anthropic 环境，本应用不代理。
- DeepSeek 是苏格拉底式导师的可选项，不能替代 Claude Agent SDK 或 Managed Agents。

## 2. 内容规则

- 所有面向学习者的客户端、学校、学生、监护人、教职员、模型成本、延迟、质量和基准数据均为虚构教学数值。请清楚标明模拟。
- 不得在任何地方使用真实儿童的个人信息。
- 每章必须保留：
  - 全部六个阶段：剧情 → 学习 → 练习 → 挑战 → 实验 → 复盘；
  - 彼此区分的练习与挑战场景/数据；
  - 来源溯源（`provenance.refs`），包含真实文件路径和 GitHub 链接；
  - 练习和挑战各有 4 条提示与一份解答；
  - 真实的实验引用和原生模式边界；
  - 一次复盘知识检查。
- 技术术语首次出现时提供中英对照，术语表保持统一。普通界面词、课程文案和实验输出使用中文；技术术语、产品名、官方课程标题、代码与命令保留英文。
- 练习或挑战不得替换为占位页面或选择题翻版。

## 3. 验证命令

```bash
bash scripts/verify.sh --full      # mandatory completion gate
bash scripts/verify.sh --quick     # static, unit, data, labs only
npm test
npm run test:e2e
node tests/e2e.test.mjs
```

证据：

- `tests/evidence/summary.json`
- `tests/evidence/e2e-summary.json`
- `tests/evidence/*.log`
- `tests/evidence/*.png`

界面变更时，检查 1280×720、1440×900 和 1920×1080 截图，确认文字不遮挡人物面部、无内容溢出、无控件重叠、无空白页面。

## 4. 项目结构与数据归属

- `curriculum/chapters/chXX.json`：每章一个文件。
- `curriculum/*.json`：卡牌、术语表、诊断、教程和来源。
- `public/js/progress.js`：纯学习进度规则，不导入 DOM/`localStorage`。单元测试覆盖它。
- `public/js/app.js`：路由、持久化、弹窗/导师、模式设置。
- `public/js/mission.js`：任务壳与阶段调度。
- `public/js/activities-*.js`：任务渲染器。
- `public/js/learn.js`：学习互动渲染器。
- `public/js/portfolio.js`：基于真实进度生成下载内容。
- `labs/chXX/simulate.py`：本地模拟；`labs/manifest.json` 为允许列表。
- `tests/e2e-helpers.mjs`：真实浏览器求解器；活动变更时同步更新。

## 5. 模式与 API

- `GET /api/health` — 本地健康检查。
- `GET /api/status` — 仅返回各模式可用性的布尔值，绝不返回密钥值。
- `POST /api/lab/run` — 仅用于模拟；labId 使用允许列表；10 秒超时；不向 Python 传递 API 密钥。
- `POST /api/tutor` — 仅在 `mode === "deepseek"` 且用户在界面中明确同意时使用；服务器校验密钥是否存在并执行限流。
- 原生 Claude 仅作为本应用之外的参考。未经明确的产品决策，不要添加 Anthropic 代理。

## 6. 扩展新章节

1. 在 `curriculum/sources.json` 中添加来源元数据。
2. 添加章节 JSON，包含完整的来源溯源和全部六个阶段。
3. 将章节 ID 加入 `public/js/progress.js` 中的 `CHAPTER_IDS`；如有新技能，加入 `SKILLS`。
4. 添加模拟实验及 manifest 中的一行。
5. 添加数据/实验测试及真实浏览器流程求解器。
6. 重新生成文档：`node scripts/export_docs.mjs`。
7. 运行 `bash scripts/verify.sh --full` 并保留证据。

## 7. 安全与隐私

- 本仓库不包含真实 API 密钥；`.env` 已被忽略。
- 不包含真实学习者/学校/儿童记录；所有示例数据均为虚构。
- 未经用户明确许可，不要启用公网部署、云端调用或付费 API 使用。
- 测试服务器以空的 DeepSeek/Anthropic 环境变量启动，用于验证无密钥行为。测试期间不得发起付费 API 调用。
