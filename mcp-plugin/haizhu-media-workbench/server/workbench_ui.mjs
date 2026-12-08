#!/usr/bin/env node
/**
 * Haizhu Media Workbench — Human-Only Local Studio UI Server (127.0.0.1 only)
 * Security invariant: GET endpoints NEVER return raw API keys or upstream base URLs.
 * POST/PATCH endpoints are write-only for secrets and persist immediately into the DPAPI vault.
 */

import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  generateImage,
  generateVideo,
  healthCheckProfiles,
  listModelsForProfiles,
} from './providers.mjs';
import {
  getEncryptionLabel,
  getPublicProfiles,
  loadVaultRaw,
  readHistory,
  redactText,
  saveVaultRaw,
} from './vault.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.HAIZHU_WORKBENCH_PORT || 47891);
const HOST = '127.0.0.1';
const HTML_PATH = path.join(__dirname, 'workbench.html');
const DEFAULT_OUT_DIR = path.join(os.homedir(), 'Pictures', 'HaizhuMediaWorkbench');

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function readBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text.trim()) return resolve({});
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function isAllowedMediaFile(filePath) {
  const history = readHistory(100);
  const target = path.resolve(filePath);
  return history.some((h) => h.outputPath && path.resolve(h.outputPath) === target);
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    const pathname = reqUrl.pathname;

    if (req.method === 'GET' && pathname === '/') {
      const html = fs.readFileSync(HTML_PATH, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(html);
      return;
    }

    if (req.method === 'GET' && pathname === '/api/profiles') {
      sendJson(res, 200, {
        encryption: getEncryptionLabel(),
        secretPolicy: 'write-only',
        profiles: getPublicProfiles(),
      });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, {
        encryption: getEncryptionLabel(),
        checkedAt: new Date().toISOString(),
        profiles: await healthCheckProfiles(),
      });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/models') {
      const profile = reqUrl.searchParams.get('profile') || '';
      sendJson(res, 200, {
        results: await listModelsForProfiles(profile),
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/profiles') {
      const body = await readBody(req);
      const id = String(body.id || '').trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(id)) {
        sendJson(res, 400, { error: 'Alias must be 2-40 lowercase letters, digits, hyphens, or underscores.' });
        return;
      }
      const vault = loadVaultRaw();
      const prev = vault.profiles[id] || {};
      const nextBaseUrl = body.baseUrl ? String(body.baseUrl).trim().replace(/\/+$/, '') : prev.baseUrl;
      const nextApiKey = body.apiKey ? String(body.apiKey).trim() : prev.apiKey;
      if (!nextBaseUrl || !nextApiKey) {
        sendJson(res, 400, { error: 'Both Base URL and API Key are required when creating a new profile.' });
        return;
      }
      const caps = Array.isArray(body.capabilities)
        ? body.capabilities.map((c) => String(c).trim().toLowerCase()).filter(Boolean)
        : prev.capabilities || ['image'];
      vault.profiles[id] = {
        id,
        label: String(body.label || prev.label || id).trim(),
        capabilities: caps.length ? caps : ['image'],
        defaultModel: String(body.defaultModel ?? prev.defaultModel ?? '').trim(),
        priority: Number.isFinite(Number(body.priority)) ? Number(body.priority) : prev.priority || 10,
        enabled: typeof body.enabled === 'boolean' ? body.enabled : prev.enabled !== false,
        baseUrl: nextBaseUrl,
        apiKey: nextApiKey,
        updatedAt: new Date().toISOString(),
      };
      saveVaultRaw(vault);
      sendJson(res, 200, { ok: true, profiles: getPublicProfiles(vault) });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/profiles/toggle') {
      const body = await readBody(req);
      const id = String(body.id || '').trim();
      const vault = loadVaultRaw();
      if (!vault.profiles[id]) {
        sendJson(res, 404, { error: 'Profile not found.' });
        return;
      }
      vault.profiles[id].enabled = Boolean(body.enabled);
      vault.profiles[id].updatedAt = new Date().toISOString();
      saveVaultRaw(vault);
      sendJson(res, 200, { ok: true, profiles: getPublicProfiles(vault) });
      return;
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/profiles/')) {
      const id = decodeURIComponent(pathname.slice('/api/profiles/'.length));
      const vault = loadVaultRaw();
      if (!vault.profiles[id]) {
        sendJson(res, 404, { error: 'Profile not found.' });
        return;
      }
      delete vault.profiles[id];
      saveVaultRaw(vault);
      sendJson(res, 200, { ok: true, profiles: getPublicProfiles(vault) });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/history') {
      const limit = Number(reqUrl.searchParams.get('limit') || 30);
      const entries = readHistory(limit).map((e) => ({
        ...e,
        exists: Boolean(e.outputPath && fs.existsSync(e.outputPath)),
      }));
      sendJson(res, 200, { entries });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/media') {
      const target = reqUrl.searchParams.get('path') || '';
      if (!target || !isAllowedMediaFile(target) || !fs.existsSync(target)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(target).toLowerCase();
      const mime =
        ext === '.mp4' ? 'video/mp4' :
        ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' :
        ext === '.webp' ? 'image/webp' : 'image/png';
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'private, max-age=60' });
      fs.createReadStream(target).pipe(res);
      return;
    }

    if (req.method === 'POST' && pathname === '/api/generate') {
      const body = await readBody(req);
      const kind = body.kind === 'video' ? 'video' : 'image';
      const prompt = String(body.prompt || '').trim();
      if (!prompt) {
        sendJson(res, 400, { error: 'Prompt is required.' });
        return;
      }
      fs.mkdirSync(DEFAULT_OUT_DIR, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const ext = kind === 'video' ? '.mp4' : '.png';
      const outPath = body.outputPath ? path.resolve(String(body.outputPath)) : path.join(DEFAULT_OUT_DIR, `${kind}-${stamp}${ext}`);
      const result = kind === 'video'
        ? await generateVideo({
            prompt,
            outputPath: outPath,
            profile: String(body.profile || 'studio-video-a'),
            model: String(body.model || 'veo-3.1-fast'),
            aspectRatio: String(body.aspectRatio || '16:9'),
            wait: true,
          })
        : await generateImage({
            prompt,
            outputPath: outPath,
            profile: String(body.profile || 'auto'),
            model: String(body.model || ''),
            aspectRatio: String(body.aspectRatio || '16:9'),
          });
      sendJson(res, 200, result);
      return;
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    sendJson(res, 500, { error: redactText(err?.message || String(err)) });
  }
});

server.listen(PORT, HOST, () => {
  process.stdout.write(`Haizhu Media Workbench UI listening on http://${HOST}:${PORT}\n`);
});
