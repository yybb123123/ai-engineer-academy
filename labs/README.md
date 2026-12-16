# 实验

每章都有一个本地 Python **模拟**实验（`labs/chXX/simulate.py`）。它从 stdin
读取 JSON，并打印 JSON 结果。脚本只使用 Python 标准库，不调用模型、不发起网络请求，
并始终在输出中标明 `simulated: true`。

直接运行：

```bash
printf '{"labId":"ch00","params":{}}' | python3 labs/ch00/simulate.py
```

也可以在游戏的**实验**阶段运行（`POST /api/lab/run`）。本地服务不会把 API key
环境变量传给脚本，并会应用超时控制。

## 原生 Claude 实验

实验阶段会列出 Anthropic 官方工作坊的原始参考、源码路径和运行要求；这些内容**不会**
由本应用执行：

- Anthropic API 实验需要你自己的 Anthropic key 和相关依赖包。
- Claude Agent SDK 与 Claude Managed Agents 实验需要 Anthropic 专有能力。
- DeepSeek 仅用于 DeepSeek 模式下的可选 Socratic 导师，不能替代 Agent SDK 或 Managed Agents 的功能。

来源归属和许可证记录在 `SOURCE_MAP.md`、`THIRD_PARTY_NOTICES.md` 以及每章来源引用中。
