#!/usr/bin/env node
/**
 * Optional CLI to trigger live Notion -> Cloudflare D1 sync via the deployed Worker.
 * Requires environment variables: WORKER_URL, SYNC_SECRET (never hardcode secrets).
 */

const workerUrl = (process.env.WORKER_URL || 'https://floral-express.1569757091.workers.dev').replace(/\/+$/, '');
const syncSecret = process.env.SYNC_SECRET || '';

if (!syncSecret) {
  console.error('Missing SYNC_SECRET environment variable. Configure via `wrangler secret put SYNC_SECRET`.');
  process.exit(1);
}

const resp = await fetch(`${workerUrl}/api/sync/notion`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${syncSecret}` },
});
const text = await resp.text();
if (!resp.ok) {
  console.error(`Sync failed (HTTP ${resp.status}): ${text}`);
  process.exit(1);
}
console.log(text);
