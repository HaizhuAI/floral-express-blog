# HaizhuAI · iOS 26 Liquid Glass AI Journal & Dynamic SaaS

[![Live on Cloudflare Workers](https://img.shields.io/badge/Live-Cloudflare%20Workers-3291FF?style=flat-square&logo=cloudflare&logoColor=white)](https://floral-express.1569757091.workers.dev)
[![Notion Database](https://img.shields.io/badge/CMS-Notion%20Database-1D1D1F?style=flat-square&logo=notion&logoColor=white)](https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3)
[![Design System](https://img.shields.io/badge/Spec-DESIGN.md%20(0%20errors)-34C759?style=flat-square)](./DESIGN.md)
[![Release v2.0.0](https://img.shields.io/badge/Video%20Release-v2.0.0%20(60fps%20MP4)-0C35C0?style=flat-square)](https://github.com/HaizhuAI/floral-express-blog/releases/tag/v2.0.0)

**HaizhuAI 2.0** 彻底摒弃了 v1 阶段的复古花店列车暗色/四季设计，围绕 **AI 深度资讯、开源 Agent 指南与工程工作流** 的品牌定位，重构为一套**纯白高调、苹果 iOS 26 Liquid Glass（液态玻璃）风格的动态视频 SaaS 落地页与沉浸式资讯博客**。

- **在线站点**：[https://floral-express.1569757091.workers.dev](https://floral-express.1569757091.workers.dev)
- **纯 3×2 60fps 动效画布**：[https://floral-express.1569757091.workers.dev/motion-reel.html](https://floral-express.1569757091.workers.dev/motion-reel.html)
- **Notion 数据库**：[HaizhuAI Journal · Floral Express DB](https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3)
- **1080p MP4 视频下载（v2.0.0 Release）**：[`haizhuai-immersive-bg.mp4`](https://github.com/HaizhuAI/floral-express-blog/releases/tag/v2.0.0)（全局沉浸式液态玻璃流体光波循环背景） · [`haizhuai-liquid-glass-60fps.mp4`](https://github.com/HaizhuAI/floral-express-blog/releases/tag/v2.0.0)（60fps 无缝循环 UI 动效片） · [`haizhuai-hero-loop.mp4`](https://github.com/HaizhuAI/floral-express-blog/releases/tag/v2.0.0)（纯白高调光学晶体背景循环片）
- **设计方法论致谢**：参考不叫韦恩 **[@VaneAILab](https://x.com/VaneAILab/status/2130228591401251178)**《怎么让 Gemini 4 Neon 做出苹果风的 UI 动效》五步量化工作流（给参考 → 写成数字 → 说不要什么 → 先看截图 → 短反馈迭代），以及 [dinggao.design](https://dinggao.design/) / [dinggao-ui](https://github.com/VaneAi888/dinggao-ui)。

---

## 核心动效预览（60fps 1080p 3×2 纯白/苹果灰液态玻璃）

> 下方为 `haizhuai-liquid-glass-60fps.mp4` 压制的 960×540 · 18fps 循环动图（942 KB）。全片 3 列 × 640px、2 行 × 540px（精确 1920×1080），零网格线、零十字准星、零虚假技术读数、零深色霓虹光晕。

![HaizhuAI 3x2 iOS Liquid Glass 60fps Motion Preview](./docs/screenshots/haizhuai-motion-preview.gif)

---

## 首屏视觉与桌面端界面截图

### 1. 全局沉浸式液态玻璃流动背景 · 实时折射 `HaizhuAI` 钴蓝主字标

全站采用 `position: fixed` 全局沉浸式循环视频背景（默认播放 `veo-3.1-fast` 生成并 16:9 精裁的 `haizhuai-immersive-bg.mp4` 蓝青液态玻璃光波，右下角可一键切换 `Liquid Waves` / `Crystal Optics` 及播放暂停），叠加鼠标响应焦散光影与滚动深度渐变。巨幅 `#0C35C0` 字标上方悬浮 **6 块真实可交互的 iOS 26 液态玻璃控件**，下方 Today、文章库、MCP 设置页与文章阅读器均以半透明 iOS 26 液态玻璃窗口悬浮于流动光影之上，实时触发 `backdrop-filter` 折射。

![HaizhuAI Hero Desktop](./docs/screenshots/01-hero-desktop.png)

### 2. App Store `Today` 风格每日精选与语音速览

非对称双栏精选卡片 + 底部 Web Speech API 每日语音速览栏（内嵌放大镜光学透镜进度滑块）。旗舰文章 No. 10 封面 `haizhuai-cover-liquid.jpg` 由本地 DPAPI 封存插件调用 `seedream5.0_pro` 生成。

![Today Briefing Desktop](./docs/screenshots/02-today-desktop.png)

### 3. 「一组件，一动词」实时 3×2 液态玻璃画廊

支持顶部 iOS 分段选项卡在 **`Live Controls`（实时弹簧物理可玩）** 与 **`60fps Video`（1080p 成片播放/下载）** 间一键切换：

| 位置 | 背景色 | 控件 | 唯一交互动词 | 真实功能 |
| :--- | :--- | :--- | :--- | :--- |
| R1C1 | `#FFFFFF` | **Switch** | 翻过去 | 同步控制全站 Web Audio API 轻触音效 |
| R1C2 | `#EFEFF4` | **Tabs** | 滑过去 | 速度耦合横向微幅拉伸的悬浮白玻璃滑块 |
| R1C3 | `#FFFFFF` | **Action** | 融回去 | `Save Issue` ↔ `✓ Done` 同胶囊平滑形变 |
| R2C1 | `#EFEFF4` | **Slider** | 放大透镜 | 拖动放大为折射蓝轨与 `#5AC8FA` 青色高光边缘的椭圆透镜 |
| R2C2 | `#FFFFFF` | **Button** | 异频弹簧 | X/Y 异频二阶弹簧 ODE 阻尼晃动 |
| R2C3 | `#EFEFF4` | **Search** | 捏出清除 | 输入后以 `10px` 间距（`≥ 8px`）捏出独立圆形 `×` 按钮 |

![Motion Checkerboard Desktop](./docs/screenshots/03-motion-checkerboard-desktop.png)

### 4. 量化物理实验室（同频 vs X/Y 异频 · `< 6px` SVG 液态桥接）

左侧直接对比**同频弹簧**（`Bounce`, `ω=16, ζ=0.55`）与 **X/Y 异频弹簧**（`Liquid`, `ωx=17, ζx=0.42` / `ωy=12, ζy=0.34`）；右侧拖动间距滑块将 `Copy` / `Share` 两颗玻璃按钮拉近至 **`< 6px`** 时（下图 `3px`），触发 SVG `#liquid-goo` 滤镜演示液态粘连桥接，拉开至 **`≥ 8px`** 恢复独立胶囊。

![Physics Lab SVG Liquid Cohesion Desktop](./docs/screenshots/04-physics-lab-desktop.png)

### 5. Notion + D1 文章索引库 & `Ctrl+K` / `⌘K` iOS Spotlight

<table>
  <tr>
    <td><img src="./docs/screenshots/05-library-desktop.png" alt="Article Library" /></td>
    <td><img src="./docs/screenshots/08-spotlight-desktop.png" alt="iOS Spotlight Search" /></td>
  </tr>
  <tr>
    <td align="center"><b>文章库</b>（滑动分段分类筛选 + 捏出 <code>×</code> 即时搜索）</td>
    <td align="center"><b>全局 Spotlight（<code>Ctrl+K</code> / <code>⌘K</code>）</b>（输入即捏出 <code>48×48px</code> 清除键）</td>
  </tr>
</table>

### 6. iOS 沉浸式阅读器与悬浮液态玻璃阅读 Dock

访问 `/journal/:slug` 自动注入动态 OpenGraph Meta，内置桌面端粘性目录 TOC、浅色 Xcode 风格代码块、图片点击放大灯箱，以及底部 `48px` **悬浮液态玻璃 Reading Dock**（返回文章库、阅读进度 `%`、`Aa` 字号透镜滑块、语音朗读、分享链接复制）。

![Article Reader with Floating Reading Dock](./docs/screenshots/07-reader-desktop.png)

### 7. iOS 设置风格脱敏 MCP 模型工作台（Zero-Secret Studio）

所有生图与视频 API 密钥均通过本地 Antigravity 插件 **`haizhu-media-workbench`** 封存于 **Windows DPAPI (`CurrentUser`) + 256-bit 随机盐**，Agent 仅传不透明别名（`studio-image-a`、`studio-image-b`、`studio-video-a`），永不接触明文密钥与上游 URL。

<table>
  <tr>
    <td><img src="./docs/screenshots/06-studio-desktop.png" alt="iOS Settings MCP Studio" /></td>
    <td><img src="./docs/screenshots/12-mcp-workbench-ui.png" alt="Local Workbench Web UI" /></td>
  </tr>
  <tr>
    <td align="center"><b>站内 iOS 分组列表 + 4 步脱敏调用追踪</b></td>
    <td align="center"><b>本机人类专用凭据管理台（<code>127.0.0.1:47891</code>）</b></td>
  </tr>
</table>

### 8. 移动端适配（`390×844` @2x · 零横向溢出）

<table>
  <tr>
    <td width="50%"><img src="./docs/screenshots/09-mobile-hero.png" alt="Mobile Hero" /></td>
    <td width="50%"><img src="./docs/screenshots/10-mobile-library.png" alt="Mobile Article Library" /></td>
  </tr>
  <tr>
    <td align="center"><b>iPhone 首屏</b>（纯净堆叠液态玻璃控件）</td>
    <td align="center"><b>iPhone 文章库</b>（横向滑动分段选项卡）</td>
  </tr>
</table>

---

## 量化设计规范速查（见 [`DESIGN.md`](./DESIGN.md)）

已通过 `npx -y -p "@google/design.md" designmd lint DESIGN.md` 校验（**0 errors**）：

| 维度 | 精确数值 | 说明 |
| :--- | :--- | :--- |
| **交替背景** | `#FFFFFF` / `#EFEFF4` | 彻底告别深色背景与霓虹光晕 |
| **系统主色 / 主字标** | `#3291FF` / `#0C35C0` | 主按钮、滑块轨、光标与首屏折射字标 |
| **透镜青色高光** | `#5AC8FA` | 仅用于按压放大透镜内边缘与蓝玻璃倒角 |
| **语义确认绿** | `#34C759` | 仅用于开关 `ON` 与 `✓ Done / Synced` 图标 |
| **正文 / 辅助文字** | `#1D1D1F` / `#5B5B60` | WCAG AA 高对比度（`#5B5B60` 在 `#EFEFF4` 上 `5.8:1`） |
| **控件高度三档** | `32px` / `40px` / `48px` | 全站胶囊、分段器、搜索框与悬浮 Dock 统一档位 |
| **最小玻璃间距** | `≥ 8px`（粘连 `< 6px`） | 防止独立按钮误粘连；Search 清除键固定 `10px` |
| **按压弹簧** | `ω = 16, ζ = 0.6` | 干脆的指尖下压回弹 |
| **X / Y 异频悬停弹簧** | X: `ω=17, ζ=0.42` · Y: `ω=12, ζ=0.34` | 横纵错拍阻尼，模拟真实水膜液体感 |
| **反向删除清单** | 禁止网格线 / 十字准星 / 技术读数 / 彩色斜条纹 / `transition: all` | 保持 Apple 级留白与克制 |

---

## 技术架构与目录结构

```text
floral-express-blog/
├── DESIGN.md                       # 量化 iOS 26 Liquid Glass 设计规范（0 errors）
├── wrangler.jsonc                  # Cloudflare Workers / D1 / R2 / Assets / Observability
├── worker/index.js                 # 边缘 API、R2 Range 206 视频流、动态 OG、RSS/Sitemap
├── public/
│   ├── index.html                  # HaizhuAI 2.0 落地页 + 阅读器 + Spotlight
│   ├── styles.css                  # 纯白/苹果灰 Liquid Glass 视觉系统（零 transition: all）
│   ├── app.js                      # 数值二阶弹簧 ODE 引擎、SVG 桥接、Web Audio/Speech
│   ├── motion-reel.html            # 确定性 1920×1080 3×2 60fps 动效渲染画布（window.__setTime）
│   └── favicon.svg                 # Apple 蓝液态玻璃 H 图标
├── scripts/
│   ├── prepare_content.mjs         # 生成 data/posts.json、seed.sql 并整理文章配图
│   ├── push_to_notion.mjs          # 导出 BOM UTF-8 CSV（Notion Merge with CSV）或 REST 推送
│   ├── local_preview.mjs           # 本地 127.0.0.1:8788 预览服务器（支持 Range 206）
│   └── capture_and_record.py       # Playwright 自动化交互 QA 与桌面/移动端截图脚本
├── data/
│   ├── notion-import.csv           # 13 列标准 Notion 导入表（10 篇已发布文章）
│   └── seed.sql                    # Cloudflare D1 初始化 SQL
├── docs/screenshots/               # 全站 v2.0 截图与 960p/18fps 动图
└── mcp-plugin/
    └── haizhu-media-workbench/     # 完整脱敏的 Antigravity 本地 MCP 插件源码与安装脚本
```

---

## 本地运行与复现

```powershell
# 1. 重新生成文章 JSON、D1 SQL 与 Notion 导入 CSV
node scripts/prepare_content.mjs
node scripts/push_to_notion.mjs

# 2. 校验 DESIGN.md 规范
npx -y -p "@google/design.md" designmd lint DESIGN.md

# 3. 启动本地预览（默认 http://127.0.0.1:8788，含 HTTP 206 视频流）
node scripts/local_preview.mjs

# 4. 运行 Playwright 全站交互 QA 与桌面/移动端截图
python scripts/capture_and_record.py
```

### 部署至 Cloudflare（Workers + D1 + R2 + Static Assets）

```powershell
npx wrangler d1 execute haizhu-floral-journal-db --remote --file=./data/seed.sql
npx wrangler deploy
```

### Notion 数据同步

- **零代码导入**：打开 Notion 数据库 [`HaizhuAI Journal · Floral Express DB`](https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3) → 右上角 `•••` → `Merge with CSV` → 选择 [`data/notion-import.csv`](./data/notion-import.csv)。
- **API 在线同步**：在 Cloudflare Worker 配置 `NOTION_TOKEN` 与 `SYNC_SECRET` Secret 后，调用 `POST /api/sync/notion`。

### 安装脱敏 MCP 插件（`haizhu-media-workbench`）

详见 [`mcp-plugin/haizhu-media-workbench/README.md`](./mcp-plugin/haizhu-media-workbench/README.md)。凭据仅通过本机交互式 Web UI（`http://127.0.0.1:47891`）或 `scripts/vault_helper.ps1 -Interactive` 写入 `%LOCALAPPDATA%\HaizhuMediaWorkbench\vault.dpapi`（Windows DPAPI `CurrentUser` 加密 + NTFS 私有 ACL），**本仓库不含任何 API Key、Token 或上游服务器地址**。

---

## 安全与兼容说明

- **零凭据泄露**：发布前已对仓库内全部受跟踪文本文件执行正则审计，确认零 `sk-` / `kw-` / `sgw-` / `gho_` / `ntn_`、零上游域名与 IP、零 `.env` / `.dpapi` / `.salt`。
- **旧链接平滑兼容**：v1/v1.5 旗舰文章路径 `/journal/ai-office-is-now-live-floral-express` 与 `/journal/haizhuai-is-now-live-floral-express` 均在 Worker 侧无损映射至新版 `/journal/haizhuai-ios-liquid-glass-redesign`。
- **可观测性**：Cloudflare Worker 已开启 Logs（100% 采样）与 Traces（20% 采样）。
