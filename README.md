# HaizhuAI Is Now Live · Floral Express Journal

> 一节穿过四季的复古花店列车**全局动态交互品牌站**，与基于 **Notion Database + Cloudflare Workers / D1 / R2** 构建的 **HaizhuAI** 极简杂志博客；同时内嵌 **零密钥暴露（Windows DPAPI 加密封存）** 的本地 Antigravity MCP 图像/视频工作台插件 `haizhu-media-workbench`。

**Live Demo:** [floral-express.1569757091.workers.dev](https://floral-express.1569757091.workers.dev) · **Notion Database:** [HaizhuAI Journal DB](https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3) · **1080p Showcase MP4:** [Watch / Download](https://floral-express.1569757091.workers.dev/media/floral-express-showcase.mp4) · **1080p Seamless Loop MP4:** [Watch / Download](https://floral-express.1569757091.workers.dev/media/floral-express-loop.mp4) · **RSS:** [/rss.xml](https://floral-express.1569757091.workers.dev/rss.xml)

![HaizhuAI Is Now Live — Hero Act I](docs/screenshots/01-hero-act1-desktop.png)

---

## Global Dynamic Interactive Features（全局动态交互亮点）

在保持克制留白与两套字体 / 三阶字号纪律的前提下，全站由单一 60fps `requestAnimationFrame` 引擎驱动：

- **全局季节光尘画布 (`<canvas>`)**：22 枚低透明度柔和花瓣/光斑粒子，随当前季节实时切换色板，响应**滚动速度视差**与**鼠标微风排斥**（支持在 `Ctrl+K` 面板中开关）。
- **桌面光学镜头光标 & 磁性控件**：弹簧阻尼跟随圆环，悬停摄影、文章行、对比幕布或按钮时平滑展开语境提示（`Explore` / `Read` / `Drag` / `Watch` / `Zoom` / `Trace` / `Copy`），核心胶囊按钮带轻微磁性吸附。
- **全局季节氛围切换器**：左下角极简悬浮浮标（`Auto by scroll / Spring / Summer / Autumn / Winter`），一键联动全站强调细线、文字选区色、光尘粒子、视频色温与剧照展示。
- **3D 立体视差 & 滚动光学推近**：首屏 `380vh` 固定视频舞台支持指针反向深度视差与随滚动缓步放大的镜头推进感；点击右侧季节导轨可直达对应幕次并同步定位视频季节帧。
- **可拖拽四季对比幕布**：支持鼠标拖拽、触屏滑动与键盘 `← / →` 方向键，沿着居中的赭黄色车门实时对比任意两季车厢剧照（默认 `Spring ↔ Winter`）。
- **全局命令面板 (`Ctrl+K` / `⌘K`)**：任意位置唤起原生 `<dialog>` 磨砂面板，实时检索全部 10 篇博文、跳转章节、切换全局季节氛围、开关光尘粒子或打开 1080p 影院弹窗。
- **MCP 零密钥链路实时模拟器**：点击任意别名行或按钮，可视化追踪信号脉冲依次穿过 `AI Agent → MCP Server (DPAPI Vault) → Redactor → Local File`，并输出真实脱敏 JSON 回执。
- **影院播放弹窗 & 图片灯箱 & View Transitions**：站内直接切换播放 14s 录屏成片与 8.5s 无缝循环视频；长文阅读支持 `document.startViewTransition` 平滑转场、桌面粘性目录导轨（TOC）与点击放大灯箱。
- **完整无障碍降级**：全面遵守 `@media (prefers-reduced-motion: reduce)`。

| 可拖拽四季对比幕布（Spring ↔ Winter） | 全局命令面板 (`Ctrl+K` / `⌘K`) |
| :---: | :---: |
| ![Interactive Split Curtain Comparator](docs/screenshots/06b-seasons-compare-desktop.png) | ![Global Command Palette](docs/screenshots/13-command-palette-desktop.png) |

---

## Live Scroll Showcase (1080p MP4 / Animated Preview)

> 由 Playwright 逐帧渲染真实网页字体（`Cormorant Garamond` 斜体衬线 + `Plus Jakarta Sans` 无衬线 + `Noto Serif SC`），并通过 FFmpeg 叠加合成至原生 1920×1080 24fps `veo-3.1` 四季换季单镜头视频。

![Four-Act Seasonal Scroll Showcase Preview](docs/screenshots/floral-express-preview.gif)

| 成片文件 | 规格 | 说明 | 直链 |
| :--- | :--- | :--- | :--- |
| **`floral-express-showcase.mp4`** | `1920×1080` · `24 fps` · `14.0s` · H.264 | 含 `HaizhuAI IS NOW Live` 与 4 段滚动文案的完整录屏成片 | [R2 CDN](https://floral-express.1569757091.workers.dev/media/floral-express-showcase.mp4) / [GitHub Release](https://github.com/HaizhuAI/floral-express-blog/releases/tag/v1.0.0) |
| **`floral-express-loop.mp4`** | `1920×1080` · `24 fps` · `8.5s` · H.264 | 首尾 1.3s 溶叠无缝循环的纯净无文字车厢背景 | [R2 CDN](https://floral-express.1569757091.workers.dev/media/floral-express-loop.mp4) / [GitHub Release](https://github.com/HaizhuAI/floral-express-blog/releases/tag/v1.0.0) |

---

## Four-Act Scroll Choreography（四段滚动淡入视觉）

| Act I · Spring (`HaizhuAI IS NOW Live`) | Act II · Summer (`Work blooms`) |
| :---: | :---: |
| ![Act I Spring](docs/screenshots/01-hero-act1-desktop.png) | ![Act II Summer](docs/screenshots/02-hero-act2-summer.png) |
| **Act III · Autumn (`Every draft`)** | **Act IV · Winter (`Private keys`)** |
| ![Act III Autumn](docs/screenshots/03-hero-act3-autumn.png) | ![Act IV Winter](docs/screenshots/04-hero-act4-winter.png) |

---

## Editorial Blog & Responsive Preview（极简杂志博客实机截图）

遵循 Google Labs alpha `DESIGN.md` 规范（经 `designmd lint` 校验 **0 errors / 0 warnings**）：全站仅 2 套字体家族、正文严格 3 阶字号、滑动下划线墨迹 Tab、悬停聚焦压暗与 `1px` 细线排版。

| 旗舰发刊号 Lead Story（带纵向视差） | 四季车厢剧照对比台（单图模式） |
| :---: | :---: |
| ![Lead Story](docs/screenshots/05-lead-story-desktop.png) | ![Four Seasons Plate Study](docs/screenshots/06-seasons-study-desktop.png) |
| **Notion 同步期刊索引（滑动墨迹 Tab + 分类 + 检索）** | **长文阅读器（`65ch` 黄金行宽 + 粘性 TOC + 灯箱）** |
| ![Journal Archive](docs/screenshots/07-journal-archive-desktop.png) | ![Article Reader](docs/screenshots/09-article-reader-desktop.png) |

### 移动端自适应 (`390×844` · Zero Horizontal Overflow)

<p align="center">
  <img src="docs/screenshots/10-mobile-hero.png" alt="Mobile Hero" width="340" />
  &nbsp;&nbsp;&nbsp;
  <img src="docs/screenshots/11-mobile-journal.png" alt="Mobile Journal" width="340" />
</p>

---

## Sanitized Antigravity MCP Plugin · `haizhu-media-workbench`

为了让生图与视频 API 在其他 Antigravity 项目中安全复用，且**绝不允许 AI 模型直接读取原始 API Key、Bearer Token 或上游地址/IP**，本仓库 `mcp-plugin/haizhu-media-workbench/` 提供完全脱敏的零依赖 MCP 工作台插件源码。

| 站内交互式 MCP 链路模拟器（`studio-video-a`） | 本地人类专用只写工作台 Web UI (`127.0.0.1:47891`) |
| :---: | :---: |
| ![Workbench Interactive Simulator](docs/screenshots/08-workbench-desktop.png) | ![Local Workbench UI](docs/screenshots/12-mcp-workbench-ui.png) |

### 四层凭证隔离机制

```mermaid
flowchart LR
  A["Antigravity Agent<br/>(Opaque Alias Only)"] --> B["MCP Stdio Server<br/>mcp_server.mjs"]
  B --> C["Sealed Local Vault<br/>Windows DPAPI CurrentUser<br/>+ 256-bit random salt"]
  C --> D["Outbound HTTPS Request<br/>(In-memory signing only)"]
  D --> E["Literal & Regex Redactor<br/>Strips keys / URLs / IPs"]
  E --> F["Local Disk File<br/>MP4 / Image + Safe JSON"]
  H["Human Developer"] -. "Write-only password inputs<br/>127.0.0.1:47891 or CLI" .-> C
```

### 一键安装到本机 Antigravity

```powershell
# 1. 安装脱敏插件到 ~/.gemini/config/plugins/haizhu-media-workbench
powershell -ExecutionPolicy Bypass -File .\mcp-plugin\haizhu-media-workbench\scripts\install-plugin.ps1

# 2. 人类交互式隐藏输入封存 API 凭证（不在终端/聊天中回显密钥）
powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\.gemini\config\plugins\haizhu-media-workbench\scripts\vault_helper.ps1" -Action interactive

# 3. 可选：启动本地 Web 工作台管理密钥与浏览生成记录
node "$env:USERPROFILE\.gemini\config\plugins\haizhu-media-workbench\server\workbench_ui.mjs"
```

---

## System Architecture（Notion + Cloudflare 全栈架构）

```mermaid
flowchart TD
  N["Notion Database<br/>HaizhuAI Journal · Floral Express DB"] -->|"CSV Merge / Notion REST API<br/>POST /api/sync/notion"| D1["Cloudflare D1<br/>haizhu-floral-journal-db<br/>posts · reader_notes · sync_log"]
  M["haizhu-media-workbench<br/>veo-3.1 + seedream5.0_pro"] -->|"FFmpeg 1080p loop + plates"| R2["Cloudflare R2<br/>haizhu-floral-express-media<br/>HTTP Range 206 Streaming"]
  D1 --> W["Cloudflare Worker<br/>floral-express"]
  R2 --> W
  A["Workers Static Assets<br/>public/index.html · styles.css · app.js"] --> W
  W --> U["Global Visitors<br/>SPA + View Transitions + Dynamic OG + RSS"]
```

> **Notion 导入提示**：`data/notion-import.csv` 可在 Notion 数据库右上角 `••• → Merge with CSV` 一键合并导入全部 10 篇条目；配置 `NOTION_TOKEN` 后也可运行 `node scripts/push_to_notion.mjs` 写入完整正文块，并在 Worker 侧设置 `NOTION_TOKEN` 与 `SYNC_SECRET` 启用 `POST /api/sync/notion`。

---

## Director Prompt & Local Development

### 中文原版视频构想
> 镜头以稳定匀速向前推进，穿过一节复古地铁车厢内部；车厢座椅、扶手、车顶被茂密鲜花与绿植填满，黄色车门居中作为视觉锚点；柔和自然光，浅景深，电影感。随镜头推进花卉换季：从春夏的粉白绣球与绿植，过渡到秋季金黄色花束，再到冬季覆霜的白色花枝。写实、高级、氛围感强，无文字。

### 本地开发与部署

```powershell
# 启动本地零依赖预览服务器
npm run dev:local
# 打开 http://127.0.0.1:8788

# 校验 DESIGN.md 设计令牌
npm run design:lint

# 交互 QA 截图与 1080p MP4 录屏
python scripts/capture_and_record.py

# 部署 Cloudflare Workers
npm run deploy
```

---

## License

MIT · Crafted by [HaizhuAI](https://github.com/HaizhuAI)
