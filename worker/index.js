/**
 * HaizhuAI — iOS 26 Liquid Glass AI Journal Cloudflare Worker
 * Serves:
 *   - GET  /media/*          R2 byte-range video streaming & immutable image delivery
 *   - GET  /api/meta         Site & Notion database sync telemetry
 *   - GET  /api/posts        Published journal posts from D1 (synced from Notion)
 *   - GET  /api/posts/:slug  Full single post with Markdown content & adjacent navigation
 *   - GET  /api/notes        Public reader notes (email never exposed)
 *   - POST /api/notes        Create a reader note / dispatch entry in D1
 *   - POST /api/sync/notion  Optional live Notion REST API sync (requires SYNC_SECRET & NOTION_TOKEN)
 *   - GET  /rss.xml          RSS 2.0 feed
 *   - GET  /sitemap.xml      XML sitemap
 *   - GET  /*                Static assets + SPA fallback with dynamic OpenGraph meta
 */

const MIME_MAP = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.json': 'application/json; charset=utf-8',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function guessMime(key) {
  const lower = String(key).toLowerCase();
  for (const [ext, mime] of Object.entries(MIME_MAP)) {
    if (lower.endsWith(ext)) return mime;
  }
  return 'application/octet-stream';
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': status === 200 ? 'public, max-age=60, s-maxage=300' : 'no-store',
      ...SECURITY_HEADERS,
      ...extraHeaders,
    },
  });
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function parseRangeHeader(rangeHeader, totalSize) {
  if (!rangeHeader || !rangeHeader.startsWith('bytes=')) return null;
  const spec = rangeHeader.slice(6).split(',')[0].trim();
  const [startStr, endStr] = spec.split('-');
  let start;
  let end;
  if (startStr === '') {
    const suffix = Number(endStr);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  } else {
    start = Number(startStr);
    end = endStr === '' ? totalSize - 1 : Number(endStr);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start > end || start >= totalSize) {
    return null;
  }
  end = Math.min(end, totalSize - 1);
  return { offset: start, length: end - start + 1, start, end };
}

async function handleMedia(request, env, pathname) {
  const key = decodeURIComponent(pathname.replace(/^\/media\/+/, ''));
  if (!key || key.includes('..') || !env.MEDIA) {
    return new Response('Not found', { status: 404 });
  }

  const headOnly = request.method === 'HEAD';
  const rangeHeader = request.headers.get('Range');
  const contentType = guessMime(key);

  if (headOnly) {
    const head = await env.MEDIA.head(key);
    if (!head) return new Response('Not found', { status: 404 });
    return new Response(null, {
      status: 200,
      headers: {
        'Content-Type': head.httpMetadata?.contentType || contentType,
        'Content-Length': String(head.size),
        'Accept-Ranges': 'bytes',
        'ETag': head.httpEtag,
        'Cache-Control': 'public, max-age=31536000, immutable',
        ...SECURITY_HEADERS,
      },
    });
  }

  if (rangeHeader) {
    const head = await env.MEDIA.head(key);
    if (!head) return new Response('Not found', { status: 404 });
    const parsed = parseRangeHeader(rangeHeader, head.size);
    if (!parsed) {
      return new Response('Range Not Satisfiable', {
        status: 416,
        headers: { 'Content-Range': `bytes */${head.size}` },
      });
    }
    const obj = await env.MEDIA.get(key, {
      range: { offset: parsed.offset, length: parsed.length },
    });
    if (!obj) return new Response('Not found', { status: 404 });
    return new Response(obj.body, {
      status: 206,
      headers: {
        'Content-Type': obj.httpMetadata?.contentType || contentType,
        'Content-Length': String(parsed.length),
        'Content-Range': `bytes ${parsed.start}-${parsed.end}/${head.size}`,
        'Accept-Ranges': 'bytes',
        'ETag': obj.httpEtag,
        'Cache-Control': 'public, max-age=31536000, immutable',
        ...SECURITY_HEADERS,
      },
    });
  }

  const obj = await env.MEDIA.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  return new Response(obj.body, {
    status: 200,
    headers: {
      'Content-Type': obj.httpMetadata?.contentType || contentType,
      'Content-Length': String(obj.size),
      'Accept-Ranges': 'bytes',
      'ETag': obj.httpEtag,
      'Cache-Control': 'public, max-age=31536000, immutable',
      ...SECURITY_HEADERS,
    },
  });
}

function hydratePostSummary(row) {
  let tags = [];
  try {
    tags = JSON.parse(row.tags_json || '[]');
  } catch {
    tags = [];
  }
  return {
    slug: row.slug,
    notionPageId: row.notion_page_id || null,
    notionUrl: row.notion_url || null,
    issue: row.issue,
    title: row.title,
    excerpt: row.excerpt,
    season: row.season,
    category: row.category,
    status: row.status,
    featured: Boolean(row.featured),
    publishedDate: row.published_date,
    readMinutes: Number(row.read_minutes || 5),
    coverImage: row.cover_image,
    author: row.author,
    tags,
    syncedAt: row.synced_at,
  };
}

async function handleApiPosts(url, env) {
  const season = (url.searchParams.get('season') || '').trim();
  const category = (url.searchParams.get('category') || '').trim();
  const q = (url.searchParams.get('q') || '').trim();

  const clauses = ["status = 'Published'"];
  const binds = [];

  if (season && season !== 'All') {
    clauses.push('season = ?');
    binds.push(season);
  }
  if (category && category !== 'All') {
    clauses.push('category = ?');
    binds.push(category);
  }
  if (q) {
    clauses.push('(title LIKE ? OR excerpt LIKE ? OR tags_json LIKE ?)');
    const like = `%${q}%`;
    binds.push(like, like, like);
  }

  const sql = `
    SELECT slug, notion_page_id, notion_url, issue, title, excerpt, season, category,
           status, featured, published_date, read_minutes, cover_image, author, tags_json, synced_at
    FROM posts
    WHERE ${clauses.join(' AND ')}
    ORDER BY published_date DESC, issue DESC
  `;
  const { results } = await env.DB.prepare(sql).bind(...binds).all();
  return jsonResponse({
    count: results.length,
    posts: results.map(hydratePostSummary),
  });
}

async function handleApiSinglePost(slug, env) {
  let clean = decodeURIComponent(slug).trim();
  if (!clean) return jsonResponse({ error: 'Invalid slug' }, 400);
  if (clean === 'ai-office-is-now-live-floral-express' || clean === 'haizhuai-is-now-live-floral-express') {
    clean = 'haizhuai-ios-liquid-glass-redesign';
  }

  const row = await env.DB.prepare(
    `SELECT * FROM posts WHERE slug = ? AND status = 'Published' LIMIT 1`
  ).bind(clean).first();

  if (!row) return jsonResponse({ error: 'Post not found' }, 404);

  const allOrdered = await env.DB.prepare(
    `SELECT slug, title, issue, season FROM posts WHERE status = 'Published' ORDER BY published_date DESC, issue DESC`
  ).all();
  const list = allOrdered.results || [];
  const idx = list.findIndex((p) => p.slug === clean);
  const prev = idx > 0 ? list[idx - 1] : null;
  const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;

  const notes = await env.DB.prepare(
    `SELECT id, message, post_slug, created_at FROM reader_notes WHERE post_slug = ? ORDER BY id DESC LIMIT 20`
  ).bind(clean).all();

  return jsonResponse({
    post: {
      ...hydratePostSummary(row),
      contentMd: row.content_md || '',
    },
    prev,
    next,
    notes: notes.results || [],
  });
}

async function handleApiMeta(env) {
  const [countRes, seasonsRes, catRes, syncRes, notesCountRes] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total FROM posts WHERE status = 'Published'`).first(),
    env.DB.prepare(`SELECT season, COUNT(*) AS count FROM posts WHERE status = 'Published' GROUP BY season`).all(),
    env.DB.prepare(`SELECT category, COUNT(*) AS count FROM posts WHERE status = 'Published' GROUP BY category ORDER BY count DESC`).all(),
    env.DB.prepare(`SELECT source, post_count, synced_at FROM sync_log ORDER BY id DESC LIMIT 1`).first(),
    env.DB.prepare(`SELECT COUNT(*) AS total FROM reader_notes`).first(),
  ]);

  return jsonResponse({
    siteTitle: env.SITE_TITLE || 'HaizhuAI · AI Journal & Liquid Glass Studio',
    siteUrl: env.SITE_URL || '',
    notionDatabaseId: env.NOTION_DATABASE_ID || '',
    notionDataSourceId: env.NOTION_DATA_SOURCE_ID || '',
    notionDatabaseUrl: env.NOTION_DATABASE_URL || '',
    githubRepoUrl: env.GITHUB_REPO_URL || '',
    totalPosts: Number(countRes?.total || 0),
    totalNotes: Number(notesCountRes?.total || 0),
    seasons: seasonsRes.results || [],
    categories: catRes.results || [],
    lastSync: syncRes || null,
    liveNotionConfigured: Boolean(env.NOTION_TOKEN),
  });
}

async function handleGetNotes(url, env) {
  const slug = (url.searchParams.get('slug') || '').trim();
  const res = slug
    ? await env.DB.prepare(
        `SELECT id, message, post_slug, created_at FROM reader_notes WHERE post_slug = ? ORDER BY id DESC LIMIT 20`
      ).bind(slug).all()
    : await env.DB.prepare(
        `SELECT id, message, post_slug, created_at FROM reader_notes ORDER BY id DESC LIMIT 12`
      ).all();
  return jsonResponse({ notes: res.results || [] }, 200, { 'Cache-Control': 'no-store' });
}

async function handlePostNote(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }
  const message = String(body?.message || '').trim().slice(0, 480);
  const email = String(body?.email || '').trim().slice(0, 140);
  const postSlug = body?.postSlug ? String(body.postSlug).trim().slice(0, 120) : null;

  if (message.length < 2) {
    return jsonResponse({ error: 'Please write a short note (at least 2 characters).' }, 400);
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ error: 'Please enter a valid email address or leave it blank.' }, 400);
  }

  const createdAt = new Date().toISOString();
  const inserted = await env.DB.prepare(
    `INSERT INTO reader_notes (email, message, post_slug, created_at) VALUES (?, ?, ?, ?)`
  ).bind(email || null, message, postSlug, createdAt).run();

  return jsonResponse(
    {
      ok: true,
      note: {
        id: inserted.meta?.last_row_id || 0,
        message,
        post_slug: postSlug,
        created_at: createdAt,
      },
    },
    201,
    { 'Cache-Control': 'no-store' }
  );
}

function richTextToPlain(arr) {
  if (!Array.isArray(arr)) return '';
  return arr.map((t) => t?.plain_text || '').join('');
}

function notionBlocksToMd(blocks) {
  const lines = [];
  for (const b of blocks || []) {
    const type = b.type;
    const data = b[type] || {};
    const txt = richTextToPlain(data.rich_text);
    if (type === 'heading_1') lines.push(`# ${txt}`, '');
    else if (type === 'heading_2') lines.push(`## ${txt}`, '');
    else if (type === 'heading_3') lines.push(`### ${txt}`, '');
    else if (type === 'paragraph') lines.push(txt, '');
    else if (type === 'bulleted_list_item') lines.push(`- ${txt}`);
    else if (type === 'numbered_list_item') lines.push(`1. ${txt}`);
    else if (type === 'quote') lines.push(`> ${txt}`, '');
    else if (type === 'callout') lines.push(`> ${txt}`, '');
    else if (type === 'divider') lines.push('---', '');
    else if (type === 'code') lines.push(`\`\`\`${data.language || ''}`, txt, '```', '');
    else if (type === 'image') {
      const u = data.type === 'external' ? data.external?.url : data.file?.url;
      if (u) lines.push(`![${richTextToPlain(data.caption)}](${u})`, '');
    }
  }
  return lines.join('\n').trim();
}

async function handleLiveNotionSync(request, env) {
  const auth = request.headers.get('Authorization') || '';
  if (!env.SYNC_SECRET || auth !== `Bearer ${env.SYNC_SECRET}`) {
    return jsonResponse({ error: 'Unauthorized sync request' }, 401);
  }
  if (!env.NOTION_TOKEN || !env.NOTION_DATABASE_ID) {
    return jsonResponse({ error: 'NOTION_TOKEN and NOTION_DATABASE_ID secrets are not configured' }, 501);
  }

  const headers = {
    Authorization: `Bearer ${env.NOTION_TOKEN}`,
    'Notion-Version': '2022-06-28',
    'Content-Type': 'application/json',
  };
  const queryResp = await fetch(
    `https://api.notion.com/v1/databases/${env.NOTION_DATABASE_ID}/query`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        filter: { property: 'Status', status: { equals: 'Published' } },
        sorts: [{ property: 'Published', direction: 'descending' }],
      }),
    }
  );
  if (!queryResp.ok) {
    return jsonResponse({ error: `Notion API returned HTTP ${queryResp.status}` }, 502);
  }
  const data = await queryResp.json();
  const syncedAt = new Date().toISOString();
  let count = 0;

  for (const page of data.results || []) {
    const props = page.properties || {};
    const title = richTextToPlain(props.Title?.title);
    const slug = richTextToPlain(props.Slug?.rich_text) || page.id.replace(/-/g, '');
    if (!title || !slug) continue;

    const blocksResp = await fetch(
      `https://api.notion.com/v1/blocks/${page.id}/children?page_size=100`,
      { headers }
    );
    const blocksJson = blocksResp.ok ? await blocksResp.json() : { results: [] };
    const contentMd = notionBlocksToMd(blocksJson.results);

    const tags = (props.Tags?.multi_select || []).map((t) => t.name);
    await env.DB.prepare(`
      INSERT INTO posts (
        slug, notion_page_id, notion_url, issue, title, excerpt, season, category,
        status, featured, published_date, read_minutes, cover_image, author, tags_json, content_md, synced_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(slug) DO UPDATE SET
        notion_page_id=excluded.notion_page_id,
        notion_url=excluded.notion_url,
        issue=excluded.issue,
        title=excluded.title,
        excerpt=excluded.excerpt,
        season=excluded.season,
        category=excluded.category,
        status=excluded.status,
        featured=excluded.featured,
        published_date=excluded.published_date,
        read_minutes=excluded.read_minutes,
        cover_image=excluded.cover_image,
        author=excluded.author,
        tags_json=excluded.tags_json,
        content_md=excluded.content_md,
        synced_at=excluded.synced_at
    `).bind(
      slug,
      page.id,
      page.url || '',
      richTextToPlain(props.Issue?.rich_text) || 'No. 01',
      title,
      richTextToPlain(props.Excerpt?.rich_text) || '',
      props.Season?.select?.name || 'Spring',
      props.Category?.select?.name || 'Editorial',
      props.Status?.status?.name || 'Published',
      props.Featured?.checkbox ? 1 : 0,
      props.Published?.date?.start || syncedAt.slice(0, 10),
      Number(props['Read Minutes']?.number || 5),
      props['Cover Image']?.url || '/media/haizhuai-cover-liquid.jpg',
      richTextToPlain(props.Author?.rich_text) || 'HaizhuAI',
      JSON.stringify(tags),
      contentMd,
      syncedAt
    ).run();
    count += 1;
  }

  await env.DB.prepare(
    `INSERT INTO sync_log (source, post_count, notion_database_url, synced_at) VALUES (?, ?, ?, ?)`
  ).bind('notion-rest-api', count, env.NOTION_DATABASE_URL || '', syncedAt).run();

  console.log(JSON.stringify({ event: 'notion_sync', count, syncedAt }));
  return jsonResponse({ ok: true, syncedCount: count, syncedAt }, 200, { 'Cache-Control': 'no-store' });
}

async function handleRss(env) {
  const siteUrl = (env.SITE_URL || 'https://floral-express.1569757091.workers.dev').replace(/\/+$/, '');
  const { results } = await env.DB.prepare(
    `SELECT slug, title, excerpt, season, category, published_date, author FROM posts WHERE status = 'Published' ORDER BY published_date DESC LIMIT 25`
  ).all();
  const items = (results || []).map((p) => `
    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${siteUrl}/journal/${encodeURIComponent(p.slug)}</link>
      <guid isPermaLink="true">${siteUrl}/journal/${encodeURIComponent(p.slug)}</guid>
      <pubDate>${new Date(`${p.published_date}T08:00:00Z`).toUTCString()}</pubDate>
      <category>${escapeXml(p.category)}</category>
      <description>${escapeXml(p.excerpt)}</description>
    </item>`).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(env.SITE_TITLE || 'HaizhuAI · AI Journal & Liquid Glass Studio')}</title>
    <link>${siteUrl}</link>
    <description>Minimalist editorial journal synced from Notion and hosted on Cloudflare Workers.</description>
    <language>zh-CN</language>${items}
  </channel>
</rss>`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600',
      ...SECURITY_HEADERS,
    },
  });
}

async function handleSitemap(env) {
  const siteUrl = (env.SITE_URL || 'https://floral-express.1569757091.workers.dev').replace(/\/+$/, '');
  const { results } = await env.DB.prepare(
    `SELECT slug, published_date FROM posts WHERE status = 'Published' ORDER BY published_date DESC`
  ).all();
  const urls = [
    `<url><loc>${siteUrl}/</loc><priority>1.0</priority></url>`,
    ...(results || []).map(
      (p) => `<url><loc>${siteUrl}/journal/${encodeURIComponent(p.slug)}</loc><lastmod>${escapeXml(p.published_date)}</lastmod><priority>0.8</priority></url>`
    ),
  ].join('\n  ');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${urls}
</urlset>`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600',
      ...SECURITY_HEADERS,
    },
  });
}

async function serveSpa(request, env, url) {
  const indexReq = new Request(new URL('/index.html', url.origin).toString(), { method: 'GET' });
  const assetResp = await env.ASSETS.fetch(indexReq);
  if (!assetResp.ok) {
    return new Response('Index asset missing', { status: 500 });
  }
  let html = await assetResp.text();
  const siteUrl = (env.SITE_URL || url.origin).replace(/\/+$/, '');
  const match = url.pathname.match(/^\/journal\/([^/]+)\/?$/);

  if (match && env.DB) {
    let slug = decodeURIComponent(match[1]);
    if (slug === 'ai-office-is-now-live-floral-express' || slug === 'haizhuai-is-now-live-floral-express') {
      slug = 'haizhuai-ios-liquid-glass-redesign';
    }
    const row = await env.DB.prepare(
      `SELECT title, excerpt, cover_image FROM posts WHERE slug = ? AND status = 'Published' LIMIT 1`
    ).bind(slug).first();
    if (row) {
      const fullTitle = `${row.title} | HaizhuAI`;
      const imgUrl = row.cover_image?.startsWith('http')
        ? row.cover_image
        : `${siteUrl}${row.cover_image || '/media/haizhuai-cover-liquid.jpg'}`;
      html = html
        .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtmlAttr(fullTitle)}</title>`)
        .replace(/content="__OG_TITLE__"/g, `content="${escapeHtmlAttr(fullTitle)}"`)
        .replace(/content="__OG_DESC__"/g, `content="${escapeHtmlAttr(row.excerpt)}"`)
        .replace(/content="__OG_IMAGE__"/g, `content="${escapeHtmlAttr(imgUrl)}"`);
    }
  }
  html = html
    .replace(/content="__OG_TITLE__"/g, 'content="HaizhuAI · AI 深度资讯与 iOS 液态玻璃动效站"')
    .replace(/content="__OG_DESC__"/g, 'content="每日追踪前沿大模型、开源 Agent 与工程工作流。纯白与苹果浅灰 iOS Liquid Glass 沉浸式体验，基于 Notion 与 Cloudflare 边缘网络。"')
    .replace(/content="__OG_IMAGE__"/g, `content="${siteUrl}/media/haizhuai-cover-liquid.jpg"`);

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=120, s-maxage=300',
      ...SECURITY_HEADERS,
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    try {
      if (pathname.startsWith('/media/')) {
        return await handleMedia(request, env, pathname);
      }
      if (pathname === '/api/meta' && request.method === 'GET') {
        return await handleApiMeta(env);
      }
      if (pathname === '/api/posts' && request.method === 'GET') {
        return await handleApiPosts(url, env);
      }
      if (pathname.startsWith('/api/posts/') && request.method === 'GET') {
        return await handleApiSinglePost(pathname.slice('/api/posts/'.length), env);
      }
      if (pathname === '/api/notes' && request.method === 'GET') {
        return await handleGetNotes(url, env);
      }
      if (pathname === '/api/notes' && request.method === 'POST') {
        return await handlePostNote(request, env);
      }
      if (pathname === '/api/sync/notion' && request.method === 'POST') {
        return await handleLiveNotionSync(request, env);
      }
      if (pathname === '/rss.xml' && request.method === 'GET') {
        return await handleRss(env);
      }
      if (pathname === '/sitemap.xml' && request.method === 'GET') {
        return await handleSitemap(env);
      }

      // Static files from public/ via Workers Assets binding
      if (pathname !== '/' && pathname.includes('.') && env.ASSETS) {
        const asset = await env.ASSETS.fetch(request);
        if (asset.status !== 404) {
          const headers = new Headers(asset.headers);
          for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
          return new Response(asset.body, { status: asset.status, headers });
        }
      }

      if (request.method === 'GET' || request.method === 'HEAD') {
        return await serveSpa(request, env, url);
      }
      return jsonResponse({ error: 'Method not allowed' }, 405);
    } catch (err) {
      console.error(JSON.stringify({ event: 'worker_error', path: pathname, message: err?.message || String(err) }));
      return jsonResponse({ error: 'Internal server error' }, 500);
    }
  },
};
