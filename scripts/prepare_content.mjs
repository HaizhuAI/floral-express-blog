#!/usr/bin/env node
/**
 * Prepares the 10 sanitized editorial articles (1 flagship launch essay + 9 existing HaizhuAI articles),
 * generates `data/posts.json` + `data/seed.sql`, and stages web-ready article images under `media-stage/`.
 * Zero secrets are ever touched or exported.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOURCE_ARTICLES_DIR = path.resolve(ROOT, '..', 'articles');
const STAGE_MEDIA_DIR = path.join(ROOT, 'media-stage');
const DATA_DIR = path.join(ROOT, 'data');

const NOTION_DB_URL = 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3';

const ARTICLE_MAP = [
  {
    dir: '2026-12-08-qwenwork-5-workflows-guide',
    slug: 'qwenwork-5-workflows-guide',
    issue: 'No. 09',
    season: 'Spring',
    category: 'AI Workflows',
    publishedDate: '2026-12-08',
    featured: false,
    tags: ['AI Office', 'Workflow', 'Agents'],
    coverFile: 'cover.jpg',
  },
  {
    dir: '2026-12-08-manus-hk-100k-credits-guide',
    slug: 'manus-hk-100k-credits-guide',
    issue: 'No. 08',
    season: 'Autumn',
    category: 'Design Craft',
    publishedDate: '2026-12-08',
    featured: false,
    tags: ['AI Office', 'UI/UX', 'Agents'],
    coverFile: '01-design-view-studio.jpg',
  },
  {
    dir: '2026-12-08-browser-3d-arduino-robotics-labs',
    slug: 'browser-3d-arduino-robotics-labs',
    issue: 'No. 07',
    season: 'Winter',
    category: 'Open Source',
    publishedDate: '2026-12-08',
    featured: false,
    tags: ['Workflow', 'UI/UX'],
    coverFile: 'cover.jpg',
  },
  {
    dir: '2026-12-07-x-17-uiux-repos-agent',
    slug: '17-open-source-uiux-repos-agent',
    issue: 'No. 06',
    season: 'Spring',
    category: 'Design Craft',
    publishedDate: '2026-12-07',
    featured: false,
    tags: ['UI/UX', 'Agents', 'Workflow'],
    coverFile: 'cover.jpg',
  },
  {
    dir: '2026-12-07-qwenwork-vip-free-guide',
    slug: 'qwenwork-vip-free-guide',
    issue: 'No. 05',
    season: 'Summer',
    category: 'AI Workflows',
    publishedDate: '2026-12-07',
    featured: false,
    tags: ['AI Office', 'Workflow'],
    coverFile: 'cover.jpg',
  },
  {
    dir: '2026-12-07-gcp-free-t4-deploy',
    slug: 'gcp-free-t4-ollama-qwen4',
    issue: 'No. 04',
    season: 'Autumn',
    category: 'Hardware & Video',
    publishedDate: '2026-12-07',
    featured: false,
    tags: ['GPU', 'Workflow'],
    coverFile: 'cover.jpg',
  },
  {
    dir: '2026-12-07-16gb-local-ai-video-guide',
    slug: '16gb-local-ai-video-models-guide',
    issue: 'No. 03',
    season: 'Autumn',
    category: 'Hardware & Video',
    publishedDate: '2026-12-07',
    featured: false,
    tags: ['Video AI', 'GPU'],
    coverFile: 'cover.jpg',
  },
  {
    dir: '2026-12-07-10-open-source-agent-repos',
    slug: '10-open-source-agent-repos',
    issue: 'No. 02',
    season: 'Summer',
    category: 'Open Source',
    publishedDate: '2026-12-07',
    featured: false,
    tags: ['Agents', 'MCP', 'Workflow'],
    coverFile: 'cover.jpg',
  },
  {
    dir: '2026-12-06-devin-t4-qwen4',
    slug: 'devin-t4-16g-qwen4-deploy',
    issue: 'No. 01',
    season: 'Winter',
    category: 'Hardware & Video',
    publishedDate: '2026-12-06',
    featured: false,
    tags: ['GPU', 'Agents'],
    coverFile: 'cover.jpg',
  },
];

const FLAGSHIP_MD = `一节稳步向前推进的复古花店列车，是我们为 **HaizhuAI** 打造的第一期发刊号。从单镜头四季切换的电影背景，到克制留白的四段滚动文案、可拖拽四季对比幕布、全局季节光尘画布与 \`⌘K\` 快捷命令面板，再到零密钥暴露的本地 MCP 工作台插件，这篇文章完整记录了整套作品的设计思路、提示词结构与工程实现。

![春季车厢：粉白绣球与黄铜扶手围绕居中赭黄色车门](/media/poster-spring.jpg)
*图 1：春季车厢关键帧（16:9 对称一点透视，居中哑光赭黄色车门作为视觉锚点）。*

---

## 一、导演提示词：为什么以“黄色车门”居中锚定？

很多 AI 视频做全屏网页背景时容易让人头晕，根本原因不是分辨率不够，而是**缺乏稳定的视觉锚点**与**镜头速度忽快忽慢**。我们将中文原版构想拆解为四项硬约束：

1. **稳定一点透视**：相机严格沿车厢中轴匀速向前推进（steady forward dolly shot），杜绝左右摇晃与急停。
2. **单一居中锚点**：远端一扇哑光赭黄色滑门始终锁定画面正中，让叠加在前景的超大标题自然获得构图平衡。
3. **随空间推进的自然换季**：春夏的粉白绣球、蕨类与尤加利 → 秋季的金黄菊花、干麦穗与银杏叶 → 冬季的覆霜白枝与淡色铁筷子花，色温随车厢纵深缓缓过渡。
4. **纯净无文字底片**：严格禁止画面出现站牌文字、水印与人物，把全部阅读焦点留给网页排版。

> 镜头以稳定匀速向前推进，穿过一节复古地铁车厢内部；车厢座椅、扶手、车顶被茂密鲜花与绿植填满，黄色车门居中作为视觉锚点；柔和自然光，浅景深，电影感。随镜头推进花卉换季：从春夏的粉白绣球与绿植，过渡到秋季金黄色花束，再到冬季覆霜的白色花枝。写实、高级、氛围感强，无文字。

![夏季玻璃穹顶花房车厢](/media/plate-summer.jpg)
*图 2：夏季车厢剧照，拱形天窗与翠绿蕨类让画面保持通透呼吸感。*

---

## 二、四段滚动叙事与排版纪律

打开首页首屏（\`y = 0\`），全屏视频直接贴边铺满整个视口，导航栏以无边框透明态浮于画面之上。当访问者向下滚动穿过 \`380vh\` 的固定影片轨道时，四段文字区块经由 \`requestAnimationFrame\` 驱动依次平滑淡入淡出：

| 幕次 | 季节氛围 | 主句 | 叙事落点 |
| :--- | :--- | :--- | :--- |
| **Act I** | 春 · 绣球 | \`Haizhu AI IS NOW Live\` | 花体斜体衬线与极细无衬线混排主视觉 |
| **Act II** | 夏 · 蕨类 | \`Work blooms where noise recedes.\` | 把繁杂工具与提示词整理为安静工作流 |
| **Act III** | 秋 · 麦穗 | \`Every draft matures in season.\` | 以 Notion 为唯一稿库，边缘网络即时送达 |
| **Act IV** | 冬 · 霜枝 | \`Private keys stay beneath the frost.\` | 密钥封存于本机加密库，与 AI 上下文彻底隔离 |

整站严格遵守两套字体与三阶正文字号：

- **花体衬线（Cormorant Garamond + 宋体衬线回退）**：承担 \`AI\`、\`Live\` 与章节标题的情绪张力。
- **几何无衬线（Plus Jakarta Sans + 中文无衬线回退）**：承担 \`Haizhu\`、\`IS NOW\`、正文段落与导航链接的秩序感，数字列统一开启 \`tabular-nums\`。
- **零装饰噪点**：不堆叠无意义的胶囊标签、眉题 kicker、虚假呼吸灯或套娃卡片边框，所有层级仅靠留白、明度与 \`1px\` 细线拉开。

![冬季绿丝绒座椅与覆霜白枝车厢](/media/plate-winter.jpg)
*图 3：冬季车厢剧照，冷冽天光穿过车门玻璃窗，与前景霜枝形成克制对比。*

---

## 三、脱敏 MCP 工作台插件：让模型永远读不到 API Key

为了在后续所有 Antigravity 项目中安全复用生图与视频模型，我们将三组接口封装为全局本地插件 **\`haizhu-media-workbench\`**，并采用四层隔离机制：

\`\`\`text
Antigravity Agent
  │  仅传递不透明别名：studio-image-a / studio-image-b / studio-video-a
  ▼
MCP Stdio Server (server/mcp_server.mjs)
  │  仅在发请求瞬间于内存中解封凭证
  ▼
Windows DPAPI Vault (%LOCALAPPDATA%\\HaizhuMediaWorkbench\\vault.dpapi)
  │  CurrentUser 加密 + 256-bit 随机盐 + 严格用户 ACL
  ▼
Literal + Regex Redactor
  │  清洗一切 Key / Bearer / URL / IP / 签名下载链接
  ▼
仅返回 { ok, profile, model, savedPath, bytes, durationMs }
\`\`\`

需要新增或轮换密钥时，人类开发者无需在聊天窗口粘贴任何明文，直接运行本地只写工作台（\`http://127.0.0.1:47891\`）或交互式 PowerShell 命令行即可完成加密封存：

\`\`\`powershell
# 交互式隐藏输入封存密钥
powershell -ExecutionPolicy Bypass -File .\\scripts\\vault_helper.ps1 -Action interactive

# 或启动本地人类专用只写工作台 Web UI
node .\\server\\workbench_ui.mjs
\`\`\`

---

## 四、Notion 数据库 + Cloudflare 边缘架构

博客采用 **Notion Database 作为内容源**，结合 Cloudflare 全家桶提供全球低延迟访问：

- **Cloudflare Workers**：承载全栈 API（\`/api/posts\`、\`/api/posts/:slug\`、\`/api/meta\`、\`/api/notes\`、\`/api/sync/notion\`）、RSS 2.0（\`/rss.xml\`）、Sitemap（\`/sitemap.xml\`）与动态 OpenGraph 元信息注入。
- **Cloudflare D1**：存储从 Notion 同步的文章元数据、完整 Markdown 正文、同步日志以及读者留言。
- **Cloudflare R2**：托管全屏循环 \`floral-express-loop.mp4\`、滚动录屏成片 \`floral-express-showcase.mp4\`、四季 2K 剧照与文章配图，完整支持 HTTP \`Range\` 206 分段流式播放与不可变强缓存。

![秋季金黄菊花与干麦穗车厢](/media/plate-autumn.jpg)
*图 4：秋季车厢剧照，暖金色午后光线贯穿整个复古地铁走廊。*

---

## 五、开源与复刻

完整前端源码、Cloudflare Worker 配置、\`DESIGN.md\` 设计系统规范、脱敏版 MCP 工作台插件源码与 1080p 滚动录屏流程均已同步至 GitHub 仓库，所有密钥均已剔除，可一键复刻并部署到你自己的 Cloudflare 与 Notion 空间。`;

function stripFrontmatterAndLead(rawMd, slug, coverFile) {
  let md = String(rawMd || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  if (md.startsWith('---\n')) {
    const end = md.indexOf('\n---\n', 4);
    if (end !== -1) md = md.slice(end + 5);
  }
  const lines = md.split('\n');
  let i = 0;
  while (i < lines.length && !lines[i].trim()) i += 1;
  // Drop duplicate top H1 heading (already rendered in article header)
  if (i < lines.length && lines[i].trim().startsWith('# ')) {
    i += 1;
    while (i < lines.length && !lines[i].trim()) i += 1;
  }
  // Drop duplicate leading cover image (already rendered as full-bleed cover plate)
  if (i < lines.length && /^!\[[^\]]*\]\((?:\.\/)?images\/[^)]+\)$/.test(lines[i].trim())) {
    const m = lines[i].trim().match(/images\/([^)]+)\)/);
    if (m && (m[1] === coverFile || m[1] === 'cover.jpg')) {
      i += 1;
      while (i < lines.length && !lines[i].trim()) i += 1;
    }
  }
  let body = lines.slice(i).join('\n').trim();
  // Rewrite relative image links to Worker /media/articles/<slug>/<file>
  body = body.replace(/!\[([^\]]*)\]\((?:\.\/)?images\/([^)\s]+)\)/g, (_, alt, file) => {
    return `![${alt}](/media/articles/${slug}/${file})`;
  });
  return body;
}

function estimateReadMinutes(md) {
  const clean = String(md || '').replace(/```[\s\S]*?```/g, ' ').replace(/[#*`>\-|]/g, ' ');
  const cjk = (clean.match(/[\u4e00-\u9fff]/g) || []).length;
  const words = (clean.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9_]+/g) || []).length;
  return Math.max(3, Math.round(cjk / 380 + words / 220));
}

function sqlStr(v) {
  if (v === null || v === undefined) return 'NULL';
  return `'${String(v).replace(/'/g, "''")}'`;
}

function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(STAGE_MEDIA_DIR, { recursive: true });

  const syncedAt = new Date().toISOString();
  const posts = [
    {
      slug: 'haizhuai-is-now-live-floral-express',
      notionPageId: null,
      notionUrl: NOTION_DB_URL,
      issue: 'No. 10',
      title: 'HaizhuAI Is Now Live：花店列车换季全屏品牌站与脱敏 MCP 工作台实录',
      excerpt: '从 Veo 3.1 四季花店列车匀速推进镜头，到花体衬线与无衬线混排的四段滚动文案、全局动态交互引擎，再到 Windows DPAPI 加密封存的本地 MCP 工作台与 Notion + Cloudflare 边缘博客全链路复盘。',
      season: 'Spring',
      category: 'Editorial',
      status: 'Published',
      featured: true,
      publishedDate: '2026-12-08',
      readMinutes: estimateReadMinutes(FLAGSHIP_MD),
      coverImage: '/media/poster-spring.jpg',
      author: 'HaizhuAI',
      tags: ['AI Office', 'Video AI', 'UI/UX', 'Cloudflare', 'Notion', 'MCP'],
      contentMd: FLAGSHIP_MD,
      syncedAt,
    },
  ];

  let copiedImages = 0;
  for (const cfg of ARTICLE_MAP) {
    const srcDir = path.join(SOURCE_ARTICLES_DIR, cfg.dir);
    const metaPath = path.join(srcDir, 'metadata.json');
    const mdPath = path.join(srcDir, 'article.md');
    if (!fs.existsSync(metaPath) || !fs.existsSync(mdPath)) {
      console.warn(`SKIP missing source: ${cfg.dir}`);
      continue;
    }
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    const rawMd = fs.readFileSync(mdPath, 'utf8');
    const contentMd = stripFrontmatterAndLead(rawMd, cfg.slug, cfg.coverFile);

    const srcImgDir = path.join(srcDir, 'images');
    const dstImgDir = path.join(STAGE_MEDIA_DIR, 'articles', cfg.slug);
    if (fs.existsSync(srcImgDir)) {
      fs.mkdirSync(dstImgDir, { recursive: true });
      for (const file of fs.readdirSync(srcImgDir)) {
        const lower = file.toLowerCase();
        if (!/\.(jpg|jpeg|png|webp|gif)$/.test(lower)) continue;
        fs.copyFileSync(path.join(srcImgDir, file), path.join(dstImgDir, file));
        copiedImages += 1;
      }
    }

    const coverPath = fs.existsSync(path.join(dstImgDir, cfg.coverFile))
      ? `/media/articles/${cfg.slug}/${cfg.coverFile}`
      : '/media/poster-spring.jpg';

    posts.push({
      slug: cfg.slug,
      notionPageId: null,
      notionUrl: NOTION_DB_URL,
      issue: cfg.issue,
      title: String(meta.title || cfg.slug).trim(),
      excerpt: String(meta.digest || '').trim(),
      season: cfg.season,
      category: cfg.category,
      status: 'Published',
      featured: Boolean(cfg.featured),
      publishedDate: cfg.publishedDate,
      readMinutes: estimateReadMinutes(contentMd),
      coverImage: coverPath,
      author: 'HaizhuAI',
      tags: cfg.tags,
      contentMd,
      syncedAt,
    });
  }

  fs.writeFileSync(path.join(DATA_DIR, 'posts.json'), JSON.stringify({ syncedAt, notionDatabaseUrl: NOTION_DB_URL, posts }, null, 2), 'utf8');

  const sqlLines = [
    '-- Auto-generated seed from synchronized Notion / HaizhuAI editorial archive',
    ...posts.map((p) => `INSERT INTO posts (slug, notion_page_id, notion_url, issue, title, excerpt, season, category, status, featured, published_date, read_minutes, cover_image, author, tags_json, content_md, synced_at) VALUES (${sqlStr(p.slug)}, ${sqlStr(p.notionPageId)}, ${sqlStr(p.notionUrl)}, ${sqlStr(p.issue)}, ${sqlStr(p.title)}, ${sqlStr(p.excerpt)}, ${sqlStr(p.season)}, ${sqlStr(p.category)}, ${sqlStr(p.status)}, ${p.featured ? 1 : 0}, ${sqlStr(p.publishedDate)}, ${Number(p.readMinutes)}, ${sqlStr(p.coverImage)}, ${sqlStr(p.author)}, ${sqlStr(JSON.stringify(p.tags))}, ${sqlStr(p.contentMd)}, ${sqlStr(p.syncedAt)}) ON CONFLICT(slug) DO UPDATE SET notion_page_id=COALESCE(excluded.notion_page_id, posts.notion_page_id), notion_url=excluded.notion_url, issue=excluded.issue, title=excluded.title, excerpt=excluded.excerpt, season=excluded.season, category=excluded.category, status=excluded.status, featured=excluded.featured, published_date=excluded.published_date, read_minutes=excluded.read_minutes, cover_image=excluded.cover_image, author=excluded.author, tags_json=excluded.tags_json, content_md=excluded.content_md, synced_at=excluded.synced_at;`),
    `INSERT INTO sync_log (source, post_count, notion_database_url, synced_at) VALUES ('notion-mcp-sync', ${posts.length}, ${sqlStr(NOTION_DB_URL)}, ${sqlStr(syncedAt)});`,
  ];
  fs.writeFileSync(path.join(DATA_DIR, 'seed.sql'), sqlLines.join('\n') + '\n', 'utf8');

  console.log(JSON.stringify({ ok: true, postCount: posts.length, copiedImages, outDir: DATA_DIR }));
}

main();
