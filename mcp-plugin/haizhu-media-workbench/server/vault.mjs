import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HELPER_PS1 = path.resolve(__dirname, '..', 'scripts', 'vault_helper.ps1');

export function getVaultDir() {
  if (process.env.HAIZHU_VAULT_DIR) {
    return path.resolve(process.env.HAIZHU_VAULT_DIR);
  }
  if (process.platform === 'win32') {
    const base = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    return path.join(base, 'HaizhuMediaWorkbench');
  }
  return path.join(os.homedir(), '.config', 'haizhu-media-workbench');
}

function ensureUnixKey(dir) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const keyFile = path.join(dir, 'vault.key');
  if (fs.existsSync(keyFile)) {
    return fs.readFileSync(keyFile);
  }
  const key = crypto.randomBytes(32);
  fs.writeFileSync(keyFile, key, { mode: 0o600 });
  return key;
}

function runPsVault(action, fileName, stdinData = null) {
  const vaultDir = getVaultDir();
  const res = spawnSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      HELPER_PS1,
      '-Action',
      action,
      '-VaultDir',
      vaultDir,
      '-FileName',
      fileName,
    ],
    {
      input: stdinData,
      encoding: 'utf8',
      windowsHide: true,
      env: { ...process.env, HAIZHU_VAULT_INTERNAL: '1' },
      maxBuffer: 8 * 1024 * 1024,
    }
  );
  if (res.status !== 0) {
    throw new Error(`Vault ${action} failed (code ${res.status ?? 'unknown'})`);
  }
  return res.stdout || '';
}

function readEncryptedJson(fileName, fallback) {
  const dir = getVaultDir();
  if (process.platform === 'win32') {
    const raw = runPsVault('unseal', fileName);
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }
  const target = path.join(dir, fileName.replace(/\.dpapi$/, '.enc'));
  if (!fs.existsSync(target)) return fallback;
  const key = ensureUnixKey(dir);
  const blob = fs.readFileSync(target);
  const iv = blob.subarray(0, 12);
  const tag = blob.subarray(12, 28);
  const cipher = blob.subarray(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(cipher), decipher.final()]).toString('utf8');
  return JSON.parse(plain);
}

function writeEncryptedJson(fileName, obj) {
  const dir = getVaultDir();
  const raw = JSON.stringify(obj);
  if (process.platform === 'win32') {
    runPsVault('seal', fileName, raw);
    return;
  }
  const key = ensureUnixKey(dir);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(raw, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  const target = path.join(dir, fileName.replace(/\.dpapi$/, '.enc'));
  fs.writeFileSync(target, Buffer.concat([iv, tag, enc]), { mode: 0o600 });
}

export function loadVaultRaw() {
  const data = readEncryptedJson('vault.dpapi', { version: 1, profiles: {} });
  if (!data || typeof data !== 'object' || !data.profiles) {
    return { version: 1, profiles: {} };
  }
  return data;
}

export function saveVaultRaw(vault) {
  const clean = {
    version: 1,
    updatedAt: new Date().toISOString(),
    profiles: vault.profiles || {},
  };
  writeEncryptedJson('vault.dpapi', clean);
}

export function getPublicProfiles(vault = loadVaultRaw()) {
  const list = Object.values(vault.profiles || {}).map((p) => ({
    id: String(p.id),
    label: String(p.label || p.id),
    capabilities: Array.isArray(p.capabilities) ? p.capabilities.map(String) : ['image'],
    defaultModel: p.defaultModel ? String(p.defaultModel) : '',
    priority: Number.isFinite(p.priority) ? Number(p.priority) : 99,
    enabled: p.enabled !== false,
    credentialStatus: p.apiKey && p.baseUrl ? 'sealed' : 'incomplete',
    keyFingerprint: p.apiKey
      ? `sha256:${crypto.createHash('sha256').update(String(p.apiKey)).digest('hex').slice(0, 8)}`
      : 'unset',
    endpointMask: '[SEALED]',
    updatedAt: p.updatedAt || null,
  }));
  list.sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
  return list;
}

export function collectSensitiveLiterals(vault = null) {
  const literals = new Set();
  try {
    const v = vault || loadVaultRaw();
    for (const p of Object.values(v.profiles || {})) {
      if (p.apiKey && String(p.apiKey).length >= 6) {
        literals.add(String(p.apiKey));
      }
      if (p.baseUrl) {
        const rawUrl = String(p.baseUrl).trim();
        literals.add(rawUrl);
        literals.add(rawUrl.replace(/\/+$/, ''));
        try {
          const parsed = new URL(rawUrl);
          if (parsed.origin) literals.add(parsed.origin);
          if (parsed.host) literals.add(parsed.host);
          if (parsed.hostname) literals.add(parsed.hostname);
        } catch {
          // ignore malformed url
        }
      }
    }
  } catch {
    // ignore vault read error during redaction
  }
  return [...literals].sort((a, b) => b.length - a.length);
}

export function redactText(input, vault = null) {
  let out = String(input ?? '');
  for (const lit of collectSensitiveLiterals(vault)) {
    if (lit && out.includes(lit)) {
      out = out.split(lit).join('[REDACTED]');
    }
  }
  // Pattern-level scrubbing so even unexpected tokens, keys, IPs, or signed URLs never leak
  out = out.replace(/Bearer\s+[A-Za-z0-9._\-+/=]{8,}/gi, 'Bearer [REDACTED]');
  out = out.replace(/\b(?:sk|kw|sgw|ghp|gho|pat|api|ntn|secret)[-_][A-Za-z0-9._\-]{8,}\b/gi, '[REDACTED_KEY]');
  out = out.replace(/https?:\/\/[^\s"'<>)\]]+/gi, '[REDACTED_URL]');
  out = out.replace(/\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{1,5})?\b/g, '[REDACTED_IP]');
  return out;
}

export function saveJobMapping(token, record) {
  const data = readEncryptedJson('jobs.dpapi', { version: 1, jobs: {} });
  data.jobs = data.jobs || {};
  data.jobs[token] = { ...record, updatedAt: new Date().toISOString() };
  // Keep latest 100 opaque jobs
  const keys = Object.keys(data.jobs);
  if (keys.length > 100) {
    keys
      .sort((a, b) => String(data.jobs[a].updatedAt).localeCompare(String(data.jobs[b].updatedAt)))
      .slice(0, keys.length - 100)
      .forEach((k) => delete data.jobs[k]);
  }
  writeEncryptedJson('jobs.dpapi', data);
}

export function loadJobMapping(token) {
  const data = readEncryptedJson('jobs.dpapi', { version: 1, jobs: {} });
  return data.jobs?.[token] || null;
}

export function appendHistory(entry) {
  const dir = getVaultDir();
  fs.mkdirSync(dir, { recursive: true });
  const histPath = path.join(dir, 'history.jsonl');
  const safe = {
    id: entry.id || `run_${crypto.randomBytes(6).toString('hex')}`,
    timestamp: new Date().toISOString(),
    kind: String(entry.kind || 'image'),
    profile: String(entry.profile || 'unknown'),
    model: String(entry.model || 'unknown'),
    status: String(entry.status || 'ok'),
    aspectRatio: entry.aspectRatio ? String(entry.aspectRatio) : null,
    promptExcerpt: redactText(String(entry.prompt || '').slice(0, 180)),
    outputPath: entry.outputPath ? String(entry.outputPath) : null,
    bytes: Number.isFinite(entry.bytes) ? Number(entry.bytes) : 0,
    durationMs: Number.isFinite(entry.durationMs) ? Number(entry.durationMs) : 0,
    error: entry.error ? redactText(String(entry.error).slice(0, 260)) : null,
  };
  fs.appendFileSync(histPath, JSON.stringify(safe) + '\n', { encoding: 'utf8' });
  return safe;
}

export function readHistory(limit = 20) {
  const histPath = path.join(getVaultDir(), 'history.jsonl');
  if (!fs.existsSync(histPath)) return [];
  const lines = fs
    .readFileSync(histPath, 'utf8')
    .split(/\r?\n/)
    .filter(Boolean);
  const clamped = Math.max(1, Math.min(100, Number(limit) || 20));
  return lines
    .slice(-clamped)
    .reverse()
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export function getEncryptionLabel() {
  return process.platform === 'win32'
    ? 'Windows DPAPI (CurrentUser + 256-bit entropy)'
    : 'AES-256-GCM (0600 user key)';
}
