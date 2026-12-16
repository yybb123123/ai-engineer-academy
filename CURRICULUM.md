# 课程 — AI Engineer Academy

**从学徒到 AI 工程师。** 这是一个本地漫画卡牌式工程模拟器，每章围绕六个必学阶段构建：剧情 → 学习 → 练习 → 挑战 → 实验 → 复盘。

## 概览

| # | 章节 | 机制 | 练习 → 挑战 | 主要技能 |
|---|---|---|---|---|
| 00 | 工程训练营 | 请求检查台 | requestComposer → codePuzzle | llm_fundamentals, api_prompting |
| 01 | Agent 基础 | Agent 组装工厂 | cardBuilder → cardBuilder | agent_loops, api_prompting |
| 02 | 模型选择 | AI 模型市场 | resourceSelect → resourceSelect | model_selection, evaluation |
| 03 | 工具与 MCP | AI 工具工坊 | nodeBuilder → nodeBuilder | tools_mcp, api_prompting |
| 04 | 上下文与记忆 | 记忆管理实验室 | triage → simulator | context_memory, security |
| 05 | Agent 评测 | AI 质检实验室 | datasetAudit → evalWorkbench | evaluation, model_selection |
| 06 | 多 Agent 架构 | AI 任务控制台 | archCompare → archCompare | multi_agent, evaluation |
| 07 | Agent 安全 | AI 安全运营中心 | securityInvestigation → securityInvestigation | security, tools_mcp |
| 08 | AI 软件开发生命周期 | AI 产品工作室 | interview → projectStudio | product_lifecycle, evaluation |
| 09 | 最终项目 | 项目交付 | simulator → capstone | capstone, product_lifecycle, security, evaluation |

## 各章通用的学习闭环

1. **剧情** — 一个虚构客户、一次具体失败和一份任务简介。对话与插画在布局上分离；对话永远不会覆盖角色面部。
2. **学习** — 来自技术术语表的概念卡牌组、一个交互式演示、一组刻意设置的错误/正确对照，以及关键要点。术语保留英文，并可中英对照。
3. **练习** — 围绕剧情领域进行引导式练习，包含一道新题、明确的步骤、即时反馈、可重复尝试，以及四级渐进提示。
4. **挑战** — 一道采用不同场景和数据集的独立任务；学习者必须迁移运用概念。在数据允许的情况下，接受多种合理设计（例如卡牌组装中可选的会话记忆或邮件确认）。
5. **实验** — 一个真实的本地 Python 模拟，包含可编辑参数、实际 JSON 输出、预期结果、常见错误、验证标准、来源路径，以及一个标注为原生 Claude 的实验（需满足其自身要求）。
6. **复盘** — 基于本章证据的一次一题知识检查、技能图谱更新、盲点总结，以及间隔复习安排。

## 十个章节

### 00 · 工程训练营 — 泄露的请求

**客户：** Mira Solis — Northstar Learning Co-op（虚构）  
**机制：** 请求检查台 — 请求解剖、一道损坏代码的谜题，以及一个本地 Python 请求结构实验。  
**练习：** 构建一条规范的欢迎请求 (`requestComposer`)  
**挑战：** 修复 Harborlight Library 的脚本 (`codePuzzle`)  
**实验：** 实验 00 · 请求解剖实战 — `labs/ch00/simulate.py`

**目标**
- 解释 LLM 能做什么，以及它不会自动知道什么。
- 识别一次 API 请求的组成部分：系统提示词（system prompt）、用户消息（user message）、模型和密钥处理。
- 读懂 JSON，并理解为什么密钥必须保存在服务器端环境变量中。
- 安全地使用终端和 Git，足以运行本地项目并对其做版本管理。
- 修复请求配置并解释这个缺陷。

**学习概念**
- `terminal`
- `python-basic`
- `git`
- `llm`
- `api`
- `client-server`
- `json`
- `token`
- `system-prompt`
- `user-message`
- `environment-variable`

**来源摘要：** 请求结构这一课改编自 Anthropic 的 API 基础课程，并以 cwc-workshops 的 building blocks 所使用的 Messages API 设置为依据。终端、Git 和 Python 基础是为初学者补充的教学内容。

**复盘检查：** 2 道题；反思提示：2 道。

### 01 · Agent 基础 — 停不下来的循环

**客户：** Devon Hale — Wavelength Transit（虚构）  
**机制：** Agent 组装工厂 — 用功能卡牌组装一个 Agent，追踪它的循环，并遵守它的停止条件。  
**练习：** 组装图书馆服务台 Agent (`cardBuilder`)  
**挑战：** 供水热线调度 (`cardBuilder`)  
**实验：** 实验 01 · 有界循环控制台 — `labs/ch01/simulate.py`

**目标**
- 解释单次 LLM 调用与有界 Agent 循环之间的区别。
- 描述推理、行动、观察和停止条件。
- 判断一项任务需要固定工作流还是 Agent。
- 用技术卡牌组装一个安全的 Agent，并解释每张卡牌的作用。

**学习概念**
- `agent`
- `agent-loop`
- `reasoning`
- `action-observation`
- `workflow`
- `prompt-engineering`

**来源摘要：** 循环与工具使用的框架来自 cwc-workshops 的 building blocks 以及 Anthropic Agent SDK Workshop 的引导演示。卡牌工厂和虚构的交通案例是游戏原创改编。

**复盘检查：** 2 道题；反思提示：2 道。

### 02 · 模型选择 — 选错了大脑的预算

**客户：** Priya Nandakumar — Cedar & Finch Legal Aid（虚构）  
**机制：** AI 模型市场 — 对照客户可量化的约束，权衡成本、延迟、质量、上下文和路由。  
**练习：** 选择资助申请摘要模型 (`resourceSelect`)  
**挑战：** 诊所分诊路由 (`resourceSelect`)  
**实验：** 实验 02 · 模型扫描沙盒 — `labs/ch02/simulate.py`

**目标**
- 按能力、成本、延迟、上下文窗口和任务质量比较模型。
- 摒弃“越大越好”的捷径，并用约束条件论证选择。
- 解释为什么模型选择必须在有代表性的评测集上测量。
- 判断何时值得为模型间的请求路由增加复杂度。

**学习概念**
- `model-capability`
- `cost-latency`
- `context-window`
- `quality-evaluation`
- `model-routing`

**来源摘要：** “每美元质量”的框架、评测审计规范以及模型/参数扫描方法都来自 cwc-workshops 的 rightmodel。游戏中的所有模型名称和数字都是虚构的模拟，并非 Anthropic 模型的基准测试结果。

**复盘检查：** 2 道题；反思提示：2 道。

### 03 · 工具与 MCP — 订错房间的工具

**客户：** Luis Ortega — Fieldnote Property Services（虚构）  
**机制：** AI 工具工坊 — 把输入校验、Agent、限定范围的工具和权限检查接入一个节点装置。  
**练习：** 房间预订查询装置 (`nodeBuilder`)  
**挑战：** 发票录入 ERP (`nodeBuilder`)  
**实验：** 实验 03 · 工具调用校验台 — `labs/ch03/simulate.py`

**目标**
- 将 Function Calling（函数调用）与 Tool Calling（工具调用）解释为结构化的请求—结果循环。
- 阅读一份简短的 JSON Schema，并据此校验工具参数。
- 选择最小权限的工具，并把审批放在写操作之前。
- 说明 MCP 标准化了什么，以及它自身并不能保证哪些安全。

**学习概念**
- `function-calling`
- `tool-calling`
- `mcp`
- `json-schema`
- `input-validation`
- `tool-permission`

**来源摘要：** 工具调用循环和结构化参数来自 cwc-workshops 的 building blocks 以及 Anthropic 的 Tool Use 课程。MCP 作为连接标准，来自工作坊的 agent-decomposition 材料；游戏使用本地节点卡，而不是实时 MCP 服务器。

**复盘检查：** 2 道题；反思提示：2 道。

### 04 · 上下文与记忆 — 消失的订单号

**客户：** Aiko Tanabe — Cedarline Insurance（虚构）  
**机制：** 记忆管理实验室 — 调试以假乱真的轨迹：溢出、被遗忘的标识符、过时检索与记忆污染。  
**练习：** Cedarline 客服分诊板 (`triage`)  
**挑战：** Bluebird 理赔记忆实验室 (`simulator`)  
**实验：** 实验 04 · 记忆与上下文实验室 — `labs/ch04/simulate.py`

**目标**
- 解释上下文、会话、短期记忆与长期记忆之间的区别。
- 从轨迹中诊断 Token 溢出和标识符丢失。
- 使用摘要、检索过滤器和明确的记忆写入规则。
- 识别记忆污染和过期数据的失败模式。

**学习概念**
- `context-engineering`
- `context-window`
- `session`
- `memory`
- `retrieval`
- `summarization`
- `memory-pollution`

**来源摘要：** 记忆工具与上下文编辑实验改编自 cwc-workshops 的 building blocks 和 Agents That Remember。打包的 Managed Agents 记忆存储与 Dreaming 服务明确不在本地重现。

**复盘检查：** 2 道题；反思提示：2 道。

### 05 · Agent 评测 — 只通过过一次的演示

**客户：** Wen Zhou — Anchorstone Credit Union（虚构）  
**机制：** AI 质检实验室 — 审计一套糟糕的测试集，组装更合适的数据集，并对比基线与改动后的 Agent 配置。  
**练习：** 审计退款评测集 (`datasetAudit`)  
**挑战：** 改约 Agent 质量门 (`evalWorkbench`)  
**实验：** 实验 05 · 评测门运行器 — `labs/ch05/simulate.py`

**目标**
- 解释评测、测试用例、Ground Truth（标准答案）和回归测试。
- 识别有缺陷的评测用例：歧义、标签泄露、重复和覆盖缺失。
- 比较确定性评分器与 LLM-as-a-Judge。
- 在同一数据集上衡量配置改动，而不是信任一次演示。

**学习概念**
- `evaluation`
- `test-cases`
- `evaluation-dataset`
- `ground-truth`
- `regression-testing`
- `llm-as-a-judge`
- `deterministic-evaluation`
- `evaluation-metrics`

**来源摘要：** 六种变体的 eval-driven 工作坊和 rightmodel 的评测审计清单是主要来源。游戏的数据集和配置均为虚构且确定性的；不会运行 Managed Agent 或付费评审模型。

**复盘检查：** 2 道题；反思提示：2 道。

### 06 · 多 Agent 架构 — 舰桥上的船长太多了

**客户：** Sasha Miller — Pinecrest Emergency Network（虚构）  
**机制：** AI 任务控制台 — 对照质量、延迟、成本和依赖约束，比较单 Agent 与多 Agent 设计。  
**练习：** Pinecrest 架构评审会 (`archCompare`)  
**挑战：** Mercer Rail 任务控制台 (`archCompare`)  
**实验：** 实验 06 · 任务控制台模拟器 — `labs/ch06/simulate.py`

**目标**
- 解释编排器（Orchestrator）、工作智能体（Worker Agent）、并行执行、任务分解、协调成本和失败传播。
- 根据任务形态和明确限制，选择单 Agent 或多 Agent 设计。
- 解释为什么更多 Agent 可能更慢、更贵，也更不可靠。
- 识别何时固定工作流就足够。

**学习概念**
- `multi-agent`
- `orchestrator`
- `worker-agent`
- `parallel-execution`
- `task-decomposition`
- `coordination-cost`
- `failure-propagation`

**来源摘要：** 任务分解与生产级多 Agent 模式来自 cwc-workshops 的 agent-decomposition 和 production-ready-agent，并由 Anthropic Cookbooks 的编排器/工作者（orchestrator/worker）模式补充。游戏中的对比数字是虚构的模拟数据。

**复盘检查：** 2 道题；反思提示：2 道。

### 07 · Agent 安全 — 改变了规则的那封邮件

**客户：** Amara Osei — Brightline Home Care（虚构）  
**机制：** AI 安全运营中心 — 调查虚构证据，标出有风险的权限与不可信输入，然后落实具体防护措施。  
**练习：** Brightline 邮件分拣审查 (`securityInvestigation`)  
**挑战：** Kestrel HR 文件助手 (`securityInvestigation`)  
**实验：** 实验 07 · 安全沙箱回放 — `labs/ch07/simulate.py`

**目标**
- 识别不可信内容中的直接与间接提示注入。
- 识别过宽的权限与潜在数据泄露。
- 应用最小权限、输入/输出校验、沙箱、审计日志和人工审批。
- 解释为什么审计日志是检测性控制，而不是预防性控制。

**学习概念**
- `prompt-injection`
- `data-leakage`
- `least-privilege`
- `sandbox`
- `human-in-the-loop`
- `tool-approval`
- `data-privacy`
- `input-validation`

**来源摘要：** 安全审查流程改编自 Claude Cookbooks 的 Managed Agents 安全审查与人工参与审批门，以及 cwc-workshops 在 Deal Desk 中的带门控工具调用。本游戏中的所有事件和数据均为虚构，且在本地运行。

**复盘检查：** 2 道题；反思提示：2 道。

### 08 · AI 软件开发生命周期 — 要一个 AI 东西的客户

**客户：** Jonah Reyes — Moss & Mortar（虚构）  
**机制：** AI 产品工作室 — 开展发现，将需求转化为可测试的简报，做出设计选择，并决定如何安全上线。  
**练习：** 访谈 Northgate Tutoring 的 Tessa (`interview`)  
**挑战：** Parkline 诊所产品工作室 (`projectStudio`)  
**实验：** 实验 08 · 产品就绪度审计器 — `labs/ch08/simulate.py`

**目标**
- 开展客户访谈，挖掘真实需求与冲突。
- 把含糊的请求转化为可测试的需求与验收标准。
- 把需求与系统设计、原型、评测、部署、监控和迭代串联起来。
- 选择安全试点和反馈回路，而不是大范围上线。

**学习概念**
- `customer-discovery`
- `requirements`
- `technical-spec`
- `system-design`
- `prototype`
- `deployment`
- `monitoring`
- `iteration`

**来源摘要：** 从访谈、规格到可验证应用的流程改编自 cwc-workshops 的 How We Claude Code。验收标准采用了同一仓库中 eval 驱动和可验证组件的思路。访谈与产品案例均为原创。

**复盘检查：** 2 道题；反思提示：2 道。

### 09 · 最终项目 — Afterschool AI OS

**客户：** Elaine Brooks 校长 — Harborlight Afterschool Collaborative（虚构）  
**机制：** 项目交付 — 交付一个可本地运行的虚构课后服务机构 AI 操作系统原型，包含七个模块、安全防护措施和一道评测关卡。  
**练习：** Riverside 音乐学校就绪审查 (`simulator`)  
**挑战：** 构建 Afterschool AI OS (`capstone`)  
**实验：** 实验 09 · Afterschool AI OS 就绪检查 — `labs/ch09/simulate.py`

**目标**
- 将报名、家长沟通、排课、合规、文档、AI 评测和数据安全整合到同一个系统中。
- 采用基于角色的访问控制、数据最小化、人工审批、审计日志和评测关卡。
- 使用完全虚构的记录操作该原型。
- 交付可导出的系统设计、评测报告和安全检查清单。

**学习概念**
- `afterschool-ai-os`
- `system-design`
- `data-privacy`
- `least-privilege`
- `human-in-the-loop`
- `evaluation`
- `monitoring`

**来源摘要：** 最终项目是一个原创的集成场景，建立在 cwc-workshops 的 on-call/managed-agent 与 production-agent 模式，以及 Claude Cookbooks 的安全审查和 HITL 模式之上。它不是 Anthropic 的官方产品或认证。

**复盘检查：** 3 道题；反思提示：3 道。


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

38 张卡牌，分为 8 个类别：模型卡牌、工具卡牌、记忆卡牌、架构卡牌、评测卡牌、安全卡牌、问题卡牌、客户需求卡牌。每张卡牌包含名称、中文标签、插画/图标、技术定义、功能、输入、输出、局限、成本 / 复杂度，以及使用示例。

## 术语表与语言规则

游戏在 `curriculum/glossary.json` 中收录了 65 个技术术语。界面与普通控件使用中文（例如 `开始`、`继续学习`、`练习`、`挑战`、`实验`、`复盘`、`运行`、`下一步`、`返回`、`提交`、`提示`）。技术术语保留英文，并可中英对照；教学说明以中文为主，同时保留英文技术术语。

## 数据驱动结构

- 章节内容：`curriculum/chapters/chXX.json`（实际文件位于 `curriculum/chapters/`）。
- 卡牌、术语表、诊断、教程、来源：`curriculum/*.json`。
- 模拟实验：`labs/chXX/simulate.py`，登记在 `labs/manifest.json`。
- 设置与进度逻辑：`public/js/progress.js`（纯规则）、`public/js/app.js`（本地持久化）。
- 原生 Claude 与 DeepSeek 的边界：章节实验元数据以及 `server/server.mjs`。
