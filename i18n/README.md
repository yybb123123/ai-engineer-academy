# i18n 资源与导入

本目录是语言审计与迁移资源层，**不参与当前运行时**。游戏运行时从课程 JSON 和 JavaScript/HTML/Python 源码读取文字。

> **2026-12-16 最终状态：** 简体中文最终版已直接写入运行时源文件；正式语言资源为项目根目录的 `translation_final_zh.json`。本目录的 `locales/zh-CN.json`、`source/en.json` 和 `manifest.json` 已同步到最终基线。此目录的导入器仍只修改 i18n 资源，不会修改当前运行时源码，因此导入后画面不会立即变化。完整架构、迁移顺序和风险见 [docs/I18N_AUDIT.md](../docs/I18N_AUDIT.md)。

## 文件

| 文件 | 用途 | 是否可手改 |
|---|---|---|
| `locales/zh-CN.json` | 当前中文/当前显示文本，导入器的唯一写入目标 | 可，但建议始终通过导入器 |
| `source/en.json` | 与当前基线对应的原始英文；用于保护原文不被导入覆盖 | 否 |
| `manifest.json` | 数量、英文缺失数量、`max_length` 等元数据 | 否 |
| `backups/` | 每次 `--apply` 前自动生成的资源备份，以及重新提取前的导出备份 | 否（自动生成、已 gitignore） |

## 生成导出（只在需要重新审计/重新基线时执行）

```bash
node scripts/i18n/extract-translations.mjs
```

这会写 `translation_export.json`、`translation_export.md`，但不会覆盖已有 `i18n/` 语言资源。初始资源已经生成。

如果现有 `translation_export.json` 里还有非空的 `revised_zh`（尚未导入的修订），命令会拒绝覆盖并退出。请先导入这些修订；若确定丢弃，显式加 `--force`。覆盖前，旧的 `translation_export.json` 和 `translation_export.md` 会备份到 `i18n/backups/exports/<UTC 时间戳>/`。

若要强制以当前源码重建初始资源（会覆盖目标语言资源，先自行备份），使用：

```bash
node scripts/i18n/extract-translations.mjs --force-resources
```

## 导入修订文本

1. 在 `translation_export.json` 中只填写 `revised_zh`，保留 `id`、`original_en`、`current_zh`、`placeholders`、`max_length`、`protected` 等字段不变。
2. 先运行只校验命令（默认 dry run）：

```bash
node scripts/i18n/import-translations.mjs translation_export.json
```

3. 校验通过且结果符合预期后，再应用：

```bash
node scripts/i18n/import-translations.mjs translation_export.json --apply
```

也可以使用 `npm run i18n:import -- translation_export.json --apply`。修改后的文件名不同时：

```bash
node scripts/i18n/import-translations.mjs ./my_translation_review.json --apply
```

## 校验与备份

导入器会拒绝以下情况：

- 不存在的/未知 ID（即使 `revised_zh` 为空）或重复 ID；
- `revised_zh` 不是字符串；
- 缺少 `original_en`、`placeholders` 或 `max_length` 字段；
- 输入中的 `current_zh` 已过期（目标资源已经发生过较新的导入），避免旧导出覆盖新译文；
- `protected: true` 的逻辑枚举/代码绑定记录；这些字段保留在导出中供审计，但不能通过导入器修改；
- `{{...}}` 动态占位符被删除、增加或替换；
- HTML 标签、非语言属性值、`<code>` / `<pre>` 内容被改变；
- Markdown 代码块、行内代码、链接/图片目标、标题/列表/引用结构被改变；
- 有硬性 `max_length` 时译文超长（当前基线没有这类硬性文案长度限制）；
- `original_en` 与英文源资源不一致，或 `max_length` 与资源清单不一致。

写入前会把现有 `locales/`、`source/` 和 `manifest.json` 备份到：

```text
i18n/backups/<UTC 时间戳>/
```

如需回滚，将备份目录中的 `locales/zh-CN.json` 覆盖回 `i18n/locales/zh-CN.json` 即可；如需连英文源一起回滚，也恢复 `source/en.json` 与 `manifest.json`。导入器只写目标语言资源，不修改课程 JSON、JS、HTML、服务器、Python 脚本、进度或存档。

`i18n/source/en.json` 只保存有实际英文原文的 4,126 个 ID；其余 226 条在导出中为 `original_en: null`，导入时按“无英文源”处理。
