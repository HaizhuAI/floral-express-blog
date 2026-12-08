#!/usr/bin/env node
/**
 * Zero-dependency local preview server mirroring Cloudflare Worker API + R2 Range media streaming.
 * Used for local development, Playwright/browser visual verification, and 1080p MP4 reel recording.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const MEDIA_DIR = path.join(ROOT, 'media-stage');
const POSTS_PATH = path.join(ROOT, 'data', 'posts.json');
const PORT = Number(process.env.PORT || 8788);
const HOST = '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

const notes = [
  {
    id: 1,
    message: '欢迎来到 HaizhuAI 2.0。全站已采用纯白 #FFFFFF 与苹果浅灰 #EFEFF4 液态玻璃规范重构，所有文章由 Notion 编排并经 Cloudflare 边缘网络实时送达。',
    post_slug: 'haizhuai-ios-liquid-glass-redesign',
    created_at: '2026-12-09T01:30:00.000Z',
  },
];

function loadData() {
  if (!fs.existsSync(POSTS_PATH)) return { syncedAt: new Date().toISOString(), posts: [] };
  return JSON.parse(fs.readFileSync(POSTS_PATH, 'utf8'));
}

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function serveFileWithRange(req, res, filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const ctype = MIME[ext] || 'application/octet-stream';
  const range = req.headers.range;
  if (range && range.startsWith('bytes=')) {
    const [s, e] = range.slice(6).split('-');
    const start = Number(s || 0);
    const end = e ? Math.min(Number(e), stat.size - 1) : stat.size - 1;
    res.writeHead(206, {
      'Content-Type': ctype,
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, {
    'Content-Type': ctype,
    'Content-Length': String(stat.size),
    'Accept-Ranges': 'bytes',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const { pathname } = url;

  if (pathname.startsWith('/media/')) {
    const rel = decodeURIComponent(pathname.slice('/media/'.length));
    const full = path.resolve(MEDIA_DIR, rel);
    if (!full.startsWith(MEDIA_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    serveFileWithRange(req, res, full);
    return;
  }

  const data = loadData();
  const posts = data.posts || [];

  if (pathname === '/api/meta') {
    sendJson(res, 200, {
      siteTitle: 'HaizhuAI · AI Journal & Liquid Glass Studio',
      notionDatabaseId: '4307683e-a178-81a8-9bc1-f76e0ed422a3',
      notionDatabaseUrl: 'https://app.notion.com/p/4307683ea17881a89bc1f76e0ed422a3',
      githubRepoUrl: 'https://github.com/HaizhuAI/floral-express-blog',
      totalPosts: posts.length,
      totalNotes: notes.length,
      lastSync: { source: 'notion-mcp-sync', post_count: posts.length, synced_at: data.syncedAt },
    });
    return;
  }

  if (pathname === '/api/posts') {
    const season = url.searchParams.get('season') || '';
    const category = url.searchParams.get('category') || '';
    const q = (url.searchParams.get('q') || '').toLowerCase();
    const filtered = posts.filter((p) => {
      if (season && season !== 'All' && p.season !== season) return false;
      if (category && category !== 'All' && p.category !== category) return false;
      if (q && !`${p.title} ${p.excerpt} ${(p.tags || []).join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
    sendJson(res, 200, {
      count: filtered.length,
      posts: filtered.map(({ contentMd, ...rest }) => rest),
    });
    return;
  }

  if (pathname.startsWith('/api/posts/')) {
    let slug = decodeURIComponent(pathname.slice('/api/posts/'.length));
    if (slug === 'ai-office-is-now-live-floral-express' || slug === 'haizhuai-is-now-live-floral-express') slug = 'haizhuai-ios-liquid-glass-redesign';
    const idx = posts.findIndex((p) => p.slug === slug);
    if (idx < 0) return sendJson(res, 404, { error: 'Post not found' });
    sendJson(res, 200, {
      post: posts[idx],
      prev: idx > 0 ? { slug: posts[idx - 1].slug, title: posts[idx - 1].title, issue: posts[idx - 1].issue, season: posts[idx - 1].season } : null,
      next: idx < posts.length - 1 ? { slug: posts[idx + 1].slug, title: posts[idx + 1].title, issue: posts[idx + 1].issue, season: posts[idx + 1].season } : null,
      notes: notes.filter((n) => n.post_slug === slug),
    });
    return;
  }

  if (pathname === '/api/notes' && req.method === 'GET') {
    const slug = url.searchParams.get('slug') || '';
    sendJson(res, 200, { notes: slug ? notes.filter((n) => n.post_slug === slug) : notes });
    return;
  }

  if (pathname === '/api/notes' && req.method === 'POST') {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      try {
        const body = JSON.parse(raw || '{}');
        const msg = String(body.message || '').trim().slice(0, 480);
        if (msg.length < 2) return sendJson(res, 400, { error: 'Note too short.' });
        const item = { id: notes.length + 1, message: msg, post_slug: body.postSlug || null, created_at: new Date().toISOString() };
        notes.unshift(item);
        sendJson(res, 201, { ok: true, note: item });
      } catch {
        sendJson(res, 400, { error: 'Invalid JSON' });
      }
    });
    return;
  }

  if (pathname !== '/' && pathname.includes('.')) {
    const target = path.resolve(PUBLIC_DIR, pathname.replace(/^\/+/, ''));
    if (target.startsWith(PUBLIC_DIR) && fs.existsSync(target) && fs.statSync(target).isFile()) {
      serveFileWithRange(req, res, target);
      return;
    }
  }

  const html = fs
    .readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8')
    .replace(/content="__OG_TITLE__"/g, 'content="HaizhuAI · AI 深度资讯与 iOS 液态玻璃动效站"')
    .replace(/content="__OG_DESC__"/g, 'content="Pure-light Apple iOS Liquid Glass AI newsroom and journal."')
    .replace(/content="__OG_IMAGE__"/g, 'content="/media/haizhuai-cover-liquid.jpg"');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
});

server.listen(PORT, HOST, () => {
  console.log(`Local preview listening on http://${HOST}:${PORT}`);
});
