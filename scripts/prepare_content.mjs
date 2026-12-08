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

const FLAGSHIP_MD = [
  '做苹果风 UI 与动效时，**告诉模型删什么，往往比告诉它加什么更重要。** 参考 X 博主 **@VaneAILab（不叫韦恩）** 的实操长文《[怎么让 Gemini 4 Neon 做出苹果风的 UI 动效](https://x.com/VaneAILab/status/2130228591401251178)》，我们彻底摒弃了深色背景、霓虹光晕与炫技式技术读数，为 **HaizhuAI** 重构了一套纯白高调、遵循真实物理弹簧方程的 **iOS Liquid Glass 沉浸式资讯与文章平台**。',
  '',
  '![HaizhuAI 3×2 纯白苹果灰液态玻璃 60fps 动效画廊](/media/haizhuai-motion-poster.jpg)',
  '*图 1：纯白 `#FFFFFF` 与苹果浅灰 `#EFEFF4` 交替的 3×2 iOS 26 液态玻璃 60fps 动效画廊（每格 640×540，总 1920×1080）。*',
  '',
  '---',
  '',
  '## 一、先把所有「炫技噪点」全部删掉',
  '',
  '很多 AI 生成的玻璃拟态页面显得廉价，不是折射算法不够强，而是画面在拼命证明“我很复杂”：',
  '',
  '- 深黑底色上强塞霓虹蓝紫绿光晕',
  '- 背景铺满工程网格线与四角十字准星',
  '- 角落堆叠 `STRETCH 116%`、`GAP 0PX` 等虚假等宽技术读数',
  '- 按钮背后硬塞彩色斜条纹以证明透明折射',
  '',
  '苹果的视觉克制恰恰相反：**删到不能再删。** 我们在 `DESIGN.md` 中直接写死反向约束：只保留纯白 `#FFFFFF` 与 iOS 系统浅灰 `#EFEFF4` 交替，让每一颗凸面液态玻璃控件在充足留白中自然投下干净柔和的冷灰漫反射阴影。',
  '',
  '---',
  '',
  '## 二、把「液体感」全部写成精确数字',
  '',
  '“高级一点、有苹果味、像液体”这类形容词每次都会被不同理解，但**物理参数不会说谎**。HaizhuAI 2.0 的整套交互引擎直接由以下量化规范驱动：',
  '',
  '| 规范维度 | 精确数值 | 作用 |',
  '| :--- | :--- | :--- |',
  '| **背景交替色** | `#FFFFFF` / `#EFEFF4` | 消除深色霓虹依赖，拉开控件层次 |',
  '| **系统主色 / 正文色** | `#3291FF` / `#1D1D1F` | 按钮、滑块轨道、输入光标与 WCAG AA 高对比正文 |',
  '| **语义确认绿** | `#34C759` | 仅用于开关 `ON` 与 `✓ Done` 完成反馈 |',
  '| **控件高度三档** | `32px / 40px / 48px` | 统一全站胶囊按钮、选项卡与搜索栏比例 |',
  '| **最小玻璃间距** | `≥ 8px`（粘连 `< 6px`） | 防止独立按钮误粘连；仅在液态融合实验区演示桥接 |',
  '| **按压弹簧** | `ω = 16, ζ = 0.6` | 干脆的指尖下压回弹 |',
  '| **X / Y 异频悬停弹簧** | X: `ω=17, ζ=0.42` · Y: `ω=12, ζ=0.34` | 横纵晃动错拍，产生液体而非硬橡皮的阻尼感 |',
  '',
  '---',
  '',
  '## 三、一个组件，只配一个动词',
  '',
  '在首页的 **3×2 纯白/苹果灰液态玻璃动效画廊** 与同步导出的 **60fps 1080p 无缝循环演示视频** 中，每个原生 iOS 控件都严格克制为**单一交互动词**：',
  '',
  '1. **Switch · 翻过去**：`#E5E5EA → #34C759` 胶囊翻转，白色 `|` 标识配半透明高光玻璃球（同时真实控制全站 Web Audio 轻触音效）。',
  '2. **Tabs · 滑过去**：分段选项卡内悬浮白色凸面玻璃块，按真实速度微幅横向拉伸后平稳落位。',
  '3. **Slider · 放大成透镜**：按住或拖动 `#3291FF` 滑块时，滑钮放大为椭圆光学玻璃透镜，内部实时折射蓝色进度条并泛出 `#5AC8FA` 青色边缘高光。',
  '4. **Action · 融回去**：`Save Issue` 与 `✓ Done` 在同一颗白玻璃胶囊内丝滑形变回弹。',
  '5. **Button · 异频弹簧**：`#3291FF` 液态蓝玻璃按钮搭载 X/Y 异频二阶弹簧方程，指针掠过时如水膜般柔和晃动。',
  '6. **Search · 捏出清除**：输入任意字符的瞬间，右侧以 `10px` 间距（`≥ 8px`）“捏”出一颗独立的圆形玻璃 `×` 清除按钮。',
  '',
  '> 你可以直接在首页 `#motion` 板块实时把玩全部 6 个控件，也可以在 `Bounce`（同频）与 `Liquid`（X/Y 异频）对比卡片、以及 `Copy / Share` 间距滑块中亲手把两颗按钮拉近到 `< 6px` 观察 SVG 液态桥接效果。',
  '',
  '---',
  '',
  '## 四、先看关键帧，再渲染 60fps 视频',
  '',
  '按照五步工作流（**给参考 → 写成数字 → 说不要什么 → 先看截图 → 短反馈迭代**），我们在导出 `haizhuai-liquid-glass-60fps.mp4` 时先做两件事：',
  '',
  '- **先验算分辨率**：3 列 × `640px` 宽 = `1920px`，2 行 × `540px` 高 = `1080px`，精确对应标准 16:9，避免比例错位或黑边。',
  '- **先抓 6 张关键帧肉眼复核**：确认零边缘重影、零字距裁切、开关落位干净后，再以确定性时间步 `window.__setTime(t)` 渲染 360 帧并经 FFmpeg 封装为 `60fps H.264 faststart` 无缝循环成片。',
  '',
  '---',
  '',
  '## 五、全站底层：Notion + Cloudflare + 脱敏 MCP 工作台',
  '',
  '- **Notion Database**：作为唯一文章编排库（`HaizhuAI Journal · Floral Express DB`），支持 CSV 一键合并与 `POST /api/sync/notion` 在线同步。',
  '- **Cloudflare Workers + D1 + R2**：托管全部 API、全文阅读器动态 OpenGraph、RSS 2.0、留言表与 HTTP `Range 206` 视频流媒体。',
  '- **haizhu-media-workbench（Antigravity 本地插件）**：生图与视频模型密钥均经 **Windows DPAPI (`CurrentUser`) + 256-bit 随机盐** 封存于本机，Agent 全程仅通过 `studio-image-a`、`studio-image-b`、`studio-video-a` 不透明别名调用，永不接触明文凭证。',
  '',
  '*致谢参考：[不叫韦恩 @VaneAILab 原帖](https://x.com/VaneAILab/status/2130228591401251178) · [dinggao.design](https://dinggao.design/) · [dinggao-ui](https://github.com/VaneAi888/dinggao-ui)*',
].join('\n');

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
      slug: 'haizhuai-ios-liquid-glass-redesign',
      notionPageId: null,
      notionUrl: NOTION_DB_URL,
      issue: 'No. 10',
      title: 'HaizhuAI 2.0：纯白苹果灰与异频弹簧重构 iOS 液态玻璃站',
      excerpt: '参考 @VaneAILab 五步量化工作流，彻底删除深色霓虹与装饰噪点：以 #FFFFFF / #EFEFF4 交替、32/40/48px 控件三档、X/Y 异频弹簧与一组件一动词重构 HaizhuAI 资讯 SaaS 落地页与 60fps 演示视频。',
      season: 'Spring',
      category: 'Design Craft',
      status: 'Published',
      featured: true,
      publishedDate: '2026-12-09',
      readMinutes: estimateReadMinutes(FLAGSHIP_MD),
      coverImage: '/media/haizhuai-cover-liquid.jpg',
      author: 'HaizhuAI',
      tags: ['UI/UX', 'Video AI', 'Cloudflare', 'Notion', 'MCP'],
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
      : '/media/haizhuai-cover-liquid.jpg';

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
