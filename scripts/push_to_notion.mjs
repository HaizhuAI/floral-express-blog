#!/usr/bin/env node
/**
 * Exports `data/notion-import.csv` matching the exact 13 columns of `AI Office Journal · HaizhuAI Blog DB`
 * (`collection://4307683e-a178-81b4-9fcd-000bc1f7334e`) for instant Notion "Merge with CSV" import.
 *
 * When NOTION_TOKEN is supplied in the environment, also pushes all 10 full-Markdown articles
 * directly into the Notion database via the official Notion REST API.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const POSTS_FILE = path.join(ROOT, 'data', 'posts.json');
const CSV_FILE = path.join(ROOT, 'data', 'notion-import.csv');
const SITE_URL = (process.env.SITE_URL || 'https://floral-express.1569757091.workers.dev').replace(/\/+$/, '');
const DATABASE_ID = process.env.NOTION_DATABASE_ID || '4307683e-a178-81a8-9bc1-f76e0ed422a3';

function csvCell(v) {
  const s = String(v ?? '');
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function exportCsv(posts) {
  const headers = [
    'Title', 'Slug', 'Issue', 'Excerpt', 'Season', 'Category',
    'Status', 'Featured', 'Published', 'Read Minutes', 'Cover Image', 'Author', 'Tags',
  ];
  const rows = posts.map((p) => [
    p.title,
    p.slug,
    p.issue,
    p.excerpt,
    p.season,
    p.category,
    p.status || 'Published',
    p.featured ? 'Yes' : 'No',
    p.publishedDate,
    p.readMinutes,
    p.coverImage?.startsWith('http') ? p.coverImage : `${SITE_URL}${p.coverImage || '/media/poster-spring.jpg'}`,
    p.author || 'HaizhuAI',
    (p.tags || []).join(', '),
  ]);
  const lines = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))];
  fs.writeFileSync(CSV_FILE, '\uFEFF' + lines.join('\r\n') + '\r\n', 'utf8');
  console.log(`Exported ${rows.length} rows to ${CSV_FILE}`);
}

function mdToNotionBlocks(md) {
  const blocks = [];
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length && blocks.length < 95; i += 1) {
    const t = lines[i].trim();
    if (!t) continue;
    if (t.startsWith('```')) {
      const lang = t.slice(3).trim() || 'plain text';
      const buf = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i += 1;
      }
      blocks.push({
        object: 'block',
        type: 'code',
        code: { language: 'plain text', rich_text: [{ type: 'text', text: { content: buf.join('\n').slice(0, 1900) } }] },
      });
      continue;
    }
    if (t === '---') {
      blocks.push({ object: 'block', type: 'divider', divider: {} });
    } else if (t.startsWith('### ')) {
      blocks.push({ object: 'block', type: 'heading_3', heading_3: { rich_text: [{ type: 'text', text: { content: t.slice(4).slice(0, 1900) } }] } });
    } else if (t.startsWith('## ')) {
      blocks.push({ object: 'block', type: 'heading_2', heading_2: { rich_text: [{ type: 'text', text: { content: t.slice(3).slice(0, 1900) } }] } });
    } else if (t.startsWith('> ')) {
      blocks.push({ object: 'block', type: 'quote', quote: { rich_text: [{ type: 'text', text: { content: t.slice(2).slice(0, 1900) } }] } });
    } else if (/^[-*+]\s+/.test(t)) {
      blocks.push({ object: 'block', type: 'bulleted_list_item', bulleted_list_item: { rich_text: [{ type: 'text', text: { content: t.replace(/^[-*+]\s+/, '').slice(0, 1900) } }] } });
    } else if (/^\d+\.\s+/.test(t)) {
      blocks.push({ object: 'block', type: 'numbered_list_item', numbered_list_item: { rich_text: [{ type: 'text', text: { content: t.replace(/^\d+\.\s+/, '').slice(0, 1900) } }] } });
    } else if (/^!\[[^\]]*\]\(([^)]+)\)$/.test(t)) {
      const m = t.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      const url = m[2].startsWith('http') ? m[2] : `${SITE_URL}${m[2]}`;
      blocks.push({ object: 'block', type: 'image', image: { type: 'external', external: { url } } });
    } else {
      blocks.push({ object: 'block', type: 'paragraph', paragraph: { rich_text: [{ type: 'text', text: { content: t.slice(0, 1900) } }] } });
    }
  }
  return blocks;
}

async function pushToNotionApi(posts, token) {
  const headers = {
    Authorization: `Bearer ${token}`,
    'Notion-Version': '2022-06-28',
    'Content-Type': 'application/json',
  };
  for (const p of posts) {
    const coverUrl = p.coverImage?.startsWith('http') ? p.coverImage : `${SITE_URL}${p.coverImage || '/media/poster-spring.jpg'}`;
    const body = {
      parent: { database_id: DATABASE_ID },
      cover: { type: 'external', external: { url: coverUrl } },
      properties: {
        Title: { title: [{ text: { content: p.title } }] },
        Slug: { rich_text: [{ text: { content: p.slug } }] },
        Issue: { rich_text: [{ text: { content: p.issue } }] },
        Excerpt: { rich_text: [{ text: { content: p.excerpt } }] },
        Season: { select: { name: p.season } },
        Category: { select: { name: p.category } },
        Status: { status: { name: p.status || 'Published' } },
        Featured: { checkbox: Boolean(p.featured) },
        Published: { date: { start: p.publishedDate } },
        'Read Minutes': { number: Number(p.readMinutes || 5) },
        'Cover Image': { url: coverUrl },
        Author: { rich_text: [{ text: { content: p.author || 'HaizhuAI' } }] },
        Tags: { multi_select: (p.tags || []).map((name) => ({ name })) },
      },
      children: mdToNotionBlocks(p.contentMd),
    };
    const resp = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    if (!resp.ok) {
      throw new Error(`Failed creating '${p.slug}' (HTTP ${resp.status})`);
    }
    const created = await resp.json();
    console.log(`PUSHED ${p.issue} ${p.slug} -> ${created.url}`);
  }
}

const data = JSON.parse(fs.readFileSync(POSTS_FILE, 'utf8'));
const posts = data.posts || [];
exportCsv(posts);

if (process.env.NOTION_TOKEN) {
  await pushToNotionApi(posts, process.env.NOTION_TOKEN);
}
