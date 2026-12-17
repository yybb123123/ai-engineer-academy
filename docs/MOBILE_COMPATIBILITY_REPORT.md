# 移动端兼容性报告

验证日期为 2026 年 12 月 17 日。环境为 macOS 26.5.2、Node.js 24.15、Playwright 1.65.1 和本机 Python 3。浏览器测试使用 Chrome Headless Shell 159。源课程、十章实验、38 张卡牌、漫画和简体中文资源沿用现有数据。

## 桌面回归与响应式检查

- 全量回归由 `bash scripts/verify.sh --full` 执行。45 项 Node 测试及 9 项桌面浏览器检查通过。结果文件为 `tests/evidence/summary.json`，桌面详情为 `tests/evidence/e2e-summary.json`。
- 桌面套件实际完成首次引导、十章六阶段、作品集导出、导师拒绝路径、设置和 130% 字号回归。
- 移动套件在 375、390、430、768、1024、1440 CSS px 的 130% 字号条件下检查十条路由，包括首页、卡牌、术语、来源、成果、设置、剧情、练习、挑战和实验。检查文档、导航、阶段栏、任务内容及卡牌和设置容器的横向溢出。60 组路由和视口组合全部通过。截图写入 `tests/evidence/mobile/`。

## API、PWA 与同步

- 服务端集成测试覆盖允许的 HTTPS Origin、外部域名、后缀仿冒、错误端口、`null`、错误协议和通配符配置。白名单内的导师请求在空密钥下返回 503。十个本地 Python 实验返回 200 和模拟标记。
- 配对测试覆盖未经认证的请求、HttpOnly/SameSite/Secure Cookie、轮换失效和 no-store。两个并发写入只接受一份，另一份得到 409。旧版本文件仍可读取。
- Playwright 双设备用例覆盖迁移现有浏览器档案、写入 Mac、在另一浏览器读取、两边分别修改后的冲突提示、保存本地备份，以及回读 Mac 版本。
- Playwright 离线用例在 Service Worker 接管后断网刷新，确认课程缓存和离线提示可用，并检查缓存中没有 `/api/` 响应。
- 卡牌选择、顺序调整、节点装配和其余交互沿用已有的点按控件。移动套件以 Playwright 触屏配置执行点按。iPhone 13 和 iPad 第七代各完成十章六阶段，共记录 120 个阶段完成。移动套件四项分组均通过，见 `tests/evidence/mobile-summary.json`。

## 运行与待验证项

- 新版本在 `127.0.0.1:4321` 通过健康检查。4320 已有服务监听，因此用 4321 验证新进程。
- 这台 Mac 未检测到 Tailscale CLI 或应用。私有 Serve HTTPS 尚未建立，没有手机访问地址。复查命令为 `bash scripts/tailscale-check.sh 4321`。
- LaunchAgent 安装与卸载脚本通过 Bash 语法检查。尚未安装到当前登录会话，实际重新登录后的启动尚未验证。
- macOS 直接启动 Playwright WebKit 时退出在 AppKit 应用注册阶段。移动配置实际使用 Chromium 的 iPhone 13 和 iPad 第七代触屏模拟。真实 iPhone、iPad、Safari 添加到主屏幕、iOS 独立窗口和真实 tailnet 连接均未验证。
- 测试使用空密钥，未调用付费 DeepSeek。所有进度同步测试使用临时目录和虚构档案。

## 重现命令

```bash
npm test
npm run verify
npx playwright install webkit
npm run test:mobile
```

本机普通多进程 Chrome 启动时，macOS 执行环境拒绝 Mach 服务注册。以下命令复现本报告采用的 Chromium 单进程验证。应用本身使用同一 Node 服务及安全策略。

```bash
export PLAYWRIGHT_BROWSERS_PATH="$PWD/data/playwright"
npx playwright install --only-shell chromium
PLAYWRIGHT_SINGLE_PROCESS=1 bash scripts/verify.sh --full
PLAYWRIGHT_SINGLE_PROCESS=1 MOBILE_BROWSER=chromium npm run test:mobile
```
