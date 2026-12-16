# 上游源码检出目录

上游仓库克隆到此目录，用于本地检查和追溯每节课的原始材料。它们被 Git 忽略，
避免本项目分发大体积的上游副本。可以运行抓取脚本恢复：

```bash
./scripts/fetch_sources.sh
```

本次构建使用的准确 commit 和许可证记录在
[`SOURCE_MAP.md`](../SOURCE_MAP.md) 与 [`curriculum/sources.json`](../curriculum/sources.json)。
游戏自身的代码与课程数据为原创；上游仓库保留各自许可证，详见 `THIRD_PARTY_NOTICES.md`。

Game-Anything 没有被复制进本项目。它作为参考技术栈，位于本机的
`~/Projects/AI-Engineering-Game-Lab/game-anything`；其 commit 和 MIT 许可证记录在 `SOURCE_MAP.md`。
