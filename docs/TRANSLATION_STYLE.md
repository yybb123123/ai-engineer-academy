# 简体中文语言规范

本文件是 AI Engineer Academy 的正式语言规范。**简体中文是整个系统的默认语言**，适用于界面、导航、课程、任务、实验、反馈、AI 导师、学习成果和所有面向学习者的内容。

此前任何要求普通界面使用英文的规则均已撤销。不得为了制造“专业感”而保留不必要的英文。

## 1. 默认语言

- 首页、导航菜单、操作按钮、页面标题、课程标题、章节名称、学习阶段、弹窗、设置、状态、错误提示、成功反馈和帮助文案全部使用自然、准确的简体中文。
- 课程正文、剧情、任务要求、实验指引、AI 导师回复、学习成果和导出报告使用自然、准确的简体中文。
- 新增课程、卡牌、实验、AI 导师提示词和任何新的学习者可见文字，都必须遵守本规范。
- 只有第 2 节允许的专业技术术语、正式名称和代码保留英文。

## 2. 允许保留英文的内容

### 专业技术术语

保留英文名称，并在一个知识讲解中首次出现时附中文解释。推荐写法为：

- Agent（智能体）
- Agent Loop（智能体执行循环）
- LLM（大语言模型）
- API（应用程序编程接口）
- Tool Calling（工具调用）
- Function Calling（函数调用）
- MCP（模型上下文协议）
- Context Engineering（上下文工程）
- Context Window（上下文窗口）
- System Prompt（系统提示词）
- Token（词元）
- Evals（评测）
- Regression Testing（回归测试）
- Multi-Agent（多智能体系统）
- Prompt Injection（提示词注入）
- Sandbox（沙箱环境）
- Human-in-the-Loop（人工介入机制）
- AI SDLC（AI 软件开发生命周期）

同一段知识讲解中，首次解释之后可以继续使用英文术语，不需要反复显示相同括号解释。括号内中文应准确、统一，并优先使用术语表中的中文释义。

### 正式名称、品牌和人物

以下内容保持原样，不翻译：

- Anthropic、Claude、DeepSeek、Python、Git、GitHub、JSON、JavaScript、Game-Anything。
- Claude Agent SDK、Claude Managed Agents、Messages API、MCP 等正式产品或协议名称。
- AI Engineer Academy、Northstar Learning Co-op、Brightline Home Care、Harborlight Afterschool Collaborative、Lumen Robotics Club、Afterschool AI OS 等游戏内组织、客户和系统名称。
- Mira Solis、Dr. Ward、Kilo、Priya 等人物名称。
- 官方课程、文档、工作坊和仓库名称（例如 `Building Blocks`、`Claude Cookbooks`、`Agent SDK Workshop`）。这些通常出现在 `officialTitle`、`originalTitle` 或来源链接中。

### 代码和技术标识

以下内容必须保持原样：

- 代码、变量名、函数名、类名、API 参数、JSON key、类型定义、命令、文件路径、URL、commit hash、`data-testid` 和测试选择器。
- JSON、CSV、PDF、Markdown、HTML、Mermaid 等格式标识和语法。
- MCP、LLM、API 等已在术语表中定义的缩写。
- `Afterschool AI OS` 等正式名称在生成文档、图表和来源说明中的原始写法。
- 代码块、HTML 标签、Markdown 结构、链接目标、动态占位符 `{{name}}`。

代码和术语可以留在中文句子中，但代码以外的普通连接词和说明文字必须是中文。例如应写“在 Claude Code 中打开这个文件”，不能写“Open this file in Claude Code”。

## 3. 界面用语

以下对照表是正式中文目标词，用于导航、阶段标签、按钮、状态和 CTA：

### 全局导航与页面

- Home → 首页
- Cards → 技术卡牌
- Glossary → 技术术语表
- Sources → 教材来源
- Portfolio → 学习成果
- Settings → 设置
- Card Library → 技术卡牌库
- Onboarding → 新手引导

### 学习阶段

- Story → 剧情
- Learn → 知识学习
- Practice → 引导练习
- Challenge → 独立挑战
- Lab → 实战实验
- Review → 知识复盘

阶段标签、表格、标题、导航和阶段切换必须使用这些名称。正文中的一般叙述仍可使用自然的“学习”“练习”“复盘”等动词。

### 常用操作

- Start → 开始
- Continue → 继续
- Continue Learning → 继续学习
- Next → 下一步
- Next Step → 下一步
- Previous → 上一个
- Next / Previous illustration → 下一幅 / 上一幅
- Back → 返回
- Back Home → 返回首页
- Submit → 提交
- Retry → 重新尝试
- Show Hint → 显示提示
- Available Hints → 可用提示
- View Solution → 查看解答
- Run / Run Simulation → 运行 / 运行模拟
- Run Baseline Eval → 运行基线评测
- Reset → 重置
- Download → 下载
- Cancel → 取消
- Open → 打开

### 任务栏与反馈

- Current Objective → 当前任务
- Why This Matters → 为什么要学习这个知识
- What To Do → 操作步骤
- Completion Criteria → 任务完成标准
- Full Solution → 完整解答
- Ask Tutor → 向导师提问
- Simulation Mode → 模拟模式
- DeepSeek Mode → DeepSeek 模式
- Native Claude Mode → 原生 Claude 模式
- Simulation Tutor → 模拟导师

## 4. 教学内容与语言风格

- 面向希望系统学习 AI 工程的成年人；语言应清楚、专业、自然，不幼稚，也不堆砌术语。
- 优先说明正在解决什么问题、为什么需要某项技术、如何操作、错误为什么发生。
- 保留原始教材的技术深度和所有教学要点；不得为了简化表达而删除关键知识、限制条件或安全警告。
- 不写生硬的英文直译，不随意使用难以理解的比喻，不让角色对话像说明书的逐字翻译。
- 抽象概念必须给出来源、例子或操作背景；任务要求必须包含完成条件和可观察的结果。
- 对于没有英文原文的内容，只根据现有中文内容润色，不编造原始教材或事实。
- 已经准确、自然、完整的中文不需要为了“统一”而重写。

## 5. 技术术语的统一

- 同一技术概念使用固定英文名称和固定中文释义。
- 术语表（Technical Glossary）是术语中文释义的权威来源；正文应优先沿用其译名。
- 一个知识讲解中首次出现时解释一次即可，不反复叠加相同括号。
- 不要为了避免英文而把 Agent、LLM、API、MCP、Prompt Injection 等术语中文化后失去其可检索性。
- 不要把技术术语、正式名称或代码机械地翻译成中文，也不要把普通文字机械保留为英文。

## 6. AI 导师

- AI 导师的界面、提示词、上下文模板和输出要求使用简体中文。
- 提示词中应继续要求模型以简体中文教学，保留专业技术术语英文，并在首次出现时给出中文解释。
- API 密钥、环境变量、模型参数、官方产品名和代码不得翻译或暴露。
- 不得让 AI 导师自称 Claude，也不得把 DeepSeek 说成 Claude 的替代品。

## 7. 必须保护的结构

翻译和润色时不得修改：

- 原始英文教材、`original_en`、英文来源和官方链接。
- 课程业务字段、题目选项 ID、正确答案、评分规则、题目解锁和技能判定。
- 学习进度、`localStorage` 键名、存档格式和历史记录。
- 动态占位符、HTML 结构、Markdown 结构、代码块和链接目标。
- `protected: true` 的逻辑枚举、分类值和代码绑定字段。
- API 配置、环境变量和任何密钥。

## 8. 检查清单（新增内容必须执行）

1. 是否全部面向学习者的普通文字都是中文？
2. 是否只保留了技术术语、正式名称和代码？
3. 技术术语是否保留了英文名称，并在首次出现时给出中文解释？
4. 是否还在非必要位置重复相同的括号解释？
5. 阶段名、导航名和常用操作是否使用本文件的正式中文目标词？
6. 是否保持占位符、HTML、Markdown、代码和链接不变？
7. 是否没有修改答案、评分、进度、存档或官方来源？
8. 是否运行了单元/数据/实验测试、真实浏览器测试和 `bash scripts/verify.sh --full`？
9. 是否检查了实际浏览器中的中文显示、布局、溢出、裁切、乱码和按钮重叠？
10. 新增文字是否已同步到 `translation_final_zh.json` 和长期运行资源？

## 9. 自动检查

仓库中提供了以下检查：

- `npm test`：包含课程数据、实验、进度、i18n 资源与最终语言资源的结构检查。
- `node tests/localization-audit.mjs`：在运行中的服务上检查全部 10 章、6 个阶段和主要页面在 1280×720、1440×900、1920×1080 下的布局、溢出、裁切和真实浏览器状态。
- `node tests/language-quality-audit.mjs`：在实际浏览器中检查顶部导航、阶段标签和可见控件，并用 `translation_final_zh.json` 检查最终语言资源。

运行浏览器检查前，先保持本地服务运行：`http://127.0.0.1:4320/#/`。
