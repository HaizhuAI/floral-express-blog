-- Cloudflare D1 schema for AI Office / Floral Express Notion-backed journal
CREATE TABLE IF NOT EXISTS posts (
  slug TEXT PRIMARY KEY,
  notion_page_id TEXT,
  notion_url TEXT,
  issue TEXT NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  season TEXT NOT NULL DEFAULT 'Spring',
  category TEXT NOT NULL DEFAULT 'Editorial',
  status TEXT NOT NULL DEFAULT 'Published',
  featured INTEGER NOT NULL DEFAULT 0,
  published_date TEXT NOT NULL,
  read_minutes INTEGER NOT NULL DEFAULT 5,
  cover_image TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL DEFAULT 'HaizhuAI',
  tags_json TEXT NOT NULL DEFAULT '[]',
  content_md TEXT NOT NULL DEFAULT '',
  synced_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_posts_published ON posts(published_date DESC);
CREATE INDEX IF NOT EXISTS idx_posts_season ON posts(season);

CREATE TABLE IF NOT EXISTS reader_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT,
  message TEXT NOT NULL,
  post_slug TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  post_count INTEGER NOT NULL,
  notion_database_url TEXT,
  synced_at TEXT NOT NULL
);
