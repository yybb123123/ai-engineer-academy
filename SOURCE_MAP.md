# 来源映射 — AI Engineer Academy

> **独立教育改编。** 本项目不是 Anthropic 官方培训产品，生成的说明不得被呈现为 Anthropic 撰写的课程材料。

本文件由 `scripts/export_docs.mjs` 根据 `curriculum/sources.json` 和 `curriculum/chapters/*.json` 生成。每一章都指向上游仓库中一个经过实际检查的真实文件。游戏自身的场景、名称、模型配置、数值示例和客户记录均为虚构教学材料。

## 上游仓库与许可证

- **Game-Anything** (`HKUDS/Game-Anything`) — [https://github.com/HKUDS/Game-Anything](https://github.com/HKUDS/Game-Anything) — commit `5583153eb942ab2e9d895acaa24a727dfe5f70c8` — **MIT** — 本地：`~/Projects/AI-Engineering-Game-Lab/game-anything（本地已有，未修改）`
- **cwc-workshops** (`anthropics/cwc-workshops`) — [https://github.com/anthropics/cwc-workshops](https://github.com/anthropics/cwc-workshops) — commit `2c65d16c6de16f8f24117d539a712ea706b5dee7` — **Apache-2.0** — 本地：`sources/cwc-workshops`
- **Agent SDK Workshop** (`anthropics/agent-sdk-workshop`) — [https://github.com/anthropics/agent-sdk-workshop](https://github.com/anthropics/agent-sdk-workshop) — commit `a273fbe2b3776d84cf29f025927d71dcc0982c9f` — **Apache-2.0** — 本地：`sources/agent-sdk-workshop`
  - 边界：Claude Agent SDK 实验需要 Anthropic SDK/API，不会悄悄改写成 DeepSeek 调用。
- **Anthropic Courses** (`anthropics/courses`) — [https://github.com/anthropics/courses](https://github.com/anthropics/courses) — commit `f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77` — **CC-BY-NC-4.0** — 本地：`sources/courses`
  - 许可证说明：Attribution-NonCommercial 4.0（署名—非商业性使用 4.0）。本课程属于非商业性教育改编，未复制原课程文本以替代原课程。
- **Claude Cookbooks** (`anthropics/claude-cookbooks`) — [https://github.com/anthropics/claude-cookbooks](https://github.com/anthropics/claude-cookbooks) — commit `6456e20168a6041444f863c702f8b742497b27a1` — **MIT** — 本地：`sources/claude-cookbooks`
- **Jane Street Agent Skills — Socratic Tutor** (`janestreet/agent_skills`) — [https://github.com/janestreet/agent_skills](https://github.com/janestreet/agent_skills) — commit `45a7e47ad18b692e0df94df5619bc38b482f3d51` — **MIT** — 本地：`sources/agent_skills`

除非明确标注为官方来源，游戏中的所有场景、客户、模型、成本、基准、学校记录、姓名和对话均为虚构教学材料。成本、延迟和质量数字均为模拟教学假设，而非 Anthropic 的基准。模拟实验的输出绝不会被呈现为实时 API 结果。

### 主要来源与补充来源

- `cwc-workshops` 是 Agent 构建模块、评测、模型选择、记忆/上下文、多 Agent 架构、工具/MCP 模式、部署和产品工作流方面的**主要工作坊来源**。其 README 说明这些工作坊材料不由 Anthropic 维护，也不接受贡献。
- `courses` 补充初学者 API 基础（第 00 章）以及工具使用/提示词评测课程。其许可证为 **CC-BY-NC-4.0**；请将本改编视为非商业性教育材料。
- `agent-sdk-workshop` 提供补充的 Agent 循环、工具、子 Agent 和记忆示例。其原语是 Claude Agent SDK 特有的，**不会**在 DeepSeek 上重新实现。
- `claude-cookbooks` 提供补充的编排器/工作者、安全审查和人工参与（human-in-the-loop）模式。原始安全审查 notebook 是一个 Managed Agents 工作流。
- `agent_skills`（Jane Street）提供苏格拉底式辅导方法：0–5 级技能、简短诊断、一次一个主问题、凭表现获得的进度，以及间隔复习。
- `Game-Anything` 提供轻量纯 ESM 游戏技术栈约定、本地服务理念、Game-Anything manifest/CLI 研究，以及 Playwright 验证方法。未复制任何 Game-Anything 游戏或美术资源。

## 逐章来源追溯

### 00 · 工程训练营

- 机制：请求检查台
- 客户（虚构）：Mira Solis — Northstar Learning Co-op（虚构）
- 摘要：请求结构这一课改编自 Anthropic 的 API 基础课程，并以 cwc-workshops 的 building blocks 所使用的 Messages API 设置为依据。终端、Git 和 Python 基础是为初学者补充的教学内容。
- 来源引用：
  - **Anthropic Courses — Anthropic API fundamentals — Getting started, Messages format, Parameters**  
    路径：`anthropic_api_fundamentals/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/anthropic_api_fundamentals/README.md)  
    使用要点：API 密钥设置；Messages 格式；system/user 角色；模型参数  
    官方内容：官方课程定义了本章作为主干的 API 密钥设置与请求流程。  
    游戏改编：游戏把这些相同的概念重新演绎为一家虚构学习合作社里的修复场景；所有对话和错误均为原创。  
    新增教学补充：为尚未参与过代码项目的学习者补充了终端、Git 和 Python 基础入门内容。
  - **cwc-workshops — Building Blocks — a code-along**  
    路径：`building-blocks/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/building-blocks/README.md)  
    使用要点：Messages API；从环境变量读取 API 密钥；单行参数改动  
    官方内容：工作坊的环境搭建和 Python 环境说明，确立了与实验相同的“本地优先”节奏。  
    游戏改编：客户端密钥与角色提示词相冲突，是一个虚构的课堂事件，并非官方工作坊场景。  
    新增教学补充：JSON、Token 和客户端/服务器相关解释是简洁的教学注释，而非工作坊原文照录。

### 01 · Agent 基础

- 机制：Agent 组装工厂
- 客户（虚构）：Devon Hale — Wavelength Transit（虚构）
- 摘要：循环与工具使用的框架来自 cwc-workshops 的 building blocks 以及 Anthropic Agent SDK Workshop 的引导演示。卡牌工厂和虚构的交通案例是游戏原创改编。
- 来源引用：
  - **cwc-workshops — Building Blocks — code execution and tool loops**  
    路径：`building-blocks/01_code_execution.py`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/building-blocks/01_code_execution.py)  
    使用要点：模型可以使用工具并观察结果；把代码执行作为一种行动；循环持续到任务完成  
    官方内容：官方工作坊演示了模型在 Messages API 流程中决定使用工具并观察结果。  
    游戏改编：游戏把循环简化为卡牌约束和一个虚构的工单台；Token 计费与工具追踪均为模拟。  
    新增教学补充：工作流与 Agent 的框架对比以及“决策—观察”术语，是简洁的教学注释。
  - **Agent SDK Workshop — Agent SDK Workshop — Guided demo**  
    路径：`01-guided-demo/GUIDE.md`  
    原始来源：[GitHub](https://github.com/anthropics/agent-sdk-workshop/blob/a273fbe2b3776d84cf29f025927d71dcc0982c9f/01-guided-demo/GUIDE.md)  
    使用要点：Agent 配置可切换工具、子 Agent 和记忆；同一个 Agent 在多次运行中持续改进  
    官方内容：官方工作坊每次只通过一个明确的开关来教授 Agent 行为。  
    游戏改编：游戏把这些开关转化为 Agent 组装工厂中的卡牌，并虚构了一个交通调度任务。  
    新增教学补充：关于停止条件和成本意识的提示是额外补充的教学指导。

### 02 · 模型选择

- 机制：AI 模型市场
- 客户（虚构）：Priya Nandakumar — Cedar & Finch Legal Aid（虚构）
- 摘要：“每美元质量”的框架、评测审计规范以及模型/参数扫描方法都来自 cwc-workshops 的 rightmodel。游戏中的所有模型名称和数字都是虚构的模拟，并非 Anthropic 模型的基准测试结果。
- 来源引用：
  - **cwc-workshops — Picking the Right Model — audit and sweep**  
    路径：`rightmodel/.claude/skills/eval-audit-and-sweep/references/sweep.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/rightmodel/.claude/skills/eval-audit-and-sweep/references/sweep.md)  
    使用要点：扫描模型/thinking/effort 组合网格；测量通过率、成本、延迟；比较每美元质量和每秒质量  
    官方内容：工作坊的这个技能描述了如何为真实评测做监测，并根据测量维度给出建议。  
    游戏改编：游戏使用虚构市场和确定性的模拟结果，因此不需要任何付费 API 调用。  
    新增教学补充：上下文窗口、路由以及“最大不一定最好”的框架是补充的初学者注释。
  - **cwc-workshops — Picking the Right Model — eval health audit**  
    路径：`rightmodel/.claude/skills/eval-audit-and-sweep/references/audit.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/rightmodel/.claude/skills/eval-audit-and-sweep/references/audit.md)  
    使用要点：在信任一次扫描之前，先审计任务集和评分器；区分测量噪声与能力差异；报告质量时同时报告成本和延迟  
    官方内容：这份审计清单列出了任务含糊、标签泄漏和指标混淆等陷阱。  
    游戏改编：游戏把这份清单转化为学习者在模型市场中的决策；数据仅作示意。  
    新增教学补充：游戏中没有复制任何基准排行榜或真实价格。

### 03 · 工具与 MCP

- 机制：AI 工具工坊
- 客户（虚构）：Luis Ortega — Fieldnote Property Services（虚构）
- 摘要：工具调用循环和结构化参数来自 cwc-workshops 的 building blocks 以及 Anthropic 的 Tool Use 课程。MCP 作为连接标准，来自工作坊的 agent-decomposition 材料；游戏使用本地节点卡，而不是实时 MCP 服务器。
- 来源引用：
  - **cwc-workshops — Building Blocks — Programmatic tool calling and tool search**  
    路径：`building-blocks/02_programmatic_tools.py`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/building-blocks/02_programmatic_tools.py)  
    使用要点：工具通过结构化输入进行声明和调用；可以在代码中编排大量工具调用；工具定义会占用上下文  
    官方内容：官方工作坊演示了工具声明，以及针对 Messages API 的 tool_use/tool_result 流程。  
    游戏改编：游戏的节点装置和虚构调度案例在不产生付费调用的情况下展示了同样的形态。  
    新增教学补充：Schema 校验、最小权限与 MCP 基础知识是简洁的教学补充。
  - **Anthropic Courses — Tool Use**  
    路径：`tool_use/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/tool_use/README.md)  
    使用要点：工具使用概览；结构化输出；完整工具工作流；工具选择  
    官方内容：官方课程讲解了 Schema、工具工作流和多工具对话。  
    游戏改编：游戏挑战使用模拟的日历和发票工具，而不是外部服务。  
    新增教学补充：MCP 的讲解保持在高层次，并未声称本地节点装置是 MCP 客户端。
  - **cwc-workshops — StockPilot — Compose multi-agent systems with Skills and MCP**  
    路径：`agent-decomposition/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/agent-decomposition/README.md)  
    使用要点：将 MCP 作为生产环境的数据访问模式；工具与技能作为相互独立的能力  
    官方内容：工作坊把 MCP 作为更大 Agent 系统中的数据访问能力加以介绍。  
    游戏改编：游戏只解释概念并模拟本地工具 Schema；不会启动 MCP 服务器。  
    新增教学补充：本章不重现 Managed Agents 沙箱。

### 04 · 上下文与记忆

- 机制：记忆管理实验室
- 客户（虚构）：Aiko Tanabe — Cedarline Insurance（虚构）
- 摘要：记忆工具与上下文编辑实验改编自 cwc-workshops 的 building blocks 和 Agents That Remember。打包的 Managed Agents 记忆存储与 Dreaming 服务明确不在本地重现。
- 来源引用：
  - **cwc-workshops — Building Blocks — Memory tool + context editing**  
    路径：`building-blocks/06_memory.py`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/building-blocks/06_memory.py)  
    使用要点：客户端记忆文件；从上下文中清除旧工具结果；记忆操作免于被清除  
    官方内容：工作坊展示了会话 1 写入记忆、全新会话 2 读取记忆，同时旧工具结果被清除。  
    游戏改编：游戏把它简化为可见的上下文条和确定性的故障分诊，并使用虚构保险案例。  
    新增教学补充：短期与长期记忆、来源追溯和记忆污染是面向初学者的教学说明。
  - **cwc-workshops — Agents That Remember — Memory stores and Dreaming**  
    路径：`agents-that-remember/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/agents-that-remember/README.md)  
    使用要点：跨会话记忆存储；Dreaming 整合；需要 Managed Agents 预览访问权限  
    官方内容：工作坊演示了 Claude Managed Agents 上的持久记忆原语。  
    游戏改编：游戏使用本地确定性模拟器，并不声称重现 Managed Agents 的记忆或 Dreaming。  
    新增教学补充：不包含真实对话记录或记忆存储。

### 05 · Agent 评测

- 机制：AI 质检实验室
- 客户（虚构）：Wen Zhou — Anchorstone Credit Union（虚构）
- 摘要：六种变体的 eval-driven 工作坊和 rightmodel 的评测审计清单是主要来源。游戏的数据集和配置均为虚构且确定性的；不会运行 Managed Agent 或付费评审模型。
- 来源引用：
  - **cwc-workshops — Eval-Driven Agent Development**  
    路径：`eval-driven-agent-development/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/eval-driven-agent-development/README.md)  
    使用要点：十项任务的评测套件；两层评分器：程序化指标 + LLM 评审；迭代 Prompt/Agent 并衡量每次改动  
    官方内容：工作坊定义任务、运行不同变体，并使用分层评分器评估幻灯片生成行为。  
    游戏改编：游戏把它简化为一个虚构的预约 Agent，并使用基于浏览器的确定性评分器。  
    新增教学补充：基线/改动配置的对比和数据集整理步骤是本游戏特有的教学设计。
  - **cwc-workshops — Picking the Right Model — eval health audit**  
    路径：`rightmodel/.claude/skills/eval-audit-and-sweep/references/audit.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/rightmodel/.claude/skills/eval-audit-and-sweep/references/audit.md)  
    使用要点：含糊的成功标准；Ground Truth 错误；标签泄露；难度余量；双向覆盖  
    官方内容：审计清单说明了有缺陷的任务和评分器如何让看似自信的数字产生误导。  
    游戏改编：游戏把若干检查转化为使用虚构客服案例的动手审计。  
    新增教学补充：练习中的退款示例是虚构的；只有审计类别是改编的。
  - **Anthropic Courses — Prompt evaluations**  
    路径：`prompt_evaluations/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/prompt_evaluations/README.md)  
    使用要点：人工评分与代码评分的评测；Promptfoo；模型评分的评测  
    官方内容：课程在九节课中介绍代码评分和模型评分。  
    游戏改编：游戏使用自己的确定性评分器，不运行 Promptfoo。  
    新增教学补充：未添加 Promptfoo 依赖。

### 06 · 多 Agent 架构

- 机制：AI 任务控制台
- 客户（虚构）：Sasha Miller — Pinecrest Emergency Network（虚构）
- 摘要：任务分解与生产级多 Agent 模式来自 cwc-workshops 的 agent-decomposition 和 production-ready-agent，并由 Anthropic Cookbooks 的编排器/工作者（orchestrator/worker）模式补充。游戏中的对比数字是虚构的模拟数据。
- 来源引用：
  - **cwc-workshops — StockPilot — Compose multi-agent systems with Skills and MCP**  
    路径：`agent-decomposition/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/agent-decomposition/README.md)  
    使用要点：拆解过度膨胀的 Agent；Skills + 代码执行 + 位置恰当的 subagent；每次改动后运行 eval（评测）  
    官方内容：该工作坊拆解一个遗留库存 Agent，并用 eval 衡量改进。  
    游戏改编：游戏要求学习者在做出决定前先比较架构；数值结果经过简化，只是教学假设。  
    新增教学补充：协调成本与失败传播被写成明确的初学者提示。
  - **cwc-workshops — Deal Desk — Claude Managed Agents workshop**  
    路径：`production-ready-agent/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/production-ready-agent/README.md)  
    使用要点：协调器并行委派给四个研究子 Agent；带审批门控的工具调用；被评分的投资论点  
    官方内容：该工作坊展示了一个真实的多 Agent 协调器/工作者（coordinator/worker）拓扑，包含 MCP 与审批门。  
    游戏改编：游戏中的架构卡片只展示形态，不调用 Managed Agents。  
    新增教学补充：游戏补充了失败传播，以及“不要默认使用多 Agent”的纪律。
  - **Claude Cookbooks — Building Effective Agents — orchestrator/workers and latency patterns**  
    路径：`patterns/agents/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/claude-cookbooks/blob/6456e20168a6041444f863c702f8b742497b27a1/patterns/agents/README.md)  
    使用要点：提示链（prompt chaining）与路由；编排器-子 Agent；延迟压力与预算下的多 Agent 团队  
    官方内容：该 Cookbook 包含常见工作流与多 Agent 模式的参考 notebook。  
    游戏改编：游戏使用这些模式的名称与权衡问题，不使用 notebook 中的代码。  
    新增教学补充：所有模拟数字与任务案例均为原创。

### 07 · Agent 安全

- 机制：AI 安全运营中心
- 客户（虚构）：Amara Osei — Brightline Home Care（虚构）
- 摘要：安全审查流程改编自 Claude Cookbooks 的 Managed Agents 安全审查与人工参与审批门，以及 cwc-workshops 在 Deal Desk 中的带门控工具调用。本游戏中的所有事件和数据均为虚构，且在本地运行。
- 来源引用：
  - **Claude Cookbooks — Review your agents' sessions for security issues**  
    路径：`managed_agents/CMA_agent_security_review.ipynb`  
    原始来源：[GitHub](https://github.com/anthropics/claude-cookbooks/blob/6456e20168a6041444f863c702f8b742497b27a1/managed_agents/CMA_agent_security_review.ipynb)  
    使用要点：检测白名单之外的主机；检测未获授权的凭证；检测未经批准的数据目的地；检测遵循植入指令的行为；事后结合证据进行审查  
    官方内容：该 Cookbook 审查 Agent 会话记录中的策略违规与提示注入。  
    游戏改编：游戏把审查类别转化为虚构的证据卡和修复选项；不使用真实日志。  
    新增教学补充：本章关于提示注入、沙箱和最小权限的初学者定义属于教学说明。
  - **Claude Cookbooks — Gate: human-in-the-loop with custom tools**  
    路径：`managed_agents/CMA_gate_human_in_the_loop.ipynb`  
    原始来源：[GitHub](https://github.com/anthropics/claude-cookbooks/blob/6456e20168a6041444f863c702f8b742497b27a1/managed_agents/CMA_gate_human_in_the_loop.ipynb)  
    使用要点：自定义工具请求人工决策；升级模糊不清的案例；记录决策并转交审批  
    官方内容：该 Cookbook 用 decide() 和 escalate() 自定义工具以及人工审查路径，搭建了一个费用审批器。  
    游戏改编：游戏使用虚构的家长消息与 HR 文档审批门，而不是费用审批。  
    新增教学补充：“审批疲劳”这一警示作为设计说明补充进来。
  - **cwc-workshops — Deal Desk — gated tool calls and MCP**  
    路径：`production-ready-agent/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/production-ready-agent/README.md)  
    使用要点：流式 UI 中的带门控工具调用；MCP + Vault；协调器与研究子 Agent  
    官方内容：该工作坊在一个托管的多 Agent 应用中使用需审批门控的工具调用。  
    游戏改编：本地游戏只模拟审批与权限决策，并未实现 Vault 或 MCP。  
    新增教学补充：不包含生产级部署或云基础设施。

### 08 · AI 软件开发生命周期

- 机制：AI 产品工作室
- 客户（虚构）：Jonah Reyes — Moss & Mortar（虚构）
- 摘要：从访谈、规格到可验证应用的流程改编自 cwc-workshops 的 How We Claude Code。验收标准采用了同一仓库中 eval 驱动和可验证组件的思路。访谈与产品案例均为原创。
- 来源引用：
  - **cwc-workshops — How We Claude Code — interview to spec, design explorations, verifiable app**  
    路径：`how-we-claude-code/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/how-we-claude-code/README.md)  
    使用要点：访谈驱动的规格；发散式视觉方向；可验证组件架构；运行时验证契约  
    官方内容：该工作坊的三个阶段将一个开放式的想法，经由书面规格和设计，推进到带运行时检查的可运行应用。  
    游戏改编：游戏将这些阶段转化为包含虚构客户的发现与交付看板；它不调用 Claude Code。  
    新增教学补充：SDLC 术语以及监控/迭代回路是补充的教学说明。
  - **cwc-workshops — Eval-Driven Agent Development**  
    路径：`eval-driven-agent-development/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/eval-driven-agent-development/README.md)  
    使用要点：对照测试套件迭代不同变体；用证据决定改进方向  
    官方内容：该工作坊用固定测试套件衡量不同的 Agent 变体。  
    游戏改编：游戏把同样的“先测试再上线”规则应用到虚构诊所试点中。  
    新增教学补充：交付审查评分标准与试点监控清单均为原创。

### 09 · 最终项目

- 机制：项目交付
- 客户（虚构）：Elaine Brooks 校长 — Harborlight Afterschool Collaborative（虚构）
- 摘要：最终项目是一个原创的集成场景，建立在 cwc-workshops 的 on-call/managed-agent 与 production-agent 模式，以及 Claude Cookbooks 的安全审查和 HITL 模式之上。它不是 Anthropic 的官方产品或认证。
- 来源引用：
  - **cwc-workshops — Ship Your First Managed Agent**  
    路径：`ship-your-first-managed-agent/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/ship-your-first-managed-agent/README.md)  
    使用要点：带工具的单 Agent；多 Agent 调查；记忆存储；文件输出  
    官方内容：该工作坊在 Claude Managed Agents 上构建一个 on-call Agent 团队，包含 runbook、记忆和事后复盘。  
    游戏改编：本游戏把该架构转化为一个虚构的课后服务运营控制台，并使用本地确定性数据。  
    新增教学补充：七个模块的课程和所有客户场景均为原创。
  - **cwc-workshops — Deal Desk — production-ready multi-agent workflow**  
    路径：`production-ready-agent/README.md`  
    原始来源：[GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/production-ready-agent/README.md)  
    使用要点：协调者与专家；带门禁的工具调用；流式事件 UI；按结果评分的方案  
    官方内容：该工作坊展示了一个面向生产的 Agent 团队，包含明确的审批和结果。  
    游戏改编：本游戏的控制台用虚构数据模拟审批、审计记录和评测关卡。  
    新增教学补充：不包含实时 Managed Agents、云部署或付费数据库。
  - **Claude Cookbooks — Review your agents' sessions for security issues**  
    路径：`managed_agents/CMA_agent_security_review.ipynb`  
    原始来源：[GitHub](https://github.com/anthropics/claude-cookbooks/blob/6456e20168a6041444f863c702f8b742497b27a1/managed_agents/CMA_agent_security_review.ipynb)  
    使用要点：事后审查；检测未经批准的接收者；检测对预置指令的遵循  
    官方内容：该 cookbook 在 Agent 会话结束后审查其中的策略违规。  
    游戏改编：本游戏的安全模块验证简化的虚构审计条目，并防止使用真实儿童数据。  
    新增教学补充：课后服务合规提醒规则和数据字段均为虚构的教学材料。

## 实验来源映射与原生边界

| 章 | 实验 / 参考路径 | 原生要求 | DeepSeek 边界 |
|---|---|---|---|
| ch00 | `anthropic_api_fundamentals/01_getting_started.ipynb` | Python 3.10+, jupyter, anthropic 包, shell 中的 ANTHROPIC_API_KEY | 本应用从不代理 Anthropic 请求。原版 notebook 由你在游戏之外使用自己的密钥运行。DeepSeek 并不被呈现为 Anthropic SDK 实验的替代品。 |
| ch01 | `building-blocks/01_code_execution.py` | Python 3.10+, anthropic-agent-sdk / Claude Agent SDK, ANTHROPIC_API_KEY | Claude Agent SDK 使用 Claude 特有的原语运行 Agent，例如 AgentDefinition、hooks 和 MCP 服务器。DeepSeek 不能被呈现为这些原语的直接替代品。循环模拟是厂商中立的，并且明确标注为模拟。 |
| ch02 | `rightmodel/.claude/skills/eval-audit-and-sweep/references/sweep.md` | Claude Code, eval-audit-and-sweep 技能, Anthropic API 访问权限, 可供扫描的真实评测套件 | 原版扫描测量的是真实 Claude 模型和推理参数。它无法用 DeepSeek 或虚构市场的数字复现。本游戏不声称模拟排名与任何真实服务商一致。 |
| ch03 | `building-blocks/02_programmatic_tools.py` | Anthropic API 密钥, anthropic SDK, Python 3.10+, Claude 专用的 tool_use 支持 | 原版的 Programmatic Tool Calling 功能使用 Claude 专用的 `allowed_callers` 和代码执行工具。MCP 服务器可以暴露工具，但本应用不运行任何 MCP 会话。不能声称 DeepSeek 能替代这些功能。本章的本地 Schema 校验器是可移植的教学模拟，不是 Anthropic 的工具调用运行。 |
| ch04 | `building-blocks/06_memory.py` | Anthropic API 密钥, anthropic SDK, Beta 版上下文管理访问权限, 用于 agents-that-remember：Managed Agents + Dreaming 预览访问权限 | Memory 工具、上下文编辑、Managed Agents 记忆存储和 Dreaming 都是 Claude 平台功能。DeepSeek 无法替代它们，本应用也不会模拟这些 API。本地模拟只教授背后的设计取舍。 |
| ch05 | `eval-driven-agent-development/README.md` | Node.js 22+, ant CLI 1.6+, Docker, Anthropic API 密钥, Claude Managed Agents 访问权限 | 原版会运行 Managed Agents 和一个 PPTX 渲染镜像。本项目不安装 Docker，也不发起 Anthropic 调用。DeepSeek 无法替代 Claude Agent 的幻灯片生成器或 Managed Agents 工作流。本地确定性评分器只是一个可移植的教学模拟。 |
| ch06 | `agent-decomposition/README.md` | Managed Agents 访问权限, ant CLI, uv, Anthropic API 密钥, Python 3.10+ | 原始版本使用 Claude Managed Agents、已部署的 Agent 和实时 eval，无法用 DeepSeek 运行。本地模拟只用于讲解协调方面的权衡。 |
| ch07 | `managed_agents/CMA_agent_security_review.ipynb` | Anthropic API 密钥, Managed Agents beta 版访问权限, anthropic 1.13+, Python 3.11+, 审查预算 | 官方 Cookbook 使用 Managed Agents 工作流和 Claude 模型审查真实会话日志。它无法用 DeepSeek 忠实复现，而且它是检测性工作流，不是预防性审批门。游戏的本地模拟是合成的。 |
| ch08 | `how-we-claude-code/README.md` | Claude Code, 第 3 阶段需要 Bun + Vite + React | 该工作流围绕 Claude Code 和 Agent 化产品工作流设计。游戏不运行 Claude Code，也不复现其 React 验证应用。不能把 DeepSeek 说成该工作流的即插即用替代品；本地的就绪度实验是独立的教学模拟。 |
| ch09 | `ship-your-first-managed-agent/README.md` | Python 3.10+, Streamlit, Claude Code, Anthropic API key, Claude Managed Agents 访问权限 | 原版使用 Managed Agents、记忆存储和 PDF 输出构建一个 on-call Agent 团队。DeepSeek 无法替代这些平台功能，本项目也不会部署或调用它们。本游戏的就绪检查是一个独立的本地模拟。 |

可运行的模拟实验位于 `labs/chXX/simulate.py`。它们是本地 Python 脚本，并明确标注 `simulated: true`。本应用不会执行原始 Anthropic 实验。原生 Claude 实验需要其自身的 Anthropic 环境；DeepSeek 绝不会被呈现为 Claude Agent SDK 或 Managed Agents 的替代品。

## Game-Anything 验证说明

本地 Game-Anything 检出已在 commit `5583153eb942ab2e9d895acaa24a727dfe5f70c8`（MIT）上检查过。本项目刻意保留自己的 Node 服务器，因为学习应用需要 `/api/lab/run`、`/api/status` 以及可选的 DeepSeek 导师代理。Game-Anything CLI 的 `ga serve` 和浏览器测试装置围绕一个冻结的 Game-Anything 游戏文件夹构建，不会挂载本应用的服务器 API。`ga doctor` 还会报告本地软件包、内置浏览器和宿主技能检查，而本环境并未安装这些内容（见 `tests/evidence/ga-doctor.log`）。因此我们使用真实的 Playwright/Chrome 浏览器测试套件，覆盖 Open Graph 风格的流程并保留证据文件，而不是声称 `ga validate` 已通过。

## 署名与许可证文件

上游许可证文本已复制到 `licenses/` 下。参见 `THIRD_PARTY_NOTICES.md` 以及游戏中的“来源”界面。本项目不使用真实的儿童信息；游戏中的每个学校、学生、家长、教职员工、模型、基准、价格、延迟和质量数字都是虚构教学数据，除非明确描述为官方来源。
