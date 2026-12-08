# AI Office Is Now Live · Floral Express Journal

> 一节穿过四季的复古花店列车全屏品牌站，与基于 **Notion Database + Cloudflare Workers / D1 / R2** 构建的极简杂志感博客；同时内嵌一套 **零密钥暴露（Windows DPAPI 加密封存）** 的本地 Antigravity MCP 图像/视频工作台插件 `haizhu-media-workbench`。

**Live Demo:** [floral-express.1569757091.workers.dev](https://floral-express.1569757091.workers.dev) · **Notion Database:** [AI Office Journal DB](https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3) · **1080p Showcase MP4:** [Watch / Download](https://floral-express.1569757091.workers.dev/media/floral-express-showcase.mp4) · **1080p Seamless Loop MP4:** [Watch / Download](https://floral-express.1569757091.workers.dev/media/floral-express-loop.mp4) · **RSS:** [/rss.xml](https://floral-express.1569757091.workers.dev/rss.xml)

![AI Office Is Now Live — Hero Act I](docs/screenshots/01-hero-act1-desktop.png)

---

## Live Scroll Showcase (1080p MP4 / Animated Preview)

> 由 Playwright 逐帧渲染真实网页字体（`Cormorant Garamond` 斜体衬线 + `Plus Jakarta Sans` 无衬线 + `Noto Serif SC`），并通过 FFmpeg 叠加合成至原生 1920×1080 24fps `veo-3.1` 四季换季单镜头视频。

![Four-Act Seasonal Scroll Showcase Preview](docs/screenshots/floral-express-preview.gif)

| 成片文件 | 规格 | 说明 | 直链 |
| :--- | :--- | :--- | :--- |
| **`floral-express-showcase.mp4`** | `1920×1080` · `24 fps` · `14.0s` · H.264 | 含 4 段随滚动淡入文案的完整品牌录屏成片 | [R2 CDN](https://floral-express.1569757091.workers.dev/media/floral-express-showcase.mp4) / [GitHub Release](https://github.com/HaizhuAI/floral-express-blog/releases/tag/v1.0.0) |
| **`floral-express-loop.mp4`** | `1920×1080` · `24 fps` · `8.5s` · H.264 | 首尾 1.3s 溶叠无缝循环的纯净无文字车厢背景 | [R2 CDN](https://floral-express.1569757091.workers.dev/media/floral-express-loop.mp4) / [GitHub Release](https://github.com/HaizhuAI/floral-express-blog/releases/tag/v1.0.0) |

---

## Four-Act Scroll Choreography（四段滚动淡入视觉）

全屏 `380vh` 固定影片轨道内嵌 `100dvh` 自动循环背景视频，通过 `requestAnimationFrame` 驱动四段文字区块随滚动位置平滑淡入淡出，并联动右侧极简季节细线导轨与微弱色温和谐滤镜：

| Act I · Spring (`AI Office IS NOW Live`) | Act II · Summer (`Work blooms`) |
| :---: | :---: |
| ![Act I Spring](docs/screenshots/01-hero-act1-desktop.png) | ![Act II Summer](docs/screenshots/02-hero-act2-summer.png) |
| **Act III · Autumn (`Every draft`)** | **Act IV · Winter (`Private keys`)** |
| ![Act III Autumn](docs/screenshots/03-hero-act3-autumn.png) | ![Act IV Winter](docs/screenshots/04-hero-act4-winter.png) |

---

## Editorial Blog & Responsive Preview（极简杂志博客实机截图）

延续 Google Labs alpha `DESIGN.md` 规范（经 `designmd lint` 校验 **0 errors / 0 warnings**）：全站仅使用 2 套字体家族、正文严格 3 阶字号、零眉题 kicker、零装饰胶囊标签、零套娃边框，仅以留白、明度与 `1px` 细线建立秩序。

| 旗舰发刊号 Lead Story | 四季车厢剧照对比台（含导演提示词复制） |
| :---: | :---: |
| ![Lead Story](docs/screenshots/05-lead-story-desktop.png) | ![Four Seasons Plate Study](docs/screenshots/06-seasons-study-desktop.png) |
| **Notion 同步期刊索引（季节 Tab + 分类 + 检索）** | **长文阅读器（`65ch` 黄金行宽 + 进度细线 + 表格/代码复制）** |
| ![Journal Archive](docs/screenshots/07-journal-archive-desktop.png) | ![Article Reader](docs/screenshots/09-article-reader-desktop.png) |

### 移动端自适应 (`390×844` · Zero Horizontal Overflow)

<p align="center">
  <img src="docs/screenshots/10-mobile-hero.png" alt="Mobile Hero" width="340" />
  &nbsp;&nbsp;&nbsp;
  <img src="docs/screenshots/11-mobile-journal.png" alt="Mobile Journal" width="340" />
</p>

---

## Sanitized Antigravity MCP Plugin · `haizhu-media-workbench`

为了让生图与视频 API 在其他 Antigravity 项目中安全复用，且**绝不允许 AI 模型直接读取原始 API Key、Bearer Token 或上游地址/IP**，本仓库 `mcp-plugin/haizhu-media-workbench/` 提供了完全脱敏的零依赖 MCP 工作台插件源码。

| 站点架构展示页 | 本地人类专用只写工作台 Web UI (`127.0.0.1:47891`) |
| :---: | :---: |
| ![Workbench Section](docs/screenshots/08-workbench-desktop.png) | ![Local Workbench UI](docs/screenshots/12-mcp-workbench-ui.png) |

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

1. **OS 级加密封存**：Windows 下使用 `System.Security.Cryptography.ProtectedData`（`CurrentUser` + 256-bit 随机盐 `vault.salt`）写入 `%LOCALAPPDATA%\HaizhuMediaWorkbench\vault.dpapi` 并通过 `icacls` 锁定为当前用户独占访问；macOS/Linux 自动回退至 `AES-256-GCM`（`0600` 权限）。
2. **不透明别名与任务令牌**：MCP 工具仅接受 `studio-image-a`、`studio-image-b`、`studio-video-a` 或 `auto`，异步视频任务返回本地映射的 `vjob_*` 令牌，从不暴露上游 URL、签名下载地址或任务域名。
3. **强制响应/报错脱敏**：所有 stdout、stderr、异常信息与 `history.jsonl` 均经过字面量 + 正则双层清洗。
4. **插件级 Always-On 安全规则**：`rules/AGENTS.md` 约束 Agent 禁止读取、列举或解密本地 Vault 目录及 `.env.local`。

### 暴露的 MCP 工具列表

| 工具名 | 功能 |
| :--- | :--- |
| `workbench_list_profiles` | 列出已封存的工作台别名、能力与 SHA-256 指纹（零明文） |
| `workbench_list_models` | 动态拉取指定或全部别名的可用生图/视频模型 ID |
| `workbench_health_check` | 探测各别名在线状态、响应延迟与模型数量 |
| `workbench_generate_image` | 调用 `/images/generations` 或 `/chat/completions` 生图并落盘 |
| `workbench_generate_video` | 发起并轮询异步文生视频/图生视频任务，保存为 `.mp4` |
| `workbench_check_video_job` | 通过不透明 `vjob_*` 令牌轮询并下载已完成的视频 |
| `workbench_job_history` | 查看脱敏后的本地生成历史记录 |
| `workbench_open_ui` | 拉起仅监听 `127.0.0.1:47891` 的人类专用只写 Web 工作台 |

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
  N["Notion Database<br/>AI Office Journal · HaizhuAI Blog DB"] -->|"CSV Merge / Notion REST API<br/>POST /api/sync/notion"| D1["Cloudflare D1<br/>haizhu-floral-journal-db<br/>posts · reader_notes · sync_log"]
  M["haizhu-media-workbench<br/>veo-3.1 + seedream5.0_pro"] -->|"FFmpeg 1080p loop + plates"| R2["Cloudflare R2<br/>haizhu-floral-express-media<br/>HTTP Range 206 Streaming"]
  D1 --> W["Cloudflare Worker<br/>floral-express"]
  R2 --> W
  A["Workers Static Assets<br/>public/index.html · styles.css · app.js"] --> W
  W --> U["Global Visitors<br/>SPA + Dynamic OG + RSS + Sitemap"]
```

### Notion 数据库字段（13 列）

| 字段名 | 类型 | 说明 |
| :--- | :--- | :--- |
| `Title` | `TITLE` | 文章主标题 |
| `Slug` | `RICH_TEXT` | `/journal/:slug` 路由标识 |
| `Issue` | `RICH_TEXT` | 期刊号（如 `No. 10`） |
| `Excerpt` | `RICH_TEXT` | 1–2 句杂志导语 |
| `Season` | `SELECT` | `Spring` / `Summer` / `Autumn` / `Winter` |
| `Category` | `SELECT` | `Editorial` / `AI Workflows` / `Open Source` / `Hardware & Video` / `Design Craft` |
| `Status` | `STATUS` | `Draft` / `Review` / `Published` |
| `Featured` | `CHECKBOX` | 首页旗舰发刊号标记 |
| `Published` | `DATE` | 发布日期 |
| `Read Minutes` | `NUMBER` | 预计阅读时长 |
| `Cover Image` | `URL` | Cloudflare R2 托管封面图 URL |
| `Author` | `RICH_TEXT` | 作者名 |
| `Tags` | `MULTI_SELECT` | 主题标签 |

> **快速同步提示**：`data/notion-import.csv` 可在 Notion 数据库右上角 `••• → Merge with CSV` 一键导入全部 10 篇条目；如配置了 `NOTION_TOKEN` 集成密钥，也可直接运行 `node scripts/push_to_notion.mjs` 写入完整正文块，并在 Worker 侧执行 `wrangler secret put NOTION_TOKEN` 与 `SYNC_SECRET` 启用 `POST /api/sync/notion` 在线同步。

---

## Director Prompt & FFmpeg Pipeline（视频提示词与无缝循环）

### 中文原版构想
> 镜头以稳定匀速向前推进，穿过一节复古地铁车厢内部；车厢座椅、扶手、车顶被茂密鲜花与绿植填满，黄色车门居中作为视觉锚点；柔和自然光，浅景深，电影感。随镜头推进花卉换季：从春夏的粉白绣球与绿植，过渡到秋季金黄色花束，再到冬季覆霜的白色花枝。写实、高级、氛围感强，无文字。

### Veo 3.1 实际投喂提示词（16:9 · 1920×1080 · 24fps）
```text
A smooth, continuous, perfectly steady forward dolly shot gliding at constant pace straight down the center aisle of a vintage retro subway carriage. Symmetrical one-point perspective with a single matte ochre-yellow end door locked dead center in the distance as the calm visual anchor. The seats, brass-and-steel handrails, overhead racks, and ceiling are densely overflowing with lush real flowers and botanical foliage. As the camera glides seamlessly forward in one uninterrupted take, the flowers organically change seasons along the length of the train: beginning in spring and summer with blush-pink and ivory hydrangeas, white garden roses, and fresh green eucalyptus in soft airy daylight; smoothly transitioning mid-carriage into warm golden autumn bouquets of amber chrysanthemums, dried wheat, ginkgo leaves, and marigolds bathed in honeyed sunlight; and culminating at the far end in winter with frosted white branches, pale ivory blooms, delicate hoarfrost, and cool crisp daylight. Photorealistic 35mm anamorphic cinema look, shallow depth of field, natural window light, subtle floating pollen turning to soft frost motes, calm luxury editorial atmosphere, no people, strictly no text, no logos, no subtitles.
```

### FFmpeg 首尾 1.3s 溶叠无缝循环命令
```bash
ffmpeg -i floral-train-veo31.mp4 -an \
  -vf "setpts=1.25*PTS,scale=1920:1080:flags=lanczos,fps=24" \
  -c:v libx264 -crf 17 -pix_fmt yuv420p veo31-slow.mp4

ffmpeg -i veo31-slow.mp4 \
  -filter_complex "[0:v]trim=start=1.3:end=8.49,setpts=PTS-STARTPTS[mid];[0:v]trim=start=8.49:end=9.79,setpts=PTS-STARTPTS[tail];[0:v]trim=start=0:end=1.3,setpts=PTS-STARTPTS[head];[tail][head]blend=all_expr='A*(1-T/1.3)+B*(T/1.3)'[seam];[mid][seam]concat=n=2:v=1:a=0[v]" \
  -map "[v]" -an -c:v libx264 -preset slow -crf 22 -profile:v high -level 4.1 \
  -pix_fmt yuv420p -movflags +faststart floral-express-loop.mp4
```

---

## Local Development & Deployment

```powershell
# 1. 启动本地零依赖预览服务器（完整模拟 Worker API 与 R2 Range 视频流）
npm run dev:local
# 打开 http://127.0.0.1:8788

# 2. 校验 DESIGN.md 设计系统令牌
npm run design:lint

# 3. 录屏与实机截图（需 Python Playwright + Chrome + FFmpeg）
python scripts/capture_and_record.py

# 4. 部署到 Cloudflare Workers（已配置 D1 / R2 / Observability Logs & Traces）
npx wrangler d1 execute haizhu-floral-journal-db --remote --file=./schema.sql
npx wrangler d1 execute haizhu-floral-journal-db --remote --file=./data/seed.sql
npm run deploy
```

### 项目结构

```text
floral-express-blog/
├── DESIGN.md                       # Google Labs alpha 设计规范（0 errors / 0 warnings）
├── wrangler.jsonc                  # Cloudflare Worker / D1 / R2 / Assets / Observability 配置
├── schema.sql                      # D1 数据库表结构
├── worker/index.js                 # 全栈边缘 Worker（API、Range 流媒体、RSS、Sitemap、动态 OG）
├── public/                         # 极简零框架前端（index.html, styles.css, app.js, favicon.svg）
├── data/
│   ├── posts.json                  # 10 篇已发布期刊数据快照
│   ├── seed.sql                    # D1 SQL 导入脚本
│   └── notion-import.csv           # Notion "Merge with CSV" 13 列导入文件
├── scripts/
│   ├── prepare_content.mjs         # 文章整理与图片路径改写脚本
│   ├── local_preview.mjs           # 本地预览与 Range 视频流服务
│   ├── capture_and_record.py       # 桌面/移动端 QA 截图 + 1080p MP4 合成录屏
│   ├── push_to_notion.mjs          # CSV 导出 + Notion REST API 写入脚本
│   └── sync_notion_rest.mjs        # 触发在线 Worker Notion 同步脚本
├── mcp-plugin/
│   └── haizhu-media-workbench/     # 脱敏版 Antigravity 本地 MCP 工作台插件（零密钥）
└── docs/screenshots/               # 实机截图与 README 动态预览 GIF
```

---

## License

MIT · Crafted by [HaizhuAI](https://github.com/HaizhuAI)
