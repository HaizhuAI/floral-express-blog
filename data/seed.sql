-- Auto-generated seed from synchronized Notion / HaizhuAI editorial archive
INSERT INTO posts (slug, notion_page_id, notion_url, issue, title, excerpt, season, category, status, featured, published_date, read_minutes, cover_image, author, tags_json, content_md, synced_at) VALUES ('haizhuai-is-now-live-floral-express', NULL, 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3', 'No. 10', 'HaizhuAI Is Now Live：花店列车换季全屏品牌站与脱敏 MCP 工作台实录', '从 Veo 3.1 四季花店列车匀速推进镜头，到花体衬线与无衬线混排的四段滚动文案、全局动态交互引擎，再到 Windows DPAPI 加密封存的本地 MCP 工作台与 Notion + Cloudflare 边缘博客全链路复盘。', 'Spring', 'Editorial', 'Published', 1, '2026-12-08', 4, '/media/poster-spring.jpg', 'HaizhuAI', '["AI Office","Video AI","UI/UX","Cloudflare","Notion","MCP"]', '一节稳步向前推进的复古花店列车，是我们为 **HaizhuAI** 打造的第一期发刊号。从单镜头四季切换的电影背景，到克制留白的四段滚动文案、可拖拽四季对比幕布、全局季节光尘画布与 `⌘K` 快捷命令面板，再到零密钥暴露的本地 MCP 工作台插件，这篇文章完整记录了整套作品的设计思路、提示词结构与工程实现。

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

打开首页首屏（`y = 0`），全屏视频直接贴边铺满整个视口，导航栏以无边框透明态浮于画面之上。当访问者向下滚动穿过 `380vh` 的固定影片轨道时，四段文字区块经由 `requestAnimationFrame` 驱动依次平滑淡入淡出：

| 幕次 | 季节氛围 | 主句 | 叙事落点 |
| :--- | :--- | :--- | :--- |
| **Act I** | 春 · 绣球 | `Haizhu AI IS NOW Live` | 花体斜体衬线与极细无衬线混排主视觉 |
| **Act II** | 夏 · 蕨类 | `Work blooms where noise recedes.` | 把繁杂工具与提示词整理为安静工作流 |
| **Act III** | 秋 · 麦穗 | `Every draft matures in season.` | 以 Notion 为唯一稿库，边缘网络即时送达 |
| **Act IV** | 冬 · 霜枝 | `Private keys stay beneath the frost.` | 密钥封存于本机加密库，与 AI 上下文彻底隔离 |

整站严格遵守两套字体与三阶正文字号：

- **花体衬线（Cormorant Garamond + 宋体衬线回退）**：承担 `AI`、`Live` 与章节标题的情绪张力。
- **几何无衬线（Plus Jakarta Sans + 中文无衬线回退）**：承担 `Haizhu`、`IS NOW`、正文段落与导航链接的秩序感，数字列统一开启 `tabular-nums`。
- **零装饰噪点**：不堆叠无意义的胶囊标签、眉题 kicker、虚假呼吸灯或套娃卡片边框，所有层级仅靠留白、明度与 `1px` 细线拉开。

![冬季绿丝绒座椅与覆霜白枝车厢](/media/plate-winter.jpg)
*图 3：冬季车厢剧照，冷冽天光穿过车门玻璃窗，与前景霜枝形成克制对比。*

---

## 三、脱敏 MCP 工作台插件：让模型永远读不到 API Key

为了在后续所有 Antigravity 项目中安全复用生图与视频模型，我们将三组接口封装为全局本地插件 **`haizhu-media-workbench`**，并采用四层隔离机制：

```text
Antigravity Agent
  │  仅传递不透明别名：studio-image-a / studio-image-b / studio-video-a
  ▼
MCP Stdio Server (server/mcp_server.mjs)
  │  仅在发请求瞬间于内存中解封凭证
  ▼
Windows DPAPI Vault (%LOCALAPPDATA%\HaizhuMediaWorkbench\vault.dpapi)
  │  CurrentUser 加密 + 256-bit 随机盐 + 严格用户 ACL
  ▼
Literal + Regex Redactor
  │  清洗一切 Key / Bearer / URL / IP / 签名下载链接
  ▼
仅返回 { ok, profile, model, savedPath, bytes, durationMs }
```

需要新增或轮换密钥时，人类开发者无需在聊天窗口粘贴任何明文，直接运行本地只写工作台（`http://127.0.0.1:47891`）或交互式 PowerShell 命令行即可完成加密封存：

```powershell
# 交互式隐藏输入封存密钥
powershell -ExecutionPolicy Bypass -File .\scripts\vault_helper.ps1 -Action interactive

# 或启动本地人类专用只写工作台 Web UI
node .\server\workbench_ui.mjs
```

---

## 四、Notion 数据库 + Cloudflare 边缘架构

博客采用 **Notion Database 作为内容源**，结合 Cloudflare 全家桶提供全球低延迟访问：

- **Cloudflare Workers**：承载全栈 API（`/api/posts`、`/api/posts/:slug`、`/api/meta`、`/api/notes`、`/api/sync/notion`）、RSS 2.0（`/rss.xml`）、Sitemap（`/sitemap.xml`）与动态 OpenGraph 元信息注入。
- **Cloudflare D1**：存储从 Notion 同步的文章元数据、完整 Markdown 正文、同步日志以及读者留言。
- **Cloudflare R2**：托管全屏循环 `floral-express-loop.mp4`、滚动录屏成片 `floral-express-showcase.mp4`、四季 2K 剧照与文章配图，完整支持 HTTP `Range` 206 分段流式播放与不可变强缓存。

![秋季金黄菊花与干麦穗车厢](/media/plate-autumn.jpg)
*图 4：秋季车厢剧照，暖金色午后光线贯穿整个复古地铁走廊。*

---

## 五、开源与复刻

完整前端源码、Cloudflare Worker 配置、`DESIGN.md` 设计系统规范、脱敏版 MCP 工作台插件源码与 1080p 滚动录屏流程均已同步至 GitHub 仓库，所有密钥均已剔除，可一键复刻并部署到你自己的 Cloudflare 与 Notion 空间。', '2026-12-08T16:15:28.407Z') ON CONFLICT(slug) DO UPDATE SET notion_page_id=COALESCE(excluded.notion_page_id, posts.notion_page_id), notion_url=excluded.notion_url, issue=excluded.issue, title=excluded.title, excerpt=excluded.excerpt, season=excluded.season, category=excluded.category, status=excluded.status, featured=excluded.featured, published_date=excluded.published_date, read_minutes=excluded.read_minutes, cover_image=excluded.cover_image, author=excluded.author, tags_json=excluded.tags_json, content_md=excluded.content_md, synced_at=excluded.synced_at;
INSERT INTO posts (slug, notion_page_id, notion_url, issue, title, excerpt, season, category, status, featured, published_date, read_minutes, cover_image, author, tags_json, content_md, synced_at) VALUES ('qwenwork-5-workflows-guide', NULL, 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3', 'No. 09', '别再通宵改 PPT 了！千问办公 5 套高效实战指令，新客顺手领 1 个月 VIP', '整理 5 套可直接套用的千问办公高频指令模板：会议纪要转 PPT、杂乱表格清洗、长合同核查、一句话做网页与浏览器自动巡检，附最新下载直链与首月 VIP 领取指南。', 'Spring', 'AI Workflows', 'Published', 0, '2026-12-08', 4, '/media/articles/qwenwork-5-workflows-guide/cover.jpg', 'HaizhuAI', '["AI Office","Workflow","Agents"]', '很多人装了 AI 办公软件，打开后对着输入框发呆三分钟，最后还是问了一句“帮我润色这段话”，关掉窗口继续通宵手动调 PPT、算 Excel、翻几十页 PDF。

问题不在工具不够强，而在于**把能直接交付文件的桌面 Agent，当成了普通聊天框**。

阿里的一站式 AI 办公平台 **千问办公（QwenWork）** 最近仍在开放新客首月福利：**通过官方直链下载安装，登录后跑完第一次有效对话任务，即可免费领取 1 个月 VIP**（不用拉好友、不用转发集赞）。为了帮你装上就能直接省时间，下面直接整理 **5 套最值得照抄的高频实战场景与指令模板**。

### 最新官方下载直链（长按下方代码块复制，粘贴到电脑浏览器打开）

```text
https://qwenwork.cn/download?utm_source=rentuibang&utm_content=banner2135
```

- **5 套模板**：覆盖 PPT、Excel、PDF、网页与浏览器自动化
- **1 个月 VIP**：新用户完成首次有效任务按规则领取
- **多模型切换**：千问、Kimi、DeepSeek、GLM 与不定期免费档

---

## 场景一：杂乱纪要与调研报告，直接出可编辑 PPT

写汇报最耗时的从来不是结论，而是“把几千字拆成每页 3 个要点、配结构图、统一排版”。在千问办公的幻灯片工作台里，把本地 Word 或 PDF 直接拖进去，配合明确的角色与页数限制，就能生成可预览、可继续微调的 PPT 初稿。

**推荐指令（先选千问或 Kimi 处理长文档）：**

```text
读取这份本地调研报告，提炼成一份 10 页的管理层汇报 PPT 初稿。要求：第 1 页给核心结论，中间按“现状数据、关键瓶颈、竞品对比、行动方案、资源需求”分页，每页正文不超过 60 字，并标出适合放柱状图或对比卡的位置。
```

![奶油色洞石桌面上的极简演示文稿印样](/media/articles/qwenwork-5-workflows-guide/01-ppt-report-macro.jpg)
*图 1：把会议录音转写或零散要点直接丢进幻灯片工作台，先拿到可微调的成品初稿再润色。*

---

## 场景二：多张脏乱 Excel 报表，一键清洗算同比环比

财务、运营与电商同学最怕月底合并十几张格式不统一的表格：空行、重复订单、日期格式混乱，手写公式稍不注意就错位。用桌面端直接读取本地文件夹里的表格，让它输出规范化的新 Excel 文件并附上计算公式。

**推荐指令（逻辑计算推荐切换 DeepSeek 或千问）：**

```text
帮我清洗并合并当前选中的 3 份月度销售 Excel：去除完全重复的行、统一日期为 YYYY-MM-DD、过滤金额为负的异常测试单。新建汇总表，按品类计算销售额、环比与同比变化，保留可自动更新的 Excel 公式，并用 3 句话总结涨跌幅最明显的品类。
```

---

## 场景三：几十页合同与招标文件，快速排雷并溯源

面对几十页 PDF 协议或行业白皮书，网页工具经常因为字数截断漏掉关键补充条款。依托桌面端本地文件解析与百万级上下文能力，可以直接让它逐条排查风险并标注页码出处，人工复核效率翻倍。

**推荐指令（超长文档优先切换 Kimi）：**

```text
通读这份 PDF 合同，重点核查“付款节点、违约责任、自动续约条款、知识产权归属、单方解约条件”五个方面。列出所有对我方不利或表述模糊的条款，必须附上原文段落摘录与所在页码，并给出稳妥的修改建议措辞。
```

![阳光书房里的极简表格屏幕与文件盒](/media/articles/qwenwork-5-workflows-guide/02-excel-contract-desk.jpg)
*图 2：本地直读多份 Excel 报表与几十页 PDF 合同，省去手动拆分复制的繁琐步骤。*

---

## 场景四：零代码做产品落地页与活动展示页

临时需要给项目做一个内部看板、活动邀请函或产品介绍页，不用再等排期写前端。在千问办公的设计与网页工作台里，直接描述受众、配色风格和核心模块，几分钟就能拿到结构清晰、支持预览发布的前端页面。

**推荐指令：**

```text
帮我做一个简洁浅色系的产品内测报名单页，包含顶部一句话价值主张、3 个核心功能亮点、常见问题折叠区与底部预约说明。要求桌面端与手机端都能正常浏览，文案克制不浮夸，不要使用花哨的霓虹渐变。
```

---

## 场景五：接管浏览器 + 定时任务，把琐事变成自动流水线

每天早上打开十几个网页盯行业公告、查后台数据、填重复表单，最消磨精力。授权千问办公接管本机已登录的 **Chrome 或 Edge** 后，可以让它自动搜集信息并填报；还能通过技能市场与定时任务把这套动作固定下来，配合钉钉生态同步团队进度。

> **电商与多店运营小提示**：日常需要频繁巡检店铺数据、整理商品清单的同学，可以把每天的固定统计做成定时任务；新客也可留意官方客户端内是否有面向淘宝、拼多多、京东、抖音、小红书从业者的专项首月认证福利。

**核心安全边界**：授权接管浏览器查资料、填常规表单非常顺手，但涉及资金转账、支付密码或高敏感企业内网审批时，务必保持人工二次确认。

![傍晚六点阳光洒落的整洁办公桌](/media/articles/qwenwork-5-workflows-guide/03-early-offwork-evening.jpg)
*图 3：把重复的网页巡检、填表与周报汇总沉淀为固定流程，把时间留给真正需要判断的工作。*

---

## 2 分钟上手与首月 VIP 领取步骤

### 第 1 步：复制下方直链，到电脑浏览器下载安装
支持 **Windows、macOS、Linux、HarmonyOS** 及网页端。手机阅读时**长按下方黑色代码框复制直链**，发送到微信「文件传输助手」，在电脑浏览器粘贴打开即可获取对应安装包：

```text
https://qwenwork.cn/download?utm_source=rentuibang&utm_content=banner2135
```

### 第 2 步：新用户快捷注册登录
支持手机号、钉钉、淘宝、支付宝快捷登录（首月免费福利一般仅限新用户）。

### 第 3 步：立刻跑完上面任意 1 条指令（必做！）
**只注册登录不执行任务不会发放会员。** 随便复制前文 5 个场景中的 1 条指令发给它，等第一个有效任务完整跑完，即可按客户端提示领取 **1 个月 VIP**；平时切换模型时也记得留意官方不定期放出的**限时免费模型**（如近期可体验的 MiniMax）。

> **活动与推广说明**：本文包含千问办公官方域名（`qwenwork.cn`）推广下载直链。首月 VIP 领取资格、名额截止时间、积分额度及限时免费模型名单均以官方客户端实时页面规则为准；合同审查等专业内容建议结合人工复核。

**收藏这 5 套指令，下回要赶 PPT 或合报表时直接拿来套用。** 长按上方黑色代码框即可复制最新下载直链。', '2026-12-08T16:15:28.407Z') ON CONFLICT(slug) DO UPDATE SET notion_page_id=COALESCE(excluded.notion_page_id, posts.notion_page_id), notion_url=excluded.notion_url, issue=excluded.issue, title=excluded.title, excerpt=excluded.excerpt, season=excluded.season, category=excluded.category, status=excluded.status, featured=excluded.featured, published_date=excluded.published_date, read_minutes=excluded.read_minutes, cover_image=excluded.cover_image, author=excluded.author, tags_json=excluded.tags_json, content_md=excluded.content_md, synced_at=excluded.synced_at;
INSERT INTO posts (slug, notion_page_id, notion_url, issue, title, excerpt, season, category, status, featured, published_date, read_minutes, cover_image, author, tags_json, content_md, synced_at) VALUES ('manus-hk-100k-credits-guide', NULL, 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3', 'No. 08', '速冲！Manus 香港「今日 App」免费领 10 万积分，约值 500 美元（附 AI 设计实操攻略）', '庆祝登顶香港 App Store 今日 App，Manus 限时 72 小时面向香港地区新老用户免费送 100,000 积分（12 月 10 日 17:00 截止），附领取步骤与 Design View 2K 视觉出图攻略。', 'Autumn', 'Design Craft', 'Published', 0, '2026-12-08', 5, '/media/articles/manus-hk-100k-credits-guide/01-design-view-studio.jpg', 'HaizhuAI', '["AI Office","UI/UX","Agents"]', '年底最大的一波 AI Agent 与 AI 设计算力羊毛来了。

为了庆祝 **Manus** 拿下香港 App Store **「今日 App」（App of the Day）** 推荐，官方上线了 **限时 72 小时** 的香港地区专属线上活动：**新老用户均可免费领取 100,000 积分（10 万 Credits）**。

注意时间极其紧迫：活动窗口为 **北京时间 2026 年 12 月 7 日 17:00 至 12 月 10 日 17:00**（UTC 12 月 7 日 09:00 至 12 月 10 日 09:00）。按本文发布时间算，距离截止只剩 **约 43 小时**。

> **100,000**（新老用户可领） ｜ **约 $500**（按公开单价换算） ｜ **12/10 17:00**（北京时间截止）

## 先算账：10 万 Manus 积分到底有多值钱？

平时用过 Manus 的朋友都知道，它不像普通聊天机器人那样按字数包月，而是在云端真正为你拉起虚拟机、跑浏览器抓取、调视觉模型和写代码，属于典型的“重算力消耗型”平台。

按照 Manus 公开的订阅基准（约 **$0.005 / 积分**，即 1 美元约 200 积分）：

- **免费版**：每日刷新 **300 积分**（且仅限轻量模型），攒够 10 万积分相当于连续不断签到 **333 天**。
- **Pro 订阅（$20/月）**：每月 **4,000 积分**，10 万积分相当于整整 **25 个月**。
- **Max 顶配（$200/月）**：每月 **40,000 积分**，10 万积分直接等于 **2.5 个月 Max 会员额度**，账面参考价值约 **$500 美元**。

而且 Manus 的计费逻辑非常友好：**只有 Agent 正在执行任务时才动态扣除积分**（LLM 推理 + 云端虚拟机 + 第三方数据接口），**跑完后保留的文件、图片、PPT 和在线部署网页都不会继续扣费**。

## 3 步领取指南（先列任务再点击！）

**开始前先划重点：** 本次赠送的大额活动积分带有**严格的使用期限**（绑定本次 72 小时活动窗口/官方指定有效期，过期清零）。强烈建议先看完下文把要跑的 AI 设计和调研任务列好，再一口气领完集中消耗。

- **第 1 步：确认地区环境与账号登录**
  打开 Manus 官方网站或 iOS / Android 官方 App（港版 App Store 可直接搜索 `Manus`）。本次活动面向 **香港地区** 专属开放，需在合规的香港地区网络环境与活动资格下登录账号（支持 Google、Apple 账号或常用邮箱登录，新老用户均可查看资格）。
- **第 2 步：进入官方活动页**
  在 App 首页横幅中找到 **Hong Kong App of the Day** 活动入口，或直接访问官网活动中心：

```text
官网主页：https://manus.im
活动中心：https://manus.im/events
```

- **第 3 步：点击「Claim now」秒到账**
  在活动页面核对账户邮箱与到期提醒后，点击 **「Claim now」** 按钮，100,000 积分即会自动充入余额。若页面未弹出或提示暂不符合条件，请刷新页面核对地区资格与实时活动库存，以 Manus 官方页显示为准。

> 错过限时窗口怎么办？Manus 常规免费额度依然长期可用：新用户注册赠送初始积分、每日登录刷新 300 免费积分，也可通过官方邀请机制与社区用例共创活动获取额外算力。

## 重点安利：为什么 AI 设计党一定要趁这波冲 Design View？

很多设计师和内容创作者对 Manus 的印象还停留在“写报告、爬网页”，其实它今年最惊艳的进化是内置的 **Design View（智能设计画布）**。

它的底层直接接入了 **Google Nano Banana Pro（及 Nano Banana 2.1 等新版本）** 等高保真视觉模型，把“盲盒式文生图”变成了可控的 **交互式图层工作台**：

- **Mark Tool 局部点选精修**：不用重写一整段提示词赌运气。在画布上点一下沙发、瓶盖或人物外套，直接说“把沙发换成低饱和鼠尾草绿”，周围光影、构图和背景纹丝不动。
- **画面文字直接提取编辑（Direct Text Editing）**：传统 AI 做海报最怕字体糊成乱码。Design View 支持识别海报、包装、菜单与幻灯片里的文字元素，直接在工作区修改标题、价格和标签。
- **参考图光影透视合成**：把真实产品图、灯具或 Logo 直接拖进画布，模型会自动匹配目标场景的光向、反射和透视角度。
- **多比例批量出图 + 移动端改图**：一条指令同时输出 `1:1`、`9:16`、`21:9` 等多平台尺寸，配合手机端“长按标记 + 语音提需求”，通勤路上也能改稿。
- **Canva Connector 联动**：打通 Canva 连接器，直接把调研资料、PDF 或 Word 文档转成可继续二次编辑的多页轮播图和演示稿。

![图 1：Manus Design View 分层画布理念示意](/media/articles/manus-hk-100k-credits-guide/01-design-view-studio.jpg)
*图 1：Manus Design View 分层画布理念示意：底层背景、主体光影与 Mark Tool 局部选区解耦，改细节不必重抽整图。*

## 一张图看懂：10 万积分含金量与 4 大消耗优先级

![图 2：100,000 积分横向含金量换算与 72 小时高价值消耗优先级图谱](/media/articles/manus-hk-100k-credits-guide/02-credits-value-infographic.jpg)
*图 2：100,000 积分横向含金量换算与 72 小时高价值消耗优先级图谱（建议长按保存）。*

## 拿来即用：3 套最值得拿 10 万积分跑满的高能指令

别拿这 10 万积分去问“今天天气怎么样”或润色三句话，直接上平时 Pro/免费版舍不得跑的重型多模态任务：

### 指令 1：品牌/电商主视觉批量出图（Design View）

```text
请进入 Design View，为一款主打「冷萃乌龙茶」的极简玻璃瓶饮品设计一套冬季上市视觉素材。
要求：同时输出 16:9 官网首图、3:4 小红书封面与 9:16 竖版海报共 3 种比例；
主视觉采用暗调玄武岩与暖金色逆光，突出玻璃瓶身凝结的水珠与琥珀色茶汤通透感；
保留干净的顶部标题留白区，便于后续直接编辑中英文主标题，并生成 2 套不同配色方案对比。
```

### 指令 2：年终汇报 / 行业深度调研 PPT（AI Slides）

```text
请先执行多源网络检索，梳理 2026 年全球主流 AI 设计与多模态生图模型（涵盖图像精度、文字可控性、局部编辑、定价模式与商用生态）的最新格局，
随后直接生成一份 18 页、适合设计团队内部分享的演示文稿。
要求：第 1 页给核心判断，每页正文精炼并搭配对比图或时间线，所有关键数据标注发布月份与官方来源名称，配色采用深石板灰搭配紫罗兰与香槟金点缀。
```

### 指令 3：全网竞品并发调研 + 交互式展示网页（Wide Research + Web）

```text
请对当前海外最受欢迎的 12 个 AI 创意工作流工具展开 Wide Research 并发调研，整理它们的核心卖点、免费额度、付费档位、目标人群与用户高频吐槽点。
完成后交付两份成品：
1）一份结构清晰的 Markdown 深度对比报告；
2）一个支持按「设计/视频/演示/编程」分类筛选的浅色杂志风交互式单页网站，确保桌面端与手机端都能正常浏览并可直接预览部署。
```

![图 3：趁大额算力窗口集中跑完高价值创意成品](/media/articles/manus-hk-100k-credits-guide/03-agent-multimodal-desk.jpg)
*图 3：趁大额算力窗口集中跑完海报组图、年终汇报 PPT 与交互式网页原型，成品留存不扣积分。*

## 领取前必看的 3 条避坑与合规提醒

1. **盯紧北京时间截止点**：活动于 **12 月 10 日 17:00（北京时间）** 结束，赠送积分有明确有效期且大概率不支持顺延，建议今晚或明天就把重任务挂上去跑，并及时把生成的图片、PPT、源码打包下载到本地。
2. **严禁多号刷取**：高额地区活动通常配有严格的风控审核，单账号正常体验即可，避免频繁切换环境或批量注册导致账号受限或积分回收。
3. **遵守地区活动条款与网络规范**：本次为 Manus 官方香港地区限定活动，仅建议身处香港或具备合法合规网络环境的读者按官方规则参与；活动细则、剩余额度与支持模型名单请以 Manus 官方客户端实时公告为准。

---

> 距离 12 月 10 日 17:00 截止还剩不到两天，赶紧转发给身边做设计、写报告、玩 AI 模型的朋友一起上车。如果你成功领到这 10 万积分，第一个最想让它帮你做什么重磅项目？欢迎在评论区晒战果。', '2026-12-08T16:15:28.407Z') ON CONFLICT(slug) DO UPDATE SET notion_page_id=COALESCE(excluded.notion_page_id, posts.notion_page_id), notion_url=excluded.notion_url, issue=excluded.issue, title=excluded.title, excerpt=excluded.excerpt, season=excluded.season, category=excluded.category, status=excluded.status, featured=excluded.featured, published_date=excluded.published_date, read_minutes=excluded.read_minutes, cover_image=excluded.cover_image, author=excluded.author, tags_json=excluded.tags_json, content_md=excluded.content_md, synced_at=excluded.synced_at;
INSERT INTO posts (slug, notion_page_id, notion_url, issue, title, excerpt, season, category, status, featured, published_date, read_minutes, cover_image, author, tags_json, content_md, synced_at) VALUES ('browser-3d-arduino-robotics-labs', NULL, 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3', 'No. 07', '不用买一颗电阻！4 个浏览器 3D 开源实验室，零硬件玩转 Arduino 与机械臂', '想学 Arduino 和机器人却怕买完开发板吃灰或接错烧芯片？实测 4 个纯浏览器 3D 实验室，覆盖 X-Ray 透视面包板、LED 烧毁物理、ESP32 虚拟 Wi-Fi 与 Webots 机械臂仿真。', 'Winter', 'Open Source', 'Published', 0, '2026-12-08', 6, '/media/articles/browser-3d-arduino-robotics-labs/cover.jpg', 'HaizhuAI', '["Workflow","UI/UX"]', '很多人对硬件、Arduino 和机器人满怀热情，第一步却往往卡在“买套件”上：花两三百元买回一堆开发板、杜邦线和传感器，第一天装驱动报错，第二天把面包板孔位插错烧掉两颗 LED，第三天盒子一盖，从此在柜子里吃灰。

其实在 2026 年，想入门嵌入式电路和机器人控制，完全不需要先掏钱买一颗电阻。借助 WebGL / Three.js 实时渲染与浏览器端指令级芯片仿真器，打开网页就能拥有一整套 **可 360 度旋转、能跑真 C++ 代码、接错线甚至会逼真冒烟的 3D 硬件实验室**。

今天梳理 **4 个实测可直连、各有侧重的浏览器仿真平台**，从纯零基础第一颗 LED 一路覆盖到 ESP32 联网与 3D 机械臂仿真，帮你用 0 元成本跑通完整入门闭环。

> **4 个平台**（覆盖入门到机械臂） ｜ **52+ 场景**（纯网页免装驱动） ｜ **0 元起步**（接错不怕烧板子）

## 1. Learn Arduino：把 LED 烧毁物理搬进 3D 浏览器

如果你连面包板正负极都没摸过，**Learn Arduino** 是最友好的第一站。整个平台采用开源 TypeScript 构建，无广告、打开网页就能在电脑甚至手机上直接动手。

- **3D 自由拖拽接线**：直接把 Arduino Uno、电阻、LED、舵机和传感器拖到虚拟面包板上，拉出杜邦线并 360 度观察引脚连接。
- **真实烧毁物理反馈**：它不是敷衍的“点亮动画”。如果你故意省掉限流电阻直接通电，或者把电路接短路，画面里的 LED 会逼真地过载烧毁，让你第一次就记住欧姆定律的意义。
- **自动生成标准原理图**：一边在 3D 场景里连实物线，一边自动映射出对应的规范电路原理图，帮新手顺滑过渡到看懂工程图纸。
- **16+ 引导式实战项目**：从最经典的 Blink 闪烁灯，一路做到舵机控制、超声波倒车雷达、步进电机和 OLED 植物监测仪。

**直达地址（开源协议：AGPL-3.0）：**

```text
在线实验室：https://learnarduino.tech
开源仓库：https://github.com/ajeetjain94608/learn-arduino
```

![图 1：透明 X-Ray 爆炸结构拆解](/media/articles/browser-3d-arduino-robotics-labs/01-exploded-3d-breadboard.jpg)
*图 1：透明 X-Ray 爆炸结构拆解，把面包板内部的磷青铜导电弹片、限流电阻与舵机齿轮一次看清。*

## 2. OhmYard：免登录 52 个 X-Ray 透视 3D 实验台

新手学面包板最大的困惑，是盯着几百个小白孔不知道“到底哪几个孔在底下连在一起”。**OhmYard** 基于 Three.js 与 WebGL 打造，最惊艳的设计就是 **X-Ray 透视面包板视角**，直接掀开外壳露出底层的导电金属弹片。

- **免注册即开即用**：不需要填邮箱或创建账号，学习进度和偏好直接保存在本地浏览器存储里，点开就能做实验。
- **12 节零硬件机器人训练营**：专门面向后续要玩实体机器人的学习者，按顺序覆盖回路基础、面包板导通、GPIO 上拉电阻、PWM 舵机、超声波声呐与 I2C 显示屏。
- **内置 C++ 代码仿真（CodeSim）**：在 3D 硬件模型旁边直接运行和调整 Arduino C++ 片段，实时观察每一行代码如何改变电平、舵机角度与屏幕状态。
- **透明免费边界**：跨 Arduino、ESP32 / 物联网、家庭交流电安全与电力电子共 **52 个 3D 互动实验台永久免费**；只有需要高阶 Pro 芯片自定义草图编辑、找 Bug 挑战赛和串口绘图仪时，才涉及一次性 $4.90 的可选通行证。

**直达地址：**

```text
在线实验室：https://ohmyard.com
```

![图 2：真实电路物理对比](/media/articles/browser-3d-arduino-robotics-labs/02-burnout-physics-macro.jpg)
*图 2：真实电路物理对比，左侧串联 220Ω 电阻稳定发亮，右侧直连过载瞬间起火冒烟（浏览器仿真中可零成本试错）。*

## 3. Wokwi：能连虚拟 Wi-Fi 的工程级芯片仿真

当你度过“认元件、插杜邦线”的新手期，想真正写复杂固件、接 AI 大模型生成代码并验证时序时，**Wokwi** 是目前浏览器端最硬核的工程级工具。

它的底层由 MIT 开源的 **`AVR8js`** 引擎驱动（完全用 TypeScript 编写，在浏览器与 Node.js 中逐条执行 AVR 机器码，GitHub 已获 860+ Star），并配套开源了 `rp2040js` 与 `wokwi-elements` 电子元件库。

- **主流开发板全覆盖**：不只支持 Arduino Uno / Mega / Nano，还支持 **ESP32 / S2 / S3 / C3**、树莓派 Pico（`RP2040`，支持 C++ 与 MicroPython）以及 **STM32**（如经典的 F103 Blue Pill）。
- **虚拟 Wi-Fi 真实联网**：在网页里跑 ESP32 就能连接虚拟网络、发起真实 HTTP 请求甚至搭起本地 Web 服务器，做物联网原型再也不用反复拔插烧录线。
- **内置逻辑分析仪与串口监视器**：遇到 I2C 没响应或 PWM 波形不对，直接抓数字信号时序排查。
- **无缝融入专业开发流**：提供官方 **VS Code 插件** 与 **Wokwi CLI**，甚至可以把无硬件固件自动化测试塞进 GitHub Actions 流水线。

**直达地址：**

```text
在线实验室：https://wokwi.com
开源内核（MIT）：https://github.com/wokwi/avr8js
```

下面这段经典的 **PWM 舵机往返扫描代码**，复制到任意平台的 Arduino 编辑器并把舵机信号线接到 `D9` 引脚，30 秒就能看到你的第一个机械运动效果：

```cpp
#include <Servo.h>

Servo armServo;
const int SERVO_PIN = 9;

void setup() {
  armServo.attach(SERVO_PIN);
}

void loop() {
  for (int pos = 15; pos <= 165; pos += 5) {
    armServo.write(pos);
    delay(40);
  }
  for (int pos = 165; pos >= 15; pos -= 5) {
    armServo.write(pos);
    delay(40);
  }
}
```

## 4. Webots：跨越单片机，直通 3D 机械臂与 ROS 2

学会点亮屏幕、转起单个舵机之后，很多人的终极目标是 **多轴机械臂、自动避障小车和无人机**。这时单靠电路仿真已经不够，需要真正的 3D 刚体动力学引擎。

**Webots** 是老牌全开源机器人仿真器（`Apache-2.0` 协议，GitHub 约 4800 Star），不仅提供 Windows / macOS / Linux 桌面客户端，还推出伴生云服务 **`webots.cloud`**，让你直接在浏览器里运行、分享和交互操控 3D 机器人场景。

- **真实物理与传感器模型**：内置重力、摩擦、碰撞、激光雷达、深度相机与 IMU 传感器，调出来的 PID 和避障算法更有迁移价值。
- **丰富现成机器人资产**：涵盖常见工业机械臂、差速轮式小车、四足机器人与飞行器，开箱即可上手二次开发。
- **多语言与 ROS 2 对接**：支持 C++、Python 以及标准 ROS 2 生态，从兴趣玩家到高校实验室都能平滑衔接。

**直达地址（开源协议：Apache-2.0）：**

```text
云端 3D 仿真：https://webots.cloud
开源仓库：https://github.com/cyberbotics/webots
```

## 一张图看懂选型对比与 4 周零硬件通关路线

![图 3：四大零硬件浏览器实验室核心能力矩阵与 4 周通关路线图](/media/articles/browser-3d-arduino-robotics-labs/03-robotics-roadmap-infographic.jpg)
*图 3：四大零硬件浏览器实验室核心能力矩阵与 4 周通关路线图（建议长按保存备用）。*

### 什么时候该买第一块实体开发板？

结合实操经验，最省钱、最不容易半途而废的节奏是 **“AI 写草图 + 网页先跑通 + 满三周再下单”**：

- **第 1 步，用 AI 当接线助教**：把你想做的小装置告诉大模型，让它同时输出一份引脚对照表和 Arduino C++ 代码，并明确标出每颗电阻的阻值。
- **第 2 步，在浏览器里暴力试错**：先放到 Learn Arduino、OhmYard 或 Wokwi 中运行；故意改错参数看波形和报错，把 90% 的低级接线坑消灭在虚拟世界里。
- **第 3 步，跑完第 3 周再掏钱**：如果你能在仿真器里独立完成超声波雷达和 ESP32 联网温湿度上报，说明热情是真的。这时再去买一套百元出头的 Uno / ESP32 实体套件，第一天就能顺利点亮并直奔焊接与外壳制作。

![图 4：从屏幕 3D 仿真迁移到桌面实体六轴机械臂](/media/articles/browser-3d-arduino-robotics-labs/04-webots-maker-workbench.jpg)
*图 4：先在屏幕里的 3D 物理引擎中跑通运动学与代码逻辑，再无缝迁移到桌面的实体多轴机械臂。*

---

> 建议先收藏文章和图 3 的全景路线图，挑一个周末打开电脑花 30 分钟点亮你的第一颗虚拟 LED。如果只选一个小项目练手，你最想先做倒车雷达、桌面小气象站，还是多轴机械臂？欢迎在评论区聊聊。', '2026-12-08T16:15:28.407Z') ON CONFLICT(slug) DO UPDATE SET notion_page_id=COALESCE(excluded.notion_page_id, posts.notion_page_id), notion_url=excluded.notion_url, issue=excluded.issue, title=excluded.title, excerpt=excluded.excerpt, season=excluded.season, category=excluded.category, status=excluded.status, featured=excluded.featured, published_date=excluded.published_date, read_minutes=excluded.read_minutes, cover_image=excluded.cover_image, author=excluded.author, tags_json=excluded.tags_json, content_md=excluded.content_md, synced_at=excluded.synced_at;
INSERT INTO posts (slug, notion_page_id, notion_url, issue, title, excerpt, season, category, status, featured, published_date, read_minutes, cover_image, author, tags_json, content_md, synced_at) VALUES ('17-open-source-uiux-repos-agent', NULL, 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3', 'No. 06', 'X 狂揽 9100 收藏！AI 写前端告别模板感：17 个开源 UI/UX 仓库装机指南', '拆解 X 平台 46 万浏览、9100+ 收藏的前端 Agent 精华帖：4 个审美 Skill 实操命令、13 个组件动效验收仓库与三套按需装机组合，彻底告别模板感。', 'Spring', 'Design Craft', 'Published', 0, '2026-12-07', 8, '/media/articles/17-open-source-uiux-repos-agent/cover.jpg', 'HaizhuAI', '["UI/UX","Agents","Workflow"]', '用 Claude Code、Codex 或 Google Antigravity 写前端页面，现在早就不是“能不能跑起来”的问题了。模型 30 秒就能吐出完整 React 页面，但只要放到一起看，几乎全是一个模子刻出来的：深灰背景、紫蓝渐变按钮、未调优的 Inter 字体、生硬的 `ease-in` 弹窗动画，外加一层套一层的圆角卡片。

2026 年 11 月 30 日，X 社区博主 **Leo（`@double_burger_2`）** 发布了一条汇总帖，把 **17 个免费开源的 UI/UX 仓库**按工作流串成了一套可直接喂给 AI 编程 Agent 的“免费设计工作室”。帖子迅速冲到 **46.9 万浏览、9,106 次收藏、4,996 次点赞**。

不过直接把 17 个仓库一股脑塞给 Agent 反而会让指令打架、拖慢上下文。本文在原帖清单基础上，**逐一核实了 4 个最热门审美 Skill 的官方安装命令与 CLI 用法**，并补全了**三套按需装机组合**和 **3 个高频踩坑点**，方便你复制即用。

> **来源致谢与说明**：本文核心仓库清单整理自 X 社区 Leo（`@double_burger_2`）的公开分享帖（`x.com/double_burger_2/status/2127367679514394754`），星标数据随 GitHub 实时变化，实操命令均已对照各仓库官方文档核验。

---

## 一张图看懂 4 层“免费 UI/UX 工作室”

AI 写前端出现“模板感（AI slop）”，本质上不是代码能力弱，而是缺少**前置审美约束**与**后置视觉验收**。这 17 个开源项目正好卡在四个关键环节：

1. **第一层：审美与设计规范 Skill（4 个）**：开工前锁定行业配色、字阶、留白、动效曲线与 62 条反模板质检规则。
2. **第二层：原型、样式与基础组件（5 个）**：确定开源设计变量、原子化样式类、无障碍底层原语与统一图标。
3. **第三层：微交互、动效与高频控件（6 个）**：解决弹簧动画、悬浮定位防溢出、轻提示、拖拽排序与数据图表。
4. **第四层：隔离预览与浏览器验收（2 个）**：让 Agent 自己开真实浏览器跑页面、截屏检查排版崩坏与布局偏移。

---

## 第一层：4 个核心审美 Skill 实操安装命令

这 4 个仓库是原帖收藏率最高的部分，直接决定页面成品的“高级感”上限：

| 项目名称 | GitHub 仓库 | 原帖参考星标 | 核心作用 |
| :--- | :--- | :--- | :--- |
| **UI UX Pro Max** | `nextlevelbuilder/ui-ux-pro-max-skill` | 156k+（实测约 160k） | 按行业与产品风格生成整套配色、字体与界面规范 |
| **Taste Skill** | `Leonxlnx/taste-skill` | 123k+（实测约 126k） | 约束 Agent 按商业产品标准排版、选字与配图，消除模板感 |
| **Impeccable** | `pbakaus/impeccable` | 119k+ | Paul Bakaus 出品，内置 **62 条确定性检测规则** + 24 个精修指令 |
| **Emil Kowalski Skills** | `emilkowalski/skills` | 61k+（实测约 63k） | 前 Vercel / Linear 设计工程师编写，专攻动效曲线与微交互手感 |

### 1. UI UX Pro Max：按行业起草设计规范

支持官方全局 CLI 或通用 `npx skills` 安装：

```bash
# 方式 A：官方 CLI（支持 claude、cursor 等）
npm install -g ui-ux-pro-max-cli
uipro init --ai claude

# 方式 B：通用 Open Skills CLI
npx skills add nextlevelbuilder/ui-ux-pro-max-skill
```

### 2. Taste Skill：给 Agent 装上商业审美底线

安装后生成 `design-taste-frontend` 规范，兼容 Claude Code、Codex、Cursor 等读取 `SKILL.md` 的工具：

```bash
# 通用 Skills CLI
npx skills add Leonxlnx/taste-skill

# 若使用 Codex CLI 插件市场
codex plugin marketplace add Leonxlnx/taste-skill
codex plugin add taste-skill@taste-skill
```

### 3. Impeccable：零 API Key 的 62 条硬规则体检器

Impeccable 最实用之处在于内置了**不消耗 LLM Token、无需额外 API Key 的确定性扫描引擎**，专门抓紫蓝渐变、侧边条边框、卡片嵌套、纯黑未调色灰、低对比度、过小点击热区等典型 AI 模板病：

```bash
# 交互式安装（自动检测 Claude Code / Cursor / Codex / Gemini CLI / Antigravity）
npx impeccable install

# 直接扫描源码目录（也可加 --sarif / --github 接入 CI）
npx impeccable detect src/
npx impeccable detect --list-rules
```

在 Agent 对话框中常用流程：先执行 `/impeccable init`（Codex 为 `$impeccable init`）生成 `PRODUCT.md` 与 `DESIGN.md`，开发完依次跑 `/impeccable audit`（P0 至 P3 技术体检）、`/impeccable critique`（可用性打分评审）与 `/impeccable polish`（精修），还能用 `/impeccable bolder` 或 `/impeccable quieter` 精确调节视觉张力。

### 4. Emil Kowalski Skills：把动效手感拉齐 Linear 与 Vercel

由 Sonner 作者、前 Vercel / Linear 设计工程师 Emil Kowalski 维护（文档站 `aiforui.dev/skills`），专治 AI 写动画乱用 `ease-in`、过渡超过 300ms 拖泥带水、硬边框替代柔和阴影等细节毛病：

```bash
# 通用 Skills CLI 一键安装
npx skills@latest add emilkowalski/skills
```

Claude Code 插件市场也可运行 `/plugin marketplace add emilkowalski/skills` 后执行 `/plugin install emil@emilkowalski`。官方推荐的**四步串联工作流**非常高效：

1. `/prototype`：先快速出 2 至 3 个交互原型方案（如 Modal 对比 Popover）。
2. `/animate`：选定方向后配置入场 `ease-out` 曲线、合理时长与硬件加速属性。
3. `/break-ui`：用极端长文本、空态、慢网与双端视口对界面做压力测试。
4. `/review-animations`：上线前逐项审计动画预算（常规 UI 交互控制在 300ms 以内）。

![模块化色彩色卡、网格板与校准块示意图](/media/articles/17-open-source-uiux-repos-agent/01-design-skills-system.jpg)
*图 1：先用设计规范 Skill 锁定色彩、字体与间距变量，再让 Agent 写第一行组件代码。*

---

## 第二层与第三层：11 个原型、组件与动效主力库

这 11 个项目覆盖了现代 Web 前端 90% 的高频场景，且全部开源免费、AI 训练语料覆盖度极高（模型调用命中率远高于冷门库）：

### 原型、样式与基础组件（5 个）

| # | 项目 | GitHub 仓库 | 参考星标 | 一句话选型理由 |
| :--- | :--- | :--- | :--- | :--- |
| 5 | **Penpot** | `penpot/penpot` | 62.9k | 开源免费原型工具，支持直接导出设计变量与前端代码 |
| 6 | **shadcn/ui** | `shadcn-ui/ui` | 129.5k | 源码直接拷进项目可自由改造，当前 AI 写前端命中率最高 |
| 7 | **Tailwind CSS** | `tailwindlabs/tailwindcss` | 99k | 原子化类名控布局与响应式，省去跨文件改 CSS 的幻觉 |
| 8 | **Radix UI** | `radix-ui/primitives` | 19.7k | 无样式底层交互原语，兜底弹窗焦点管理、键盘导航与无障碍 |
| 9 | **Lucide** | `lucide-icons/lucide` | 26.1k | 线条干净统一的主流开源图标库 |

*（原帖评论区 `@andaja` 还补充了一个 MIT 协议的动态 SVG 图标库 `github.com/andaja/gentlef`，自带 Claude Code Skill，需要微动效图标时可自行评估。）*

### 微交互、动效与高频控件（6 个）

| # | 项目 | GitHub 仓库 | 参考星标 | 一句话选型理由 |
| :--- | :--- | :--- | :--- | :--- |
| 10 | **Motion** | `motiondivision/motion` | 35.9k | Web 主力动画库，覆盖弹簧物理、布局过渡与滚动联动 |
| 11 | **Magic UI** | `magicuidesign/magicui` | 23.7k | 自带质感与动效的展示型组件，适合官网首屏与功能演示 |
| 12 | **Floating UI** | `floating-ui/floating-ui` | 32.9k | 专注悬浮菜单、Tooltip 与下拉框防溢出智能定位 |
| 13 | **Sonner** | `emilkowalski/sonner` | 13.4k | Emil 出品的高质感 Toast 轻提示，手感丝滑 |
| 14 | **dnd kit** | `clauderic/dnd-kit` | 17.9k | 看板列拖拽与列表重排最稳健的 React 拖拽库 |
| 15 | **Recharts** | `recharts/recharts` | 27.8k | 后台管理与数据分析页面最常用的交互式图表库 |

![透明玻璃卡片与平滑朱红缓动曲线示意图](/media/articles/17-open-source-uiux-repos-agent/02-component-motion-stack.jpg)
*图 2：用无样式底层原语托底可访问性，再用 300ms 内的 ease-out 缓动与弹簧曲线打磨微交互。*

---

## 第四层：2 个预览与浏览器自动验收神器

AI 写完代码只看终端编译通过远远不够，必须让它**亲眼看到渲染出来的像素**：

| # | 项目 | GitHub 仓库 | 参考星标 | 验收职责 |
| :--- | :--- | :--- | :--- | :--- |
| 16 | **Storybook** | `storybookjs/storybook` | 91.8k | 把单个组件拆出来独立预览空态、加载态、报错态与暗黑模式 |
| 17 | **Playwright** | `microsoft/playwright` | 101.4k | 让 Agent 驱动真实浏览器打开页面，按桌面与手机视口截屏验排版与交互 |

快速初始化命令：

```bash
# 为现有前端项目初始化 Storybook
npx storybook@latest init

# 初始化 Playwright 浏览器测试环境
npm init playwright@latest
```

![精密金属放大镜与模块化瓷白排版砖示意图](/media/articles/17-open-source-uiux-repos-agent/03-browser-qa-studio.jpg)
*图 3：Storybook 隔离单组件状态，Playwright 驱动真实浏览器截屏验收，再配合确定性规则体检。*

---

## 别全装！直接抄这三套按需装机组合

最常见的误区是新建一个 Demo 就把 17 个仓库全装进去。按你的真实项目类型选一套即可：

### 组合 A：官网落地页 / 独立产品展示页（精简 6 件）
- **选型**：`Taste Skill`（或 `UI UX Pro Max` 二选一） + `Tailwind CSS` + `shadcn/ui` + `Lucide` + `Motion` / `Magic UI` + `Playwright`
- **重点**：首屏视觉节奏、响应式不溢出、动画克制流畅。

### 组合 B：SaaS 后台 / 数据看板工程（主力 8 件）
- **选型**：`Impeccable` + `Tailwind CSS` + `shadcn/ui` + `Radix UI` + `Sonner` + `Recharts` + `dnd kit` + `Storybook`
- **重点**：信息密度、表格对齐、键盘可访问性、空态与报错态完整。

### 组合 C：存量老项目“去 AI 模板感”急救包（不动框架，4 件）
- **选型**：`Impeccable`（先跑 `npx impeccable detect src/`） + `Emil Kowalski Skills`（跑 `/review-animations` 与 `/fix-layout-shift`） + `Sonner` + `Playwright`
- **重点**：无需重写技术栈，先批量清掉紫蓝渐变、嵌套卡片、低对比度与布局抖动（CLS）。

### 可直接放进 `CLAUDE.md` / `GEMINI.md` 的防冲突规则

```markdown
## UI & Motion Rules
- Use `DESIGN.md` as the single source of truth for palette, typography, spacing, and radii.
- Load ONE primary design-direction skill per task to avoid conflicting rules.
- Build primitives with Tailwind CSS + shadcn/ui (Radix UI) + Lucide; use Sonner for toasts.
- Keep UI micro-interaction durations <= 300ms using ease-out for entrances; honor prefers-reduced-motion.
- Before finishing any UI task, run `npx impeccable detect src/` and capture desktop + 390px mobile screenshots via Playwright.
```

---

## 实操避坑：3 个最容易翻车的细节

1. **同时激活 4 套审美 Skill 反而更乱**：不同 Skill 对圆角、边框、阴影与字阶有各自偏好，建议“**1 套定方向**（`UI UX Pro Max` 或 `Taste Skill`）+ **1 套做质检**（`Impeccable`）+ **1 套调动效**（`Emil Kowalski Skills`）”，并统一把最终约定写进 `DESIGN.md`。
2. **第三方 Skill 安装前先看仓库内容**：通过 `npx skills add` 安装社区 Skill 本质是把提示词或脚本引入 Agent 上下文，生产仓库建议先浏览对应仓库的 `SKILL.md` 与 `install.sh` 再授权执行。
3. **不要为了炫技堆满 `Magic UI` 光效**：光效组件只适合留在首屏或核心卖点 1 至 2 处；整页都在闪烁和弹跳，反而会立刻暴露“AI 堆料感”，同时务必遵守 `@media (prefers-reduced-motion: reduce)`。

---

## 参考资料

- X 社区原帖：Leo（`@double_burger_2`），2026-11-30，`x.com/double_burger_2/status/2127367679514394754`
- `github.com/nextlevelbuilder/ui-ux-pro-max-skill`
- `github.com/Leonxlnx/taste-skill`
- `github.com/pbakaus/impeccable`（`impeccable.style`）
- `github.com/emilkowalski/skills`（`aiforui.dev/skills`）
- 其余基础库与验收工具均来自上述各自官方 GitHub 仓库', '2026-12-08T16:15:28.407Z') ON CONFLICT(slug) DO UPDATE SET notion_page_id=COALESCE(excluded.notion_page_id, posts.notion_page_id), notion_url=excluded.notion_url, issue=excluded.issue, title=excluded.title, excerpt=excluded.excerpt, season=excluded.season, category=excluded.category, status=excluded.status, featured=excluded.featured, published_date=excluded.published_date, read_minutes=excluded.read_minutes, cover_image=excluded.cover_image, author=excluded.author, tags_json=excluded.tags_json, content_md=excluded.content_md, synced_at=excluded.synced_at;
INSERT INTO posts (slug, notion_page_id, notion_url, issue, title, excerpt, season, category, status, featured, published_date, read_minutes, cover_image, author, tags_json, content_md, synced_at) VALUES ('qwenwork-vip-free-guide', NULL, 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3', 'No. 05', '阿里也开卷了！千问办公 VIP 免费领 1 个月：免拉新、直接交 PPT 与表格（附直链）', '新用户下载千问办公并完成首次任务即可领 1 个月 VIP，无需拉新看广告。支持直出文档/表格/PPT、多模型切换与接管浏览器，附直链与领取步骤。', 'Summer', 'AI Workflows', 'Published', 0, '2026-12-07', 4, '/media/articles/qwenwork-vip-free-guide/cover.jpg', 'HaizhuAI', '["AI Office","Workflow"]', '每次大厂在 AI 赛道正面交锋，最占便宜的其实都是普通打工人。

前阵子腾讯 WorkBuddy 补贴打得火热，阿里这边的一站式 AI 办公桌面端 **千问办公（QwenWork）** 也紧跟着放出了诚意福利：**新用户下载安装并跑完第一个有效任务，免费领取 1 个月个人标准版 VIP。**

整个过程**不用拉好友砍价、不用转发朋友圈、也不用看广告**，但有一个很多人会漏掉的关键动作：**登录之后必须完成一次有效对话任务，会员才会触发到账。**

### 官方下载直链（长按下方代码块复制，粘贴到电脑浏览器打开）

```text
https://qwenwork.cn/download?utm_source=rentuibang&utm_content=banner1252
```

---

## 先看核心福利：三件事一次确认

- **1 个月 VIP**：新用户完成首次有效任务自动下发（含对应权益积分与云盘空间）。
- **0 拉新门槛**：无需邀请好友、无需集赞分享。
- **全平台适配**：覆盖 Windows、macOS、Linux、HarmonyOS 桌面端及网页端。

---

## 它和普通 AI 聊天框有什么不一样？

很多人用惯了网页对话式 AI，最大的痛点是“只会给大段文字建议，最后还得自己复制粘贴调格式”。千问办公整合了阿里多款智能体能力，核心思路很直接：**说清需求，直接交付可改可交的成品文件。**

### 1. 一键直出成品文件，指哪改哪
内置文档、表格、幻灯片（PPT）、设计与网页等细分工作台。把零散素材、会议纪要或长篇调研 PDF 丢进去，就能直接生成带排版初稿的 Word、Excel、PPT 甚至可预览发布的网页，改完就能直接发给老板或客户。

### 2. 多款主流大模型随切随用
不再被单一模型绑死。客户端内置近十款主流模型，除了阿里自家旗舰千问系列，还可以按场景随时切换 **Kimi（读长文）、DeepSeek（强推理）、GLM（综合办公）** 等；平台还会不定期放出**限时免费模型**（比如近期可体验的 MiniMax），日常轻度办公几乎零成本。

![现代化设计桌面与多工作台展示](/media/articles/qwenwork-vip-free-guide/01-ai-deliverables-desk.jpg)
*图 1：不再只给零散文字建议，直接交付可预览、可编辑的 Word、Excel、PPT 与网页成品。*

### 3. 直接读写本地文件与百万级上下文
作为独立桌面端，它可以读取电脑本地的 Word、Excel 与 PDF 资料，配合百万级上下文处理能力，做合同要点核对、多表同比环比清洗、跨文件汇总周报都非常顺手，不用来回手动拆文档。

![笔记本电脑与四枚光学玻璃棱柱折射示意图](/media/articles/qwenwork-vip-free-guide/02-multi-model-workspace.jpg)
*图 2：在一个桌面端自由切换千问、Kimi、GLM、DeepSeek 等多款模型，按任务挑最顺手的大脑。*

### 4. 接管本机浏览器与定时自动化
对于重复性的网页琐事，千问办公支持在授权后接管本机已登录的 **Chrome 或 Edge 浏览器**，帮你搜集竞品资料、批量填长表、盯后台公告；配合内置的技能市场（Skills）与定时任务，还能把“每天收集数据 → 整理表格 → 汇总成周报”沉淀为自动运行的固定流程，并支持与钉钉生态协同。

> **为什么值得趁补贴试一次？** 相比单纯陪聊的网页工具，桌面级办公 Agent 最大的价值是省掉“复制、排版、导表、切窗口”这些隐形时间成本。有免费 1 个月会员兜底，先拿真实工作流跑一周最划算。

![阳光家庭办公桌与无人值守浏览器助手](/media/articles/qwenwork-vip-free-guide/03-browser-agent-flow.jpg)
*图 3：支持接管本机浏览器与配置定时任务，把搜资料、填长表、盯公告交给桌面助手完成。*

---

## 三步领走 1 个月 VIP（重点看第 3 步）

### 第 1 步：通过下方直链下载安装客户端
在手机端可**长按复制下方链接**发送到微信「文件传输助手」，在电脑浏览器打开直达官方下载页（按系统选择 Windows / macOS 等安装包）：

```text
https://qwenwork.cn/download?utm_source=rentuibang&utm_content=banner1252
```

### 第 2 步：新用户快捷登录
安装打开后，使用**手机号、钉钉、淘宝或支付宝账号**完成新用户注册登录。

### 第 3 步：跑完第一个有效任务（必做！）
**注意：只注册不对话不会发会员！** 登录进去后，随便发一条真实任务指令等它执行完毕，即可按页面提示领取 1 个月 VIP 权益。不知道测什么，可以直接复制下面任意一条：

- **测 PPT 交付**：`帮我生成一份 8 页的季度工作复盘 PPT 大纲与初稿，包含核心指标、问题拆解与下季度计划。`
- **测周报写作**：`把下面这几条零散工作记录整理成结构清晰、带重点结论的周报 Word 文档。`
- **测表格分析**：`新建一份个人月度收支统计 Excel 模板，自带分类汇总公式与可视化图表建议。`

---

## 领取前留意这 3 个小细节

- **仅限新用户参与**：老账号通常无法重复领取首月免费权益；活动名额与截止时间以官方客户端实时展示为准。
- **浏览器接管注意权限边界**：授权接管 Chrome / Edge 处理日常资料很省事，涉及网银、支付密码或高敏感企业内网操作时，建议人工确认后再执行。
- **限时免费模型动态调整**：像 MiniMax 这类限时免费模型会随官方活动轮换，打开模型列表时可留意免费标识。

> **透明提示**：本文包含推广下载直链（`qwenwork.cn` 官方域名）。具体 VIP 权益内容、积分额度、限时免费模型及活动有效期均以千问办公官方页面实时规则为准。

**现在就去领 1 个月 VIP**：长按上方代码块复制直链，发到微信「文件传输助手」在电脑浏览器打开即可下载；安装登录后记得跑完第一次有效对话任务！', '2026-12-08T16:15:28.407Z') ON CONFLICT(slug) DO UPDATE SET notion_page_id=COALESCE(excluded.notion_page_id, posts.notion_page_id), notion_url=excluded.notion_url, issue=excluded.issue, title=excluded.title, excerpt=excluded.excerpt, season=excluded.season, category=excluded.category, status=excluded.status, featured=excluded.featured, published_date=excluded.published_date, read_minutes=excluded.read_minutes, cover_image=excluded.cover_image, author=excluded.author, tags_json=excluded.tags_json, content_md=excluded.content_md, synced_at=excluded.synced_at;
INSERT INTO posts (slug, notion_page_id, notion_url, issue, title, excerpt, season, category, status, featured, published_date, read_minutes, cover_image, author, tags_json, content_md, synced_at) VALUES ('gcp-free-t4-ollama-qwen4', NULL, 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3', 'No. 04', '退场倒计时！谷歌云 T4 16G 免费跑 1500 小时大模型：300 美元额度保姆级教程', '谷歌云将于 2027 年 8 月停服 T4。详解 300 美元新客额度解锁 GPU 配额、Spot 省 70% 开机、部署 Ollama 与 Qwen4 及 30 分钟闲置自动关机脚本。', 'Autumn', 'Hardware & Video', 'Published', 0, '2026-12-07', 9, '/media/articles/gcp-free-t4-ollama-qwen4/cover.jpg', 'HaizhuAI', '["GPU","Workflow"]', '上一篇聊完 Devin 云端 Ubuntu 挂载 NVIDIA T4（16 GB）跑 `Qwen4-35B-A3B`，后台立刻有读者追问：**如果没有 Devin Pro 或开发者扶持额度，能不能直接在 Google Cloud（谷歌云）上零自费开一台带独立磁盘、可随时启停的 T4 16G 云主机？**

不仅能，而且现在正是最后窗口期。Google Cloud 官方已经敲定：**NVIDIA Tesla T4 显卡将于 2027 年 8 月 1 日正式结束支持（EOS）**，届时所有 Compute Engine、GKE 与 Vertex AI 上的 T4 实例都会下线停止创建。距今只剩不到 8 个月。

如果你手头有还没激活的新用户 **300 美元（90 天有效）免费体验金**，配合 **Spot 抢占式实例**，在 `us-central1` 区域拉起一台 `n1-standard-4` + T4 16G 主机，整机最低只要约 **0.15 至 0.20 美元/小时**，理论足够跑 **1,500 小时以上**（扣除磁盘与流量后依然非常充裕）。

但直接照着网上老教程点开机，99% 的人会迎面撞上两堵墙：一是默认报错 **`GPUS_ALL_REGIONS limit: 0.0`** 根本开不出卡；二是忘了关机或留着 SSD 盘，90 天到期后被意外实扣。这篇教程把**账号升级、配额解锁、一键开机、双路线部署大模型、SSH 加密隧道与 30 分钟闲置自动关机脚本**全部一次写清。

> **事实与合规提示**：谷歌云“永久免费套餐（Always Free）”不包含任何 GPU；本文的“零自费”指合法消耗新用户官方 300 美元体验金。请勿多账号批量注册、转售算力或运行挖矿程序，这类行为违反 GCP 服务条款并会导致直接封号。

---

## 先把账算明白：300 美元到底能跑多久？

以价格最亲民、库存最稳定的 **`us-central1`（美国爱荷华）** 区域为例，NVIDIA T4 必须挂载在 N1 通用机型上，账单由“N1 宿主机（vCPU + 内存）+ T4 显卡 + 磁盘 + 公网出站流量”构成：

| 方案类型 | 单卡参考价 | 整机参考价（含基础主机） | 300 美元理论时长 | 适用场景 |
| :--- | :--- | :--- | :--- | :--- |
| GCP Always Free（e2-micro） | 无 GPU | $0 / 永久 | 无限（纯 CPU） | 轻量挂机脚本，不能跑大模型 |
| GCP 按需 T4（n1-standard-4 + T4） | 约 $0.35 / 时 | 约 $0.54 / 时 | 约 **555 小时** | 不希望中断的长时训练与服务 |
| GCP Spot T4（n1-standard-4 + T4） | 约 $0.11 至 $0.14 / 时 | 约 **$0.15 至 $0.20 / 时** | 约 **1,500 至 2,000 小时** | 个人推理、测试与批处理（省约 60% 至 70%） |
| Google Colab 免费版 T4 | $0（免绑卡） | $0 | 单次最长约 12 小时 | 不想绑卡与申请配额的临时尝鲜 |
| 替代方案：Cloud Run L4（24G） | 约 $0.67 / 时（按秒） | 另计 4 vCPU + 16G 内存 | 按请求缩容至零 | 2027 年 8 月 T4 退场后的迁移方向 |

*注：Spot 价格随区域供需实时浮动；上述理论时长未扣除持久磁盘（Persistent Disk）与公网出站流量费用，精确报价请以 Google Cloud Pricing Calculator 为准。*

**怎么选宿主机内存（别买小了）**：
- **跑 7B 至 14B 量化模型（全显存高速输出）**：选 `n1-standard-4`（4 vCPU、15 GB 内存），性价比最高。
- **跑 Qwen4-35B-A3B 量化版（Engram + MoE 混合卸载）**：至少选 `n1-standard-8`（30 GB 内存）或 `n1-highmem-8`（52 GB 内存），避免系统内存不足触发卡顿。
- **不想绑信用卡也不想等审批**：直接打开 Google Colab 切 T4 运行时即可，底层同样是谷歌云 T4。

---

## 第一关：解锁 GPUS_ALL_REGIONS = 0 配额

很多新手领完 300 美元体验金，兴冲冲创建 GPU 虚拟机，结果立刻被拒。原因很简单：**纯 Free Trial 状态的账号默认将全球 GPU 配额（`GPUS_ALL_REGIONS`）锁死为 `0`，且禁止提交提额请求。**

按下面三步即可合法解锁，**不会丢掉 300 美元额度**：

### 第 1 步：将免费试用升级为正式结算账号

1. 进入 Google Cloud 控制台的 **结算（Billing）** 页面。
2. 点击页面顶部的 **升级（Upgrade）**，将 Free Trial 转为正式结算账号（需绑定有效信用卡核验身份）。
3. 核对额度：**剩余的 300 美元体验金与 90 天有效期会完整保留**，系统依然优先扣除体验金，额度用完或到期前不会从银行卡实扣。
4. **关键细节**：升级完成后，**退出账号并重新登录一次**，否则控制台 IAM 与配额权限可能仍显示受限。

### 第 2 步：提交 `GPUS_ALL_REGIONS` 提额申请

1. 打开 **IAM 与管理 → 配额（IAM & Admin > Quotas）**。
2. 清空默认筛选条件，在指标/名称筛选栏输入 `GPUS_ALL_REGIONS`（界面显示为 `GPUs (all regions)`）。
3. 勾选全局配额条目（当前限额为 `0`），点击 **修改配额（Edit Quotas）**。
4. **新限额只填 `1`**（新账号贪多填 4 或 8 极易被风控拒审，先拿 1 张卡成功率最高）。
5. 申请理由尽量写具体、专业的英文说明，例如：

```text
Running open-weight LLM inference benchmarks and personal machine learning experiments on a single NVIDIA T4 instance.
```

### 第 3 步：等待审批并挑选库存充足的区域

审批快则几分钟，慢则 1 至 2 个工作日（新号偶发人工复核）。收到通过邮件后**建议等待 15 至 20 分钟**让配额全球同步。常用 T4 区域包括：

- **`us-central1`（爱荷华）**：费率最低、Spot 节点库存最足，首选。
- **`us-west1`（俄勒冈） / `europe-west4`（荷兰）**：美西与欧洲备选。
- **`asia-east1`（中国台湾）**：距离近、SSH 交互延迟更低，但单价略高于美中区。

![Google Cloud 多区域 GPU 配额与节点互联示意图](/media/articles/gcp-free-t4-ollama-qwen4/01-gcp-quota-regions.jpg)
*图 1：升级结算账号并申请 GPUS_ALL_REGIONS 提额后，即可在 us-central1、asia-east1 等区域按需挂载 T4 显卡。*

---

## 第二关：一条命令开机，预装驱动不折腾

强烈推荐使用谷歌云官方维护的 **Deep Learning VM 镜像（`ml-images`）**，出厂即预装 Ubuntu 22.04、NVIDIA 580 驱动与 CUDA 12.9，省掉屏蔽 `nouveau` 和编译内核模块的麻烦。

先在本地终端或控制台右上角 **Cloud Shell** 查询当前支持 T4 的可用区：

```bash
gcloud compute accelerator-types list --filter="name=nvidia-tesla-t4"
```

接着执行开机命令（默认 **Spot 抢占式实例**，被回收时自动停机保留磁盘数据）：

```bash
gcloud compute instances create t4-llm-box \
  --project=YOUR_PROJECT_ID \
  --zone=us-central1-a \
  --machine-type=n1-standard-4 \
  --accelerator=type=nvidia-tesla-t4,count=1 \
  --provisioning-model=SPOT \
  --instance-termination-action=STOP \
  --maintenance-policy=TERMINATE \
  --image-family=common-cu129-ubuntu-2204-nvidia-580 \
  --image-project=ml-images \
  --boot-disk-size=100GB \
  --boot-disk-type=pd-ssd
```

**按需调整这三个参数**：
- 若要跑 `Qwen4-35B-A3B` 混合卸载，把 `--machine-type` 改为 `n1-highmem-8`（52 GB 内存）。
- 若要稳定不中断（按需计费），删除 `--provisioning-model=SPOT` 与 `--instance-termination-action=STOP` 两行。
- 若想用原生 Ubuntu 22.04 镜像，可改为 `--image-family=ubuntu-2204-lts --image-project=ubuntu-os-cloud --metadata="install-nvidia-driver=True"`，开机后等待 **3 至 5 分钟**让后台自动装完驱动。
- 注意 `--maintenance-policy=TERMINATE` 为挂载 GPU 时的必填项。

开机后通过 SSH 登录并核验显卡：

```bash
gcloud compute ssh t4-llm-box --zone=us-central1-a
nvidia-smi
free -h && df -h
```

看到 **Tesla T4**（`15360 MiB / 16384 MiB`）与 CUDA 版本正常输出，硬件环境即宣告就绪。

---

## 第三关：两条部署路线 + 零暴露 SSH 隧道

### 路线 A：极简全显存高速模式（Ollama）

适合希望 **3 分钟开箱即用、追求流畅打字机速度** 的读者。7B 至 14B 量化模型可完整塞进 T4 的 16 GB 显存，无需 CPU 卸载：

```bash
curl -fsSL https://ollama.com/install.sh | sh

# 运行代码/通用模型（14B 4-bit 约占用 9 至 10 GB 显存）
ollama run qwen2.5-coder:14b
```

Ollama 默认在 `127.0.0.1:11434` 暴露标准 OpenAI 兼容接口（`/v1`）。

### 路线 B：进阶大参数模式（llama.cpp 跑 Qwen4-35B-A3B）

如果选用 `n1-highmem-8`（52 GB 内存），可以直接针对 T4（Turing / `sm_75`）编译最新 `llama.cpp`，利用 **Engram 查表下沉 + MoE 专家切分** 跑通阿里 2026 年 12 月开源的 **Qwen4-35B-A3B** 量化版：

```bash
sudo apt-get update && sudo apt-get install -y build-essential cmake git libcurl4-openssl-dev python3-pip
git clone https://github.com/ggml-org/llama.cpp.git && cd llama.cpp

cmake -B build -DGGML_CUDA=ON -DCMAKE_CUDA_ARCHITECTURES=75 -DLLAMA_CURL=ON
cmake --build build --config Release -j "$(nproc)"

pip install -U "huggingface_hub[cli]"
mkdir -p ~/models
huggingface-cli download mondk/Qwen4-35B-A3B-Uncensored-GGUF \
  Qwen4-35B-A3B-Heretic-IQ2_M.gguf --local-dir ~/models

./build/bin/llama-server \
  --model ~/models/Qwen4-35B-A3B-Heretic-IQ2_M.gguf \
  -ngl 99 -ncmoe 28 -ot per_layer_token_embd=CPU \
  --load-mode mmap --lazy-mode on --ctx-size 8192 \
  --cache-type-k q8_0 --cache-type-v q8_0 \
  --api-key "replace-with-your-secret-key" \
  --host 127.0.0.1 --port 8080
```

*（更详细的量化档位对比、思考模式 `reasoning_effort` 参数与多模态 `mmproj` 用法，可回看本号上一篇《Devin 云端 Ubuntu 挂载 NVIDIA T4 16G 实操》。）*

### 安全连接：用 SSH 隧道替代开放公网端口

**千万不要在 GCP 防火墙里对 `0.0.0.0/0` 放行 `11434` 或 `8080` 端口**，公网扫描器几分钟内就能找到无鉴权接口并刷光你的 300 美元额度。推荐在**自己电脑**终端运行一条 SSH 本地端口转发：

```bash
gcloud compute ssh t4-llm-box --zone=us-central1-a -- \
  -L 8080:127.0.0.1:8080 \
  -L 11434:127.0.0.1:11434
```

保持这个终端窗口开启，本地的 Cline、OpenHands、Cherry Studio 或任何 OpenAI 客户端直接填写 **`http://127.0.0.1:8080/v1`**（或 `11434/v1`），所有流量自动走加密 SSH 通道，云端无需暴露任何业务端口。

![加密 SSH 隧道连接云端私密 T4 显卡示意图](/media/articles/gcp-free-t4-ollama-qwen4/02-gcp-spot-ssh-tunnel.jpg)
*图 2：通过 gcloud compute ssh 本地端口转发，无需放行公网防火墙即可加密连接云端模型 API。*

---

## 第四关：上线前必看，避开这 4 个隐形扣费坑

升级为正式结算账号后，真正让人肉疼的往往不是 GPU 单价，而是下面 4 个容易忽略的细节：

| 扣费坑 | 常见误区 | 正确做法 |
| :--- | :--- | :--- |
| 1. 预算告警延迟 | 以为设了 280 美元告警就能立刻断电 | GCP 计费报表存在**数小时延迟**，且默认**只发邮件不关机**；必须叠加机内自动关机脚本 |
| 2. 关机后磁盘照常计费 | 以为 `STOP` 实例就完全零费用 | 停机仅免除 vCPU 与 T4 费用，**100 GB `pd-ssd` 与预留静态 IP 仍按月扣费**；长期不用务必 `delete` 实例 |
| 3. 公网出站流量（Egress） | 以为拉模型免费，对外提供服务也免费 | 下载权重属入站（免费），但高频对外输出大流量属出站计费，尽量仅限个人 SSH 隧道调用 |
| 4. 90 天到期自动转实扣 | 忘了 300 美元体验金有时间上限 | 在日历设好**第 85 天提醒**；到期前删除全部 GPU 实例、持久磁盘与快照 |

### 强烈建议部署：30 分钟 GPU 闲置自动关机脚本

与其依赖有延迟的账单邮件，不如让虚拟机在“GPU 利用率低于 5% 且没有活跃 SSH 连接”满 **30 分钟**后自动关机。在云端主机或本地新建 `idle-shutdown.sh`：

```bash
#!/bin/bash
MAX_IDLE_MINUTES=30
counter=0

while true; do
  GPU_UTIL=$(nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader,nounits 2>/dev/null | awk ''{s+=$1} END {if (NR>0) print int(s/NR); else print 0}'')
  SSH_CONN=$(ss -tnp 2>/dev/null | grep -c '':22 '')

  if [ "${GPU_UTIL:-0}" -lt 5 ] && [ "${SSH_CONN:-0}" -eq 0 ]; then
    counter=$((counter + 1))
  else
    counter=0
  fi

  if [ "$counter" -ge "$MAX_IDLE_MINUTES" ]; then
    logger "GPU idle for ${MAX_IDLE_MINUTES}m with no SSH session. Shutting down."
    sudo shutdown -h now
  fi

  sleep 60
done
```

将脚本绑定到实例元数据，以后每次开机都会自动后台守护（记得在主机里用 `chmod +x` 授权或直接通过 `startup-script` 挂载）：

```bash
gcloud compute instances add-metadata t4-llm-box \
  --zone=us-central1-a \
  --metadata-from-file startup-script=idle-shutdown.sh
```

平时用完也随手养成一键停机或彻底删机的习惯：

```bash
# 临时停机（停止 GPU/vCPU 计费，保留磁盘）
gcloud compute instances stop t4-llm-box --zone=us-central1-a

# 彻底删除（连同默认启动盘一起清理，杜绝后续磁盘扣费）
gcloud compute instances delete t4-llm-box --zone=us-central1-a
```

*(如需更高等级的账单熔断，可在控制台 `结算 → 预算和提醒` 绑定 Cloud Pub/Sub 主题，并用 Cloud Function 调用 `compute.instances().stop()` 作为第二道防线。)*

![硬件定时旋钮与电源安全开关示意图](/media/articles/gcp-free-t4-ollama-qwen4/03-gcp-budget-guard.jpg)
*图 3：计费预算告警存在数小时延迟，搭配机内 30 分钟 GPU 闲置自动关机脚本才能真正锁死成本。*

---

## 写在 2027 年 8 月退场前

如果你正在纠结该选哪条云端 T4 路线，记住这个简单结论：

- **想完全免绑卡、临时跑几小时实验**：直接用 **Google Colab 免费 T4**。
- **想拥有独立 Ubuntu、持久 SSD 与完整 SSH 权限**：趁 **2027 年 8 月 1 日**退场前，用谷歌云 **300 美元新客额度 + Spot T4 + 自动关机脚本**，综合体验最接近自己的私有 GPU 服务器。
- **有长期线上部署需求**：尽早评估 **NVIDIA L4（24 GB）** 或 **Cloud Run 无服务器 GPU**，避免明年退场前手忙脚乱迁移。

> **免责与合规声明**
>
> 1. 本文价格、配额规则与 T4 退场时间均整理自 Google Cloud 公开文档，实际费率与区域库存以控制台实时结算页面为准。
> 2. 升级为正式结算账号后，若 300 美元体验金耗尽或超过 90 天有效期，继续运行的资源将按标准价格扣费，请务必设置预算告警与自动关机。
> 3. 请遵守 Google Cloud 服务条款及所在地法律法规，开源及去拒绝微调模型仅限用于合法合规的技术学习、科研与评测。

---

## 参考资料

- Google Cloud 免费计划与 300 美元试用金条款（`cloud.google.com/free`）
- Compute Engine GPU 价格与 Spot 实例说明（`cloud.google.com/compute/gpus-pricing`）
- Google Cloud NVIDIA T4 支持区域与 EOS 公告（2027-08-01 结束支持）
- Deep Learning VM 预装镜像文档（`ml-images` / Ubuntu 22.04 + CUDA 12.9）
- Cloud Run 无服务器 NVIDIA L4 GPU 计费说明（`cloud.google.com/run/pricing`）', '2026-12-08T16:15:28.407Z') ON CONFLICT(slug) DO UPDATE SET notion_page_id=COALESCE(excluded.notion_page_id, posts.notion_page_id), notion_url=excluded.notion_url, issue=excluded.issue, title=excluded.title, excerpt=excluded.excerpt, season=excluded.season, category=excluded.category, status=excluded.status, featured=excluded.featured, published_date=excluded.published_date, read_minutes=excluded.read_minutes, cover_image=excluded.cover_image, author=excluded.author, tags_json=excluded.tags_json, content_md=excluded.content_md, synced_at=excluded.synced_at;
INSERT INTO posts (slug, notion_page_id, notion_url, issue, title, excerpt, season, category, status, featured, published_date, read_minutes, cover_image, author, tags_json, content_md, synced_at) VALUES ('16gb-local-ai-video-models-guide', NULL, 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3', 'No. 03', '16G 显存也能当导演！2026 年底四大本地开源 AI 视频模型横评与实操指南', '横评 MiniMax H3、HunyuanVideo-1.5、LTX-2.5 与 Wan2.2 四大开源视频模型，附 ComfyUI 防爆显存参数、TeaCache 加速与 Veo-3.1 实测分镜。', 'Autumn', 'Hardware & Video', 'Published', 0, '2026-12-07', 6, '/media/articles/16gb-local-ai-video-models-guide/cover.jpg', 'HaizhuAI', '["Video AI","GPU"]', '一年前，想在自己电脑上离线生成一段能看的 AI 视频，几乎是 24 GB 甚至 48 GB 显存工作站的专利。到了 2026 年底，随着 **FP8 量化、步数蒸馏（Step Distillation）与 TeaCache 帧间缓存**成熟，一块主流的 **16 GB 消费级显卡**（RTX 4060 Ti 16G、RTX 4070 / 4080 移动端或同级桌面卡）终于跨过了“能跑通、能出片”的门槛。

但新手一头扎进开源社区，往往会被满屏模型名字绕晕：MiniMax H3 开源版 33B 到底能不能塞进 16G？腾讯混元 1.5、LTX-2.5 和阿里 Wan2.2 谁更省显存？它们和谷歌云端 Veo-3.1 差距在哪？

这篇文章不堆令人眼花的复杂表格，按**真实显存上限、画质取向与 ComfyUI 实操参数**，把 2026 年底最值得装机的四套本地开源方案一次讲透。

---

## 先看三条 16G 显存硬边界

在下载几十 GB 权重前，先把这三个物理上限记牢，可以避开 90% 的爆显存（OOM）报错：

- **16 GB 显存 + 32 GB 内存**：仅靠 16 GB 显存无法全精度加载 14B 以上模型，必须借助系统内存卸载文本编码器与中间层。
- **480p 至 720p 安全画幅**：视频注意力计算量随分辨率平方暴涨，首轮生成建议锁死 `832x480`、`1024x574` 或轻量 `720p`，不要直接冲原生 1080p / 4K。
- **49 至 81 帧单次上限**：单次先出 2 至 4 秒高质量镜头，再靠 RIFE / FILM 补帧或后期超分放大，比一次硬撑长镜头稳得多。

![16G 显存创作者主机特写](/media/articles/16gb-local-ai-video-models-guide/01-16gb-vram-rig.jpg)
*图 1：16 GB 显存配 32 GB 及以上系统内存，是 2026 年底本地跑通 FP8 量化视频模型的实用底线。*

---

## 四大本地开源视频模型怎么选？

与其把参数硬塞进手机上根本看不清的窄表格，不如逐个看清它们的脾气与适用边界：

### 1. HunyuanVideo-1.5（腾讯混元）
*约 8.3B 参数 · 原生 FP8 GEMM · 8 至 12 步蒸馏版*

相比初代 13B 庞然大物，1.5 版本把参数瘦身到约 8.3B，并官方配套了只需 **8 至 12 步**即可出片的蒸馏权重与 FP8 推理支持。在 ComfyUI 中配合 FP8 文本编码器与 TeaCache 加速，是目前 **16 GB 显卡最省心、综合门槛最低的主力选择**。

- **16G 建议**：新手第一站，优先下载 FP8 扩散权重与对应蒸馏版本。

### 2. LTX-2 / LTX-2.5（Lightricks）
*原生音画同步 · 单次前向同时出声画 · FP8 蒸馏版*

传统开源视频模型大多只吐“默片”，后期还要另找配音和环境音效。LTX-2 系列最大的杀手锏是**单次生成原生同步音频与画面**。虽然完整版 Dev 权重更偏向 24 GB 以上显卡，但社区与官方的 **FP8 Distilled 蒸馏权重**与拆分组件下载，已经能让 16 GB 显卡流畅试跑短视频分镜。

- **16G 建议**：需要带环境音、对白氛围或快速出动态分镜草稿时首选。

### 3. Wan2.2（阿里通义万相）
*MoE 混合专家架构 · 5B 轻量版 / 14B 旗舰版 · 运动张力强*

主打电影级构图美感与大幅度镜头动态。需要特别注意版本区分：完整的 14B 全精度权重会直接撑爆 16 GB 显存，必须选用 **`_fp8_scaled.safetensors`**、**GGUF（Q4_K_M / Q8_0）** 量化包，或者直接换用面向消费级显卡的 **5B 轻量快速版**，把首轮分辨率控制在 480p 至 720p。

- **16G 建议**：追求电影光影与大动态运镜，先用 5B 跑通构图，再考虑 14B 量化版精出。

### 4. MiniMax H3 / Hailuo 3.0 开源基座
*约 33B 总参数 · 开源 H3-Base 约 768p 上限 · 社区协议*

社区关注度极高的 33B 多模态视频大模型，但下手前必须看清两个现实限制：第一，开源放出的 **H3-Base** 本地原生输出上限通常在 **768p 左右**，而 2K 重绘（H3-Regenerate-2K）等高阶能力仍依赖托管 API 或多阶段管线；第二，33B 体积在 16 GB 显卡上**必须依赖社区 INT8 / GGUF 量化与大量系统内存卸载**，即便做短片段 LoRA 微调也要同时开启梯度检查点、激活切片与混合精度。

- **协议提醒**：它采用 MiniMax 专属社区协议，并非 MIT 或 Apache 2.0，商用前务必核对地域与规模条款。

> **核心判断**：不要迷信“参数越大本地越香”。在 16 GB 显存下，**能跑满 GPU 的 5B 至 8.3B FP8 蒸馏模型，实际出片效率与可控性往往远胜疯狂换页的 33B 重型模型。**

![雨夜海岸公路摩托电影感参考帧](/media/articles/16gb-local-ai-video-models-guide/02-cinema-keyframes.jpg)
*图 2：高清静帧参考（banana_pro 2.7K 直出）：复杂雨夜海雾与反光路面最考验视频模型的时序一致性。*

---

## 对照参考：云端 Veo-3.1 适合什么时候上？

如果你在对比 **Google Veo-3.1**，记住一句话：**它是纯云端闭源商业模型，无法下载到本地 16 GB 显卡离线运行。**

它的优势在于原生视听协同、极强的复杂提示词遵循度与精准的首尾帧控制。最划算的实战思路不是“二选一”，而是**混合工作流**：日常试构图、做隐私素材或批量跑 480p 动态草稿全部留在本地开源模型免费跑；真正要交付客户、发主宣传片的关键 5 秒核心镜头，再交给云端 API 一次性精出。

![Veo-3.1-fast 实测 1080p 视频四格连续抽帧接触表](/media/articles/16gb-local-ai-video-models-guide/04-veo31-filmstrip.jpg)
*图 3：云端 Veo-3.1-fast 实测抽帧（1920x1080、24 fps、7.83 秒）：同一镜头完成从正面迎光、侧跟拍到尾灯远去的连续运镜。原片见 `videos/veo31_demo.mp4`。*

---

## 四步把 ComfyUI 调到最稳（防爆显存实操）

无论你选上面哪款本地开源模型，下面四步优化几乎全部通用：

### 第 1 步：用正确的显存启动参数打开 ComfyUI

如果宿主机拥有 **32 GB 及以上系统内存**，配合 FP8 文本编码器可兼顾速度与显存安全；如果系统内存只有 **16 GB**，直接切 `--medvram` 避免卡死：

```bash
# 推荐：32 GB+ 系统内存 + 16 GB 显存
python main.py --highvram --fp8_e4m3fn-text-enc

# 保底：16 GB 内存或仍偶发 OOM 时使用
python main.py --medvram
```

### 第 2 步：严禁下载 FP16 / BF16 原版大权重

把扩散模型文件放入 `ComfyUI/models/diffusion_models/` 时，认准文件名后缀：

- Wan2.2 认准 `_fp8_scaled.safetensors` 或 `GGUF`（`Q4_K_M` / `Q8_0`）。
- HunyuanVideo-1.5 认准 **FP8** 扩散权重搭配 FP8 文本编码器。
- LTX-2 系列认准 **FP8 Distilled** 蒸馏版本。

### 第 3 步：接上 TeaCache 跳过冗余计算

在 ComfyUI Manager 中安装 **`ComfyUI-TeaCache`**，把 `TeaCache` 节点插在模型加载与采样器（`KSampler` / `SamplerCustom`）之间，可跳过相邻时间步的重复 Transformer 计算，实测最高可提速约 **2 倍**。

```text
# 16 GB 显存推荐 TeaCache 阈值
rel_l1_thresh = 0.15 ~ 0.25
# 数值越高越快；超过 0.30 容易出现画面闪烁或动作抖动
```

### 第 4 步：启用 SageAttention 削平显存尖峰

在 RTX 40 / 50 系列显卡上安装并开启 **SageAttention 2.x**（或 XFormers）注意力后端，能显著压低长序列推理时的瞬时显存尖峰，再把最终镜头交给 **RIFE / FILM** 补帧和独立超分节点放大到 1080p。

![暖光电影后期工作台与节点流程图](/media/articles/16gb-local-ai-video-models-guide/03-comfyui-workflow-desk.jpg)
*图 4：在 ComfyUI 中串联 FP8 权重、TeaCache 缓存与 SageAttention，可明显压低峰值显存并提速。*

---

## 一分钟快速对号入座

- **想 10 分钟内顺利出第一条片**：直接装 **HunyuanVideo-1.5（FP8 蒸馏版）**。
- **想要画面自带环境音与节奏感**：选 **LTX-2.5（FP8 Distilled）**。
- **主打大动态运镜与视觉美感**：先用 **Wan2.2 5B**，显存与内存充裕再试 14B 量化版。
- **想研究 33B 架构或探索定制 LoRA**：尝试 **MiniMax H3-Base 量化版**，提前准备好 32 GB+ 内存并留意社区协议条款。
- **赶商业交付、追求稳定首尾帧与电影质感**：直接走 **Veo-3.1 等云端 API** 精出关键镜头。

> **合规提示**：请严格遵守各开源模型对应的许可证协议（尤其是含地域或商用限制的社区协议），生成内容不得侵犯他人肖像权、版权或用于制造虚假误导信息。', '2026-12-08T16:15:28.407Z') ON CONFLICT(slug) DO UPDATE SET notion_page_id=COALESCE(excluded.notion_page_id, posts.notion_page_id), notion_url=excluded.notion_url, issue=excluded.issue, title=excluded.title, excerpt=excluded.excerpt, season=excluded.season, category=excluded.category, status=excluded.status, featured=excluded.featured, published_date=excluded.published_date, read_minutes=excluded.read_minutes, cover_image=excluded.cover_image, author=excluded.author, tags_json=excluded.tags_json, content_md=excluded.content_md, synced_at=excluded.synced_at;
INSERT INTO posts (slug, notion_page_id, notion_url, issue, title, excerpt, season, category, status, featured, published_date, read_minutes, cover_image, author, tags_json, content_md, synced_at) VALUES ('10-open-source-agent-repos', NULL, 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3', 'No. 02', '别再靠手写长提示词了！这 10 个开源仓库，给 AI 装上纪律、记忆与评审团', '按工作流纪律、长期记忆与工具、多模型评审优化三层拆解 10 个高星开源仓库，附实操安装命令与三套轻量化装机方案，告别上下文失忆与返工。', 'Summer', 'Open Source', 'Published', 0, '2026-12-07', 6, '/media/articles/10-open-source-agent-repos/cover.jpg', 'HaizhuAI', '["Agents","MCP","Workflow"]', '同样的前沿大模型，为什么有人用起来返工不断、越改越乱、换个对话就彻底失忆，而另一批开发者却能像带一个严谨的工程团队一样稳定交付？

差距往往不在谁背了更长的“万能提示词”，而在有没有给模型配齐**三层工程外骨骼**：先靠 **Skill 规范**管住它的执行纪律，再靠 **MCP 与记忆层**补齐外部工具和跨会话上下文，最后用 **多模型互评与程序化优化**兜底输出质量。

这篇文章按这三层结构，梳理 **10 个主流开源仓库**的核心定位、官方安装命令与三套轻量化组合方案，帮你把零散对话升级为可复用的工程工作流。

---

## 一张图看懂三层能力架构

- **第 1 层：工作流纪律（4 个仓库）**：`superpowers`、`andrej-karpathy-skills`、`anthropics/skills`、`agentskills`。防止模型不看全局就猛写代码、过度重构或跳过验证。
- **第 2 层：工具与长期记忆（3 个仓库）**：`modelcontextprotocol/servers`、`mem0`、`browser-use`。解决模型“每次新对话都要重讲一遍背景”和“只能纸上谈兵不能动手操作”的问题。
- **第 3 层：多模型评审与提示词工程化（3 个仓库）**：`llm-council`、`dspy`、`Prompt-Engineering-Guide`。把单模型盲目自信变成匿名交叉评审，把玄学调词变成可量化的代码优化。

---

## 第一层：先立规矩，让模型按流程干活（4 个仓库）

| # | 仓库标识 | 核心定位 | 适合解决的痛点 |
| :--- | :--- | :--- | :--- |
| 1 | `obra/superpowers` | 代理技能框架与工程方法论 | 跳过规划直接乱改代码、缺少测试验证 |
| 2 | `andrej-karpathy-skills` | Karpathy 编程避坑轻量准则 | 过度设计、擅自改无关文件、假设未确认 |
| 3 | `anthropics/skills` | 官方 Agent Skills 示例与文档模板 | 缺少高质量 `SKILL.md` 参考写法 |
| 4 | `agentskills/agentskills` | 开放 Agent Skills 通用标准规范 | 多款 AI 工具间技能目录不统一 |

### 1. `obra/superpowers`：把开发流程固化成硬纪律

由 Jesse Vincent 维护，主打给编程 Agent 建立完整的工作流纪律（需求拆解、方案确认、测试先行与分步验证）。在 Claude Code 或支持 Skills CLI 的环境中可直接安装：

```bash
# Claude Code 官方插件市场
/plugin install superpowers@claude-plugins-official

# 或通过自定义市场添加
/plugin marketplace add obra/superpowers-marketplace
/plugin install superpowers@superpowers-marketplace

# 通用 Skills CLI
npx skills add obra/superpowers --skill superpowers --agent claude-code
```

### 2. `andrej-karpathy-skills`：极简反过度设计守则

社区基于 Andrej Karpathy 总结的 AI 编程常见毛病提炼而成，体积极轻，几乎不占上下文窗口（常见打包仓库为 `multica-ai/andrej-karpathy-skills` 与 `forrestchang/andrej-karpathy-skills`）：

```bash
# 方式 A：通过 Skills CLI 安装 karpathy-guidelines
npx skills add multica-ai/andrej-karpathy-skills --skill karpathy-guidelines

# 方式 B：直接作为 Claude Code 插件安装
/plugin marketplace add forrestchang/andrej-karpathy-skills
/plugin install andrej-karpathy-skills@karpathy-skills

# 方式 C：单文件拉取为项目 CLAUDE.md
curl -o CLAUDE.md https://raw.githubusercontent.com/forrestchang/andrej-karpathy-skills/main/CLAUDE.md
```

### 3. `anthropics/skills` 与 `agentskills/agentskills`

前者提供官方维护的示例工作流与文档处理 Skill，后者则是开放 Agent Skills 格式（`SKILL.md` 与附属目录结构）的标准规范仓库，适合准备自建团队内部 Skill 库的工程师：

```bash
# 交互式挑选安装官方示例 Skill
npx skills add anthropics/skills

# 拉取开放规范仓库查阅标准格式
git clone https://github.com/agentskills/agentskills.git
```

![精密轨道与青色检查点闸门示意图](/media/articles/10-open-source-agent-repos/01-workflow-discipline.jpg)
*图 1：用 Skill 规范把临时发挥变成可复用的检查点，开工前先定计划与边界。*

---

## 第二层：补齐工具与记忆，告别重讲背景（3 个仓库）

| # | 仓库标识 | 核心定位 | 推荐运行方式 |
| :--- | :--- | :--- | :--- |
| 5 | `modelcontextprotocol/servers` | MCP 官方参考服务端合集 | `uvx` / `pip` 按需拉起 |
| 6 | `mem0ai/mem0` | 跨会话长期记忆基础设施 | `mem0ai` SDK 或 `mem0-mcp-server` |
| 7 | `browser-use/browser-use` | AI 驱动的网页浏览器自动化 | Python 3.11+（推荐 `uv`） |

### 5. `modelcontextprotocol/servers`：统一的工具接线板

MCP（Model Context Protocol）官方参考实现覆盖了 Git 等常用开发工具。Python 版服务端推荐用 `uvx` 锁定具体版本号动态运行，无需污染全局环境：

```bash
# 动态运行（将 <version> 替换为对应 PyPI 版本号）
uvx mcp-server-git==<version>

# 或在虚拟环境中用 pip 安装
pip install mcp-server-git==<version>
python -m mcp_server_git
```

### 6. `mem0ai/mem0`：让 Agent 跨会话记住关键偏好

每次新开窗口都要重复交代“我用 Python 3.12、偏好 `uv`、不要改老接口”非常耗精力。`mem0` 提供即插即用的持久记忆层，同时支持独立 MCP 服务端（`mem0-mcp-server`）：

```bash
# 安装 Python SDK（也可改用 uv add mem0ai）
pip install mem0ai

# 如需作为 MCP 服务端接入编程助手
uv pip install mem0-mcp-server
```

```python
from mem0 import Memory

m = Memory()
m.add("默认使用 Python 3.12 与 uv 管理依赖。", user_id="developer")
results = m.search("偏好什么依赖管理工具？", user_id="developer")
print(results)
```

### 7. `browser-use/browser-use`：给 Agent 接上真实浏览器

面对需要登录态、JS 动态渲染或多步表单交互的网页任务，纯 `curl` 爬虫无能为力。`browser-use`（要求 **Python 3.11+**）把浏览器页面交互封装成标准 Agent 接口：

```bash
uv init --python 3.12 my-agent && cd my-agent
uv add browser-use
```

```python
import asyncio
from browser_use import Agent

async def main():
    agent = Agent(task="检索目标仓库的最新 Release 说明并整理核心变更")
    result = await agent.run()
    print(result)

asyncio.run(main())
```

![中央处理器连接长期记忆堆叠与多口工具总线示意图](/media/articles/10-open-source-agent-repos/02-memory-tools-bridge.jpg)
*图 2：左侧持久记忆层沉淀偏好与决策，右侧标准化工具协议连接仓库与真实浏览器。*

---

## 第三层：多模型评审与提示词工程化（3 个仓库）

| # | 仓库标识 | 参考星标 | 核心定位 |
| :--- | :--- | :--- | :--- |
| 8 | `karpathy/llm-council` | 约 27.3k | 多模型并行作答、匿名互评与主席综合 |
| 9 | `stanfordnlp/dspy` | 约 39.3k | 用 Python 类型签名与优化器替代手调提示词 |
| 10 | `dair-ai/Prompt-Engineering-Guide` | 约 80.6k | 提示词、上下文工程、RAG 与 Agent 系统教材 |

### 8. `karpathy/llm-council`：让多个前沿模型互相挑刺

单一模型遇到复杂架构选型或疑难 Bug 时容易“一本正经地偏执”。Karpathy 开源的 `llm-council` 采用**三阶段评审机制**：

1. **并行初稿**：把同一个问题同时发给多个前沿模型（通过 OpenRouter 调用）。
2. **匿名互评**：隐藏模型身份后，让各模型交叉评审并给其他答案排序打分，避免“护短偏见”。
3. **主席综合**：由指定的 Chairman 模型汇总所有初稿与评审意见，输出最终定稿。

本地拉起步骤非常精简（需先准备 `uv`、`npm` 与 OpenRouter API Key）：

```bash
git clone https://github.com/karpathy/llm-council.git
cd llm-council

# 安装后端与前端依赖
uv sync
cd frontend && npm install && cd ..

# 在根目录写入 .env
echo "OPENROUTER_API_KEY=sk-or-v1-your-key" > .env

# 启动服务
./start.sh
```

### 9. `stanfordnlp/dspy`：别再靠感觉改形容词了

当你的 AI 应用需要上线、换模型或稳定跑批时，靠人工微调几千字系统提示词极难维护。斯坦福 NLP 推出的 `DSPy` 允许你用 Python 声明输入输出 Signature 与评估指标，让优化器自动迭代提示词与少样本示例：

```bash
pip install -U dspy
```

### 10. `dair-ai/Prompt-Engineering-Guide`：系统补齐底层方法论

这不是一个代码包，而是目前社区维护最全面的开源教材仓，涵盖上下文工程、思维链、RAG 与多步 Agent 论文笔记，适合本地克隆查阅或搭配团队培训使用：

```bash
git clone https://github.com/dair-ai/Prompt-Engineering-Guide.git
```

![三座几何体将青色光束汇聚至中央棱柱的评审团示意图](/media/articles/10-open-source-agent-repos/03-multi-model-council.jpg)
*图 3：多个前沿模型并行作答并匿名互评，再由主席模型综合提炼最终结论。*

---

## 别全装！直接选这三套轻量化组合

工具越多不代表效率越高，把 10 个仓库全堆进一个项目只会拖慢响应、膨胀上下文。按实际场景挑 3 到 4 个就足够好用：

- **组合 A：日常个人写代码（极简 3 件）**：`andrej-karpathy-skills` + `obra/superpowers` + 1 至 2 个必需的 `MCP` 服务端。特点是接入快、几乎零维护成本，能立刻减少 AI 乱改无关代码的毛病。
- **组合 B：搭建自动化 AI 应用 / 个人助理（实战 4 件）**：`anthropics/skills`（或自建 `SKILL.md`）+ `mem0` + `MCP` 服务端 + `browser-use`。适合需要跨天记忆和网页执行的长期任务。
- **组合 C：关键架构决策与生产评测（严谨 3 件）**：`karpathy/llm-council` + `dspy` + `Prompt-Engineering-Guide`。平时不用每次都开，只在核心方案拍板、高价值文稿复核或流水线调优时启用。

---

## 落地前必须注意的 4 个细节

1. **安装外部 Skill 前先审查文本与脚本**：`npx skills add` 和插件市场本质上会把外部指令注入你的编程助手，在公司或生产仓库使用前，务必先通读 `SKILL.md` 与安装脚本。
2. **严控上下文体积**：规范类文件并非越长越好，同时叠加多套相互冲突的规则会让模型注意力分散，建议单项目只保留 1 套主流程规范。
3. **长期记忆做好敏感信息隔离**：给 `mem0` 写入记忆时，避免把 API Key、生产密码、客户隐私或内部机密直接存进云端记忆库。
4. **控制多模型评审的 Token 账单**：`llm-council` 单次提问会触发“多模型回答 + 交叉互评 + 主席汇总”三轮调用，成本明显高于单次对话，建议只用于高价值决策问题。

> **使用提示**：各开源仓库的版本号、CLI 子命令与依赖要求会随更新迭代变化，安装前请结合项目最新 README 与本地 Python / Node 环境确认。', '2026-12-08T16:15:28.407Z') ON CONFLICT(slug) DO UPDATE SET notion_page_id=COALESCE(excluded.notion_page_id, posts.notion_page_id), notion_url=excluded.notion_url, issue=excluded.issue, title=excluded.title, excerpt=excluded.excerpt, season=excluded.season, category=excluded.category, status=excluded.status, featured=excluded.featured, published_date=excluded.published_date, read_minutes=excluded.read_minutes, cover_image=excluded.cover_image, author=excluded.author, tags_json=excluded.tags_json, content_md=excluded.content_md, synced_at=excluded.synced_at;
INSERT INTO posts (slug, notion_page_id, notion_url, issue, title, excerpt, season, category, status, featured, published_date, read_minutes, cover_image, author, tags_json, content_md, synced_at) VALUES ('devin-t4-16g-qwen4-deploy', NULL, 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3', 'No. 01', 'Devin 云端 Ubuntu 挂载 NVIDIA T4 16G 实操：部署 Qwen4-35B-A3B 量化版全攻略', '详解 Devin Cloud 挂载独占 T4 16GB 显卡与官方免费额度申请，并利用 Engram 卸载与 llama.cpp 在 16G 显存跑通 Qwen4-35B-A3B 无审查量化版。', 'Winter', 'Hardware & Video', 'Published', 0, '2026-12-06', 11, '/media/articles/devin-t4-16g-qwen4-deploy/cover.jpg', 'HaizhuAI', '["GPU","Agents"]', '2026 年 12 月 4 日，阿里通义团队正式开源原生多模态 MoE 模型 **Qwen4-35B-A3B**（Apache 2.0 协议），支持 100 万 Token 上下文，并引入约 205 亿参数的 **Engram**（逐层 N-gram 嵌入表）架构。几乎在同一周期，Cognition 为 **Devin Cloud** 接入了独占 PCI 直通的 **NVIDIA T4（16 GB GDDR6）** 显卡，并推出面向独立开发者与游戏工作室的专项免费额度计划。

消息发布后，X 社区、Reddit、GitHub、Hugging Face 与中文 AI 论坛迅速出现大量讨论：能否在 Devin 的云端 Ubuntu 沙箱里挂载 T4 16G 显卡，直接跑通社区基于方向消融（Abliteration / Heretic）制作的 **Qwen4-35B-A3B 无审查量化版（GGUF）**？

答案是可以跑通，但有两个前提必须先讲清楚：一是所谓“免费”的真实边界，二是如何用 **Engram 卸载 + MoE 专家切分**，把 24 GB 至 36 GB 的量化权重塞进 16 GB 显存。下文将结合官方文档与开源社区最新实践，把从额度核实、显卡驱动初始化、模型选型到 `llama.cpp` 编译调优的完整流程一次讲透。

> **合规与事实说明**：文中的 `Qwen4-35B-A3B`（部分社区帖子简写为 Qwe4-35B-A3B）无审查版本指开源社区移除默认拒答向量的 Abliterated 微调权重，仅用于对齐机制研究、安全红队测试与合法合规的技术实验。请严格遵守云平台服务条款与所在地法律法规。

---

## 先核实事实：Devin 的 T4 显卡真的免费吗？

社区不少转帖直接把 Devin Cloud 的 T4 显卡称作“注册就送的免费显卡”，这容易让人踩坑。根据 Devin 官方文档与最新定价规则，实际情况如下：

| 方案类型 | 费用与门槛 | 是否支持独占 NVIDIA T4 (16GB) | 说明 |
| :--- | :--- | :--- | :--- |
| Devin Free | $0 / 月 | 不支持 | 仅含轻量代码代理与无限行内补全额度 |
| Devin Pro | $20 / 月 | 支持 | 个人开发者主流档位，含日/周配额与云端会话 |
| Devin Teams / Max | $80 / $200 / 月 | 支持 | 更高并发与团队共享额度，无单日上限（Max） |
| Indie Devs / Gaming Credits | 审核制免费额度 | 支持 | 通过即赠 **$1,337**，社媒分享可再获 **$7,500**，高增长项目最高 **$65,000** |
| Startup Credits | 审核制免费额度 | 支持 | 面向初创团队，最高 **$15,000** 前期匹配额度 |

因此，**纯基础 Free 套餐无法直接开启 T4 显卡**；社区能做到“零自费挂载 T4”，靠的是 **Devin for Indie Devs / Gaming Credits**（`devin.ai/gaming-credits`）等官方开发者扶持额度，或在已有 Pro 及以上订阅中直接启用。

**零成本平替参考**：如果你暂时没有 Devin 付费订阅，也不符合独立开发者额度申请条件，后文第 3 步至第 5 步的所有 Ubuntu + `llama.cpp` 命令同样可以迁移到 **Google Colab 免费版**（单张 T4 16 GB，单次最长约 12 小时）或 **Kaggle Notebooks**（每周提供数十小时免费双 T4 算力）。

![Devin Cloud 云端 Ubuntu 虚拟机通过 PCI 直通连接独占 NVIDIA T4 显卡示意图](/media/articles/devin-t4-16g-qwen4-deploy/01-devin-cloud-gpu.jpg)
*图 1：Devin Cloud 为单个 Ubuntu 会话通过 PCI 直通分配独占 T4 GPU，会话结束后自动擦除重置。*

---

## 读懂硬件与架构：16G 显存如何装下 56.8B 存储参数？

很多人第一次下载 Qwen4-35B-A3B 都会疑惑：明明叫 `35B`，为什么官方 BF16 权重高达约 **112.8 GB**（约 56.8B 存储参数），连 3-bit 量化文件都要 **27.7 GB**？这正是 Qwen4 新架构最关键的变化。

| 维度 | NVIDIA Tesla T4 硬件规格 | Qwen4-35B-A3B 模型规格 |
| :--- | :--- | :--- |
| 核心定位 | Turing 架构（TU104，`sm_75`） | 原生多模态混合专家模型（Apache 2.0） |
| 容量与规模 | 16 GB GDDR6 显存 | 总存储约 56.8B（35B MoE + 20.5B Engram + 2B MTP） |
| 计算吞吐 | 2,560 CUDA 核心 / 320 Tensor 核心 | 每 Token 仅激活约 3B（计算口径约 3.8B） |
| 关键带宽/结构 | 显存带宽约 300 至 320 GB/s，PCIe 3.0 x16 | 256 路由专家（每次激活 8 路由 + 1 共享） |
| 注意力/上下文 | 70W 被动散热，不支持原生 FP8/FP4 | 40 层（3 层 Gated DeltaNet + 1 层 QSA），原生 1M 上下文 |

单张 T4 的 16 GB 显存**无法**把整套量化权重一次性塞进显存。它之所以依然能跑通，依赖两项针对性卸载机制：

1. **Engram（PLE）查表下沉至内存与 SSD**：约 205 亿参数的逐层 N-gram 嵌入表主要位于解码器浅层（第 2 层附近），每个 Token 生成时只需按索引读取极少数行。通过 `llama.cpp` 的 `-ot per_layer_token_embd=CPU` 与 `mmap` 懒加载，它可以常驻高速 NVMe 磁盘按需分页读取，直接省下约 30% 至 35% 的活跃显存占用。
2. **MoE 专家混合切分（`-ncmoe`）**：注意力层、共享专家与部分高频路由专家留在 T4 16 GB 显存中加速计算，其余冷门专家层卸载到宿主机系统内存（RAM）由 CPU 协同完成。

![Qwen4-35B-A3B 三级混合内存卸载架构图](/media/articles/devin-t4-16g-qwen4-deploy/02-qwen4-engram-architecture.jpg)
*图 2：三级分层调度示意图：热路径与 KV Cache 驻留 T4 显存，冷 MoE 专家进入系统 RAM，Engram 查表由 NVMe 懒加载。*

---

## 社区无审查（Abliterated）量化版怎么选？

开源社区在 Qwen4-35B-A3B 发布当日就放出了多个方向消融版本。这类版本通过分析模型隐层中的“拒答方向”（如 `OpenUncensored` 对第 8 至 33 层做 rank-2 消融，或 `Heretic` 多目标 Pareto 优化），在尽量压低 KL 散度、保留代码与推理能力的前提下移除默认拒绝行为。

结合 T4 16 GB 显存与云端磁盘空间，Hugging Face 上实测关注度最高的几个 GGUF 仓库如下：

| 仓库与版本 | 量化档位 | 文件体积 | 适配建议 |
| :--- | :--- | :--- | :--- |
| `mondk/Qwen4-35B-A3B-Uncensored-GGUF` | `IQ2_M` | **24.1 GB** | Heretic 消融 + imatrix；T4 16G 轻量首选，下载最快 |
| `mondk/Qwen4-35B-A3B-Uncensored-GGUF` | `IQ3_M` | **27.7 GB** | 体积与逻辑精度平衡点，推荐内存 >= 32 GB 时使用 |
| `Abiray/Qwen4-35B-A3B-Uncensored-abliterated-i1-GGUF` | `IQ3_M` | **27.7 GB** | 基于 OpenUncensored 权重，附带 903 MB 视觉投影器 |
| `Abiray/Qwen4-35B-A3B-Uncensored-abliterated-i1-GGUF` | `IQ4_XS` | **31.0 GB** | 4-bit 非线性量化，需更多 CPU 专家卸载 |
| `Abiray/Qwen4-35B-A3B-Uncensored-abliterated-i1-GGUF` | `Q4_K_M` | **36.0 GB** | 标准 4-bit 默认推荐，更适合 24 GB+ 显存或大内存主机 |
| `Abiray/...`（视觉组件，可选） | `mmproj BF16` | **903 MB** | 仅在需要识图/多模态输入时额外下载 |

如果你需要零二次量化的 UD 动态布局或官方原版对照，也可以关注 `miaomiao1233/Qwen4-35B-A3B-Uncensored-Q8-GGUF`、`OS-Software/Qwen4-35B-A3B-Uncensored-Heretic-GGUF` 以及官方原版拆分仓库 `unsloth/Qwen4-35B-A3B-GGUF`（提供独立 `engram` 文件）。

---

## 实战部署：五步在 Devin 云端 Ubuntu 跑通推理服务

下面以 **Ubuntu + NVIDIA T4 16GB + `llama.cpp`** 为例，按顺序完成环境初始化、编译、下载与 API 启动。

### 第 1 步：创建 Ubuntu 会话并勾选 NVIDIA T4

在 Devin 新建会话编辑器（Session Composer）中打开机器选择器（Machine Picker）：

1. 操作系统选择 **Ubuntu**。
2. 在硬件选项中开启 **NVIDIA T4**（也可在设置路径 `Configuration -> Machine -> Dedicated GPU -> NVIDIA T4` 中指定）。
3. 如果会话已经运行，允许 Devin 在中途挂载 GPU 时，虚拟机会自动重启并接入显卡。工作区磁盘文件会被保留，但正在运行的后台进程会终止。

### 第 2 步：初始化 NVIDIA 驱动并检查系统资源

Devin 挂载 T4 裸硬件后**不会**自动配置显卡驱动。临时测试可以直接在对话框让 Devin 安装驱动；若希望每次新建 Ubuntu 会话都自动就绪，建议在环境蓝图（Environment Blueprint）中加入官方初始化 Action：

```yaml
initialize:
  - uses: github.com/CognitionAI/actions/setup-nvidia-driver@main
```

该 Action 在 Ubuntu 下会自动通过 APT 安装 `nvidia-driver-580-server` 与 `nvidia-utils-580-server`（生产环境建议把 `@main` 锁定为具体的 Commit SHA）。初始化完成后，在终端执行以下命令核验显卡、内存与磁盘：

```bash
nvidia-smi
free -h && df -h
```

重点确认三项指标：

- `nvidia-smi` 正常识别 **Tesla T4**，显存显示约 **15360 MiB / 16384 MiB**。
- 系统可用内存（RAM）建议 **32 GB 及以上**，否则加载 27 GB 以上量化文件时容易频繁换页。
- 磁盘可用空间建议 **50 GB 及以上**（预留编译产物、模型权重与可选 `mmproj` 空间）。

### 第 3 步：针对 T4（`sm_75`）编译最新版 `llama.cpp`

Qwen4-35B-A3B 采用了 Gated DeltaNet、QSA 稀疏注意力与 Engram 嵌入表，**务必拉取 2026 年 12 月之后的最新 `llama.cpp` 源码**，老版本会直接报未知架构错误。

```bash
sudo apt-get update
sudo apt-get install -y build-essential cmake git libcurl4-openssl-dev python3-pip

# 若未预装 nvcc，可先安装 CUDA Toolkit（视系统源版本调整）
which nvcc || sudo apt-get install -y nvidia-cuda-toolkit

git clone https://github.com/ggml-org/llama.cpp.git
cd llama.cpp

# 显式指定 sm_75（NVIDIA T4 Turing 架构），显著缩短编译耗时
cmake -B build \
  -DGGML_CUDA=ON \
  -DCMAKE_CUDA_ARCHITECTURES=75 \
  -DLLAMA_CURL=ON

cmake --build build --config Release -j "$(nproc)"
```

### 第 4 步：下载量化权重（含可选视觉投影器）

推荐先安装 `huggingface_hub` 工具拉取文件，支持断点续传。

**选项 A：轻量首选 `mondk` Heretic `IQ2_M`（24.1 GB）**

```bash
pip install -U "huggingface_hub[cli]"
mkdir -p ~/models

huggingface-cli download mondk/Qwen4-35B-A3B-Uncensored-GGUF \
  Qwen4-35B-A3B-Heretic-IQ2_M.gguf \
  --local-dir ~/models
```

**选项 B：精度优先 `Abiray` `IQ3_M`（27.7 GB）+ 多模态 `mmproj`（903 MB）**

```bash
huggingface-cli download Abiray/Qwen4-35B-A3B-Uncensored-abliterated-i1-GGUF \
  Qwen4-35B-A3B-Uncensored-i1-IQ3_M.gguf \
  mmproj-Qwen4-35B-A3B-Uncensored-BF16.gguf \
  --local-dir ~/models
```

### 第 5 步：启用 Engram 卸载与 MoE 切分启动服务

**方案 A：单文件内嵌 Engram 版（适用于 `mondk` / `Abiray`）**

```bash
cd ~/llama.cpp

./build/bin/llama-server \
  --model ~/models/Qwen4-35B-A3B-Heretic-IQ2_M.gguf \
  --alias "Qwen4-35B-A3B-Uncensored" \
  -ngl 99 \
  -ncmoe 28 \
  -ot per_layer_token_embd=CPU \
  --load-mode mmap \
  --lazy-mode on \
  --moe-cache-mib 2048 \
  --ctx-size 8192 \
  --cache-type-k q8_0 \
  --cache-type-v q8_0 \
  --temp 1.0 \
  --top-p 0.95 \
  --top-k 20 \
  --api-key "replace-with-your-secret-key" \
  --host 127.0.0.1 \
  --port 8080
```

> 若使用 `Abiray` `IQ3_M` 且需要识图功能，只需替换 `--model` 路径，追加 `--mmproj ~/models/mmproj-Qwen4-35B-A3B-Uncensored-BF16.gguf`，并将 `-ncmoe` 调高至 `32` 至 `34` 观察显存余量。

**方案 B：独立拆分 Engram 文件版（适用于 Unsloth `--ple` 布局对照）**

```bash
./build/bin/llama-server \
  --model ~/models/Qwen4-35B-A3B-UD-Q4_K_XL-00001-of-00002.gguf \
  --ple ~/models/Qwen4-35B-A3B-engram-Q8_0.gguf \
  --mmproj ~/models/qwen4-mmproj-BF16.gguf \
  -ngl 99 \
  -ncmoe 34 \
  -ot per_layer_token_embd=CPU \
  --load-mode mmap \
  --lazy-mode on \
  --moe-cache-mib 2048 \
  --ctx-size 16384 \
  --cache-type-k q8_0 \
  --cache-type-v q8_0 \
  --port 8080
```

**核心参数调优速查**：

- `-ot per_layer_token_embd=CPU`：强制把庞大的 N-gram 查表留在 CPU/内存与 `mmap` 映射层，防止瞬间撑爆 16 GB 显存。
- `-ncmoe <N>`：控制卸载到 CPU 的 MoE 专家层数。启动后另开终端观察 `nvidia-smi`：如果报 OOM 就调大数值（每次 +2）；如果显存还有 2 GB 以上空闲，可以尝试逐步调小以换取更高吞吐。
- `--load-mode mmap --lazy-mode on`：开启内存映射与按需懒加载，避免冷启动瞬间吃满内存。
- `--cache-type-k q8_0 --cache-type-v q8_0`：将 KV Cache 量化为 8-bit，在长上下文下明显缓解显存压力。

服务就绪后，用 OpenAI 兼容接口发送一次测试请求：

```bash
curl http://127.0.0.1:8080/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer replace-with-your-secret-key" \
  -d ''{
    "model": "Qwen4-35B-A3B-Uncensored",
    "messages": [
      {"role": "user", "content": "用三句话总结 Gated DeltaNet 与稀疏注意力结合的优势。"}
    ],
    "chat_template_kwargs": {
      "reasoning_effort": "low"
    }
  }''
```

![开发者工作台与云端推理联调示意图](/media/articles/devin-t4-16g-qwen4-deploy/03-terminal-inference.jpg)
*图 3：服务启动后暴露标准 OpenAI 兼容接口，可通过 SSH 隧道安全接入本地客户端或自动化评测脚本。*

---

## 采样参数、思考模式与真实速度预期

Qwen4-35B-A3B 原生支持四档思考强度：`xhigh`、`high`（默认）、`low` 与 `off`。结合 Qwen 官方建议与社区实测，不同模式应使用对应采样参数：

| 参数项 | 思考模式（Thinking，默认） | 非思考模式（Non-Thinking） | 作用说明 |
| :--- | :--- | :--- | :--- |
| `temperature` | `1.0` | `0.7` | 控制输出发散度 |
| `top_p` | `0.95` | `0.80` | 核采样概率阈值 |
| `top_k` | `20` | `20` | 候选词截断数 |
| `min_p` | `0.0` | `0.0` | 最小概率过滤 |
| `presence_penalty` | `0.0` | `1.5` | 非思考模式下抑制多轮复读 |
| `repeat_penalty` | `1.0` | `1.0` | 保持默认，避免破坏代码格式 |

**关闭思考模式的易错点**：单次 API 请求如需彻底关闭思考链，必须**同时**传入两个字段，否则容易触发聊天模板解析异常：

```json
{
  "chat_template_kwargs": {
    "enable_thinking": false,
    "reasoning_effort": "off"
  }
}
```

**客观速度预期**：尽管 Qwen4-35B-A3B 每次仅激活约 3B 参数，但在单张 T4（16 GB GDDR6，带宽约 300 GB/s）上采用 CPU/GPU 混合卸载时，瓶颈主要在 PCIe 传输与系统内存带宽。根据社区在 16 GB 显卡与 T4 级别环境下的实测反馈：

- **T4 混合卸载（`IQ2_M` / `IQ3_M`）**：典型生成速度约 **3 至 8 token/s**，具体取决于 `-ncmoe` 切分比例、宿主机 CPU 通道数与当前上下文长度。
- **纯 CPU/内存回退**：约 **2 至 6 token/s**。
- **横向参考**：在高带宽大显存设备（如 RTX 5090 或高配 Apple Silicon 统一内存）全量常驻时，该模型可达 **100 至 170+ token/s**。

换句话说，单张 T4 并不是追求极致实时交互的生产方案，但对于 **零本地显卡体验新架构、离线批处理、安全红队测试与 Prompt 评测** 而言完全够用。

---

## 常见踩坑排查与安全提醒

- **启动瞬间 CUDA OOM**：优先把 `--ctx-size` 从 `16384` 降到 `4096` 或 `8192`，再将 `-ncmoe` 调高 2 至 4 层，并确认已加上 `-ot per_layer_token_embd=CPU`。
- **报错 `unknown model architecture`**：说明当前 `llama.cpp` 或预编译二进制版本过旧，请回到第 3 步拉取最新主干重新编译。
- **会话结束后模型文件消失**：Devin Cloud 的沙箱属于临时会话环境，结束后会对 GPU 盘进行擦除与重置。建议把环境初始化与拉取命令封装为脚本，或将常用缓存挂载到合规的外部存储。
- **接口暴露风险**：如果通过 Cloudflare Tunnel、ngrok 或 SSH 端口转发从本地连接云端 `llama-server`，**务必保留 `--api-key` 鉴权**，切勿将无密码接口直接暴露在公网。

> **免责与合规声明**
>
> 1. 本文仅记录官方公开功能与开源模型的合法技术部署方法，不提供任何绕过计费、伪造资质或规避平台限制的手段。
> 2. 免费额度政策与模型量化仓库可能随时更新，请以 Devin 官网与 Hugging Face 仓库最新说明为准。
> 3. 去拒绝（Abliterated）微调模型仅适用于合规研究、安全评测与个人技术学习，使用者须自行承担输出内容的合规责任。

---

## 参考资料

- Cognition / Devin 官方文档：GPU 挂载与 `setup-nvidia-driver` 初始化 Action（`devin.ai`）
- Devin for Indie Devs / Gaming Credits 官方额度计划（`devin.ai/gaming-credits`）
- Qwen4-35B-A3B 官方发布说明与架构参数（Apache 2.0，2026-12-04）
- Hugging Face 社区量化仓库：`mondk/Qwen4-35B-A3B-Uncensored-GGUF`、`Abiray/Qwen4-35B-A3B-Uncensored-abliterated-i1-GGUF`、`OpenUncensored/Qwen4-35B-A3B-Uncensored-GGUF`
- Unsloth 与 `llama.cpp` 官方 Engram / MoE 混合卸载文档', '2026-12-08T16:15:28.407Z') ON CONFLICT(slug) DO UPDATE SET notion_page_id=COALESCE(excluded.notion_page_id, posts.notion_page_id), notion_url=excluded.notion_url, issue=excluded.issue, title=excluded.title, excerpt=excluded.excerpt, season=excluded.season, category=excluded.category, status=excluded.status, featured=excluded.featured, published_date=excluded.published_date, read_minutes=excluded.read_minutes, cover_image=excluded.cover_image, author=excluded.author, tags_json=excluded.tags_json, content_md=excluded.content_md, synced_at=excluded.synced_at;
INSERT INTO sync_log (source, post_count, notion_database_url, synced_at) VALUES ('notion-mcp-sync', 10, 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3', '2026-12-08T16:15:28.407Z');
