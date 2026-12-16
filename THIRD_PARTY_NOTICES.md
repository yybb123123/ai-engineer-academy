# 第三方声明与署名

本项目是独立的教育改编项目，不是 Anthropic 官方产品、工作坊、认证或培训。上游作品不由 Anthropic 维护。原始仓库、commit、文件及所用知识点的对应关系见 [SOURCE_MAP.md](./SOURCE_MAP.md)。许可证正文复制在 `licenses/` 中，以确保所需声明随项目一同分发。

## 组件

| 组件 | 来源 | 许可证 | 使用方式 | 本地许可证 |
|---|---|---|---|---|
| Game-Anything | [HKUDS/Game-Anything](https://github.com/HKUDS/Game-Anything) @ `5583153eb942ab2e9d895acaa24a727dfe5f70c8` | MIT | 参考了其技术栈、本地游戏约定、manifest/CLI 行为及 Playwright 验证方式。本项目未复制其游戏代码或美术资源。 | `licenses/Game-Anything-MIT.txt` |
| cwc-workshops | [anthropics/cwc-workshops](https://github.com/anthropics/cwc-workshops) @ `2c65d16c6de16f8f24117d539a712ea706b5dee7` | Apache-2.0 | 工作坊主要来源，涵盖基础模块（building blocks）、评测、模型扫描、记忆/上下文、多 Agent、工具/MCP、安全相关模式及产品工作流。 | `licenses/cwc-workshops-Apache-2.0.txt` |
| Agent SDK Workshop | [anthropics/agent-sdk-workshop](https://github.com/anthropics/agent-sdk-workshop) @ `a273fbe2b3776d84cf29f025927d71dcc0982c9f` | Apache-2.0 | 补充 Agent 循环、工具、子 Agent 和记忆示例。原有原语仍专属于 Claude Agent SDK。 | `licenses/agent-sdk-workshop-Apache-2.0.txt` |
| Anthropic Courses | [anthropics/courses](https://github.com/anthropics/courses) @ `f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77` | CC-BY-NC-4.0 | 补充 API 基础、工具使用、提示词评估和提示词设计课程。 | `licenses/courses-CC-BY-NC-4.0.txt` |
| Claude Cookbooks | [anthropics/claude-cookbooks](https://github.com/anthropics/claude-cookbooks) @ `6456e20168a6041444f863c702f8b742497b27a1` | MIT | 补充 Agent 模式、编排器/工作器（orchestrator/worker）概念、人在回路（human-in-the-loop）和安全审查概念。 | `licenses/claude-cookbooks-MIT.txt` |
| Jane Street Agent Skills — Socratic Tutor | [janestreet/agent_skills](https://github.com/janestreet/agent_skills) @ `45a7e47ad18b692e0df94df5619bc38b482f3d51` | MIT | 苏格拉底式教学方法：诊断、0–5 技能图、一次只问一个主问题、凭表现获得的等级、间隔复习。 | `licenses/janestreet-agent_skills-MIT.txt` |
| Playwright（开发依赖） | [microsoft/playwright](https://github.com/microsoft/playwright) | Apache-2.0 | `tests/e2e.test.mjs` 使用的真实 Chrome 浏览器验证。游玩本游戏不需要它。 | `licenses/Playwright-Apache-2.0.txt` |

## 署名说明

- cwc-workshops 材料由 Anthropic 以 Apache-2.0 许可发布，并注明这些工作坊材料不再维护。本项目准确标注官方课程标题和原始文件路径，不暗示获得 Anthropic 认可。
- Anthropic Courses 采用 CC-BY-NC-4.0 许可。本项目是非商业教育改编。原课程文本未被复制以替代课程本身；本项目仅提供简短的、带署名的教学改编与链接。
- Game-Anything 采用 MIT 许可。本项目使用其技术思路，并与用户现有的本地检出目录交互；未将 Game-Anything 的游戏目录、美术或代码复制到本项目。
- 所有游戏场景、客户名称、学校、学生、监护人、教职员、模型名称、价格档位、延迟数据、质量得分、基准测试行和组织记录均为原创虚构教学材料。真实 Anthropic 模型名称或当前价格不会作为基准数据在游戏中呈现。

## 代码摘录

第 04 章的实验简报特意展示一段来自 `cwc-workshops/building-blocks/06_memory.py`（Apache-2.0）的简短摘录，用于讲解记忆工具与上下文编辑概念：

```python
memory = BetaLocalFilesystemMemoryTool(base_path="./sutro_memories")
tools=[memory.to_dict()]
```

附带展示的 `context_management` 结构同样是简短的、带署名的教学摘录。本项目 `labs/` 中的可执行代码是原创本地模拟代码，并非 Anthropic SDK 代码的复制。

其他实验的 `keyCode` 条目是官方模式的简明教学概括，并非逐字复制。每章的来源页面与 `SOURCE_MAP.md` 中均提供官方链接和许可证名称。

## 未打包的内容

- 交付的项目不打包 Anthropic 官方课程 Notebook 或工作坊 PDF。本地 `sources/` 检出目录已被 Git 忽略，仅用于查阅；可选的 `scripts/fetch_sources.sh` 可恢复它们。
- 不包含 API 密钥、真实学习者记录、真实学校、真实儿童信息或真实客户数据。
- 没有以其他提供商的名义重新实现 Managed Agents、Claude Agent SDK、Files API、memory-tool 或 Dreaming 功能。

## 许可证文本

`licenses/` 中的许可证文件复制自上游仓库或已安装的 Playwright 包。如果任何许可证文件过时或新增了上游文件，请更新本文件以及 `SOURCE_MAP.md` 中的映射。不得删除或绕过上游署名。
