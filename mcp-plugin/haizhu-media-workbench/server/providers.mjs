import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  appendHistory,
  getPublicProfiles,
  loadJobMapping,
  loadVaultRaw,
  redactText,
  saveJobMapping,
} from './vault.mjs';

const UA = 'HaizhuMediaWorkbench/1.0';

function detectExt(buf, fallback = '.png') {
  if (!buf || buf.length < 12) return fallback;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return '.png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return '.webp';
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') return '.mp4';
  return fallback;
}

function readImageDimensions(buf) {
  if (!buf || buf.length < 24) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) {
        i += 1;
        continue;
      }
      const marker = buf[i + 1];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2 || marker === 0xc3) {
        const h = buf.readUInt16BE(i + 5);
        const w = buf.readUInt16BE(i + 7);
        return `${w}x${h}`;
      }
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
        i += 2;
        continue;
      }
      const segLen = buf.readUInt16BE(i + 2);
      if (segLen < 2) break;
      i += 2 + segLen;
    }
  }
  return null;
}

function classifyModel(modelId) {
  const id = String(modelId).toLowerCase();
  if (/veo|video|sora|kling|runway|luma|minimax|muse-video|vela-video|vids|wan|seedance/.test(id)) {
    return 'video';
  }
  if (/swap|remover|nsfw|restore|hairstyle|try-on|age-trans|expression|redesign|many-faces/.test(id)) {
    return 'edit';
  }
  return 'image';
}

async function fetchJson(url, apiKey, payload = null, timeoutMs = 180000, vault = null) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers = {
      Authorization: `Bearer ${apiKey}`,
      'User-Agent': UA,
    };
    const opts = { method: payload === null ? 'GET' : 'POST', headers, signal: controller.signal };
    if (payload !== null) {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(payload);
    }
    const resp = await fetch(url, opts);
    const text = await resp.text();
    if (!resp.ok) {
      throw new Error(`Upstream HTTP ${resp.status}: ${redactText(text.slice(0, 320), vault)}`);
    }
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`Upstream returned non-JSON response (HTTP ${resp.status})`);
    }
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s`);
    }
    throw new Error(redactText(err?.message || String(err), vault));
  } finally {
    clearTimeout(timer);
  }
}

async function downloadBytes(url, timeoutMs = 180000, vault = null, apiKey = null) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers = { 'User-Agent': UA };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const resp = await fetch(url, { headers, signal: controller.signal });
    if (!resp.ok) {
      throw new Error(`Media download failed (HTTP ${resp.status})`);
    }
    const ab = await resp.arrayBuffer();
    const contentType = resp.headers.get('content-type') || '';
    return { buf: Buffer.from(ab), contentType };
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(`Media download timed out after ${Math.round(timeoutMs / 1000)}s`);
    }
    throw new Error(redactText(err?.message || String(err), vault));
  } finally {
    clearTimeout(timer);
  }
}

function decodeDataUri(uri) {
  const idx = uri.indexOf(',');
  const b64 = idx >= 0 ? uri.slice(idx + 1) : uri;
  return Buffer.from(b64.replace(/\s+/g, ''), 'base64');
}

async function extractMedia(resp, vault) {
  // 1. Standard OpenAI images response
  if (Array.isArray(resp?.data) && resp.data.length > 0) {
    const first = resp.data[0];
    if (first?.b64_json) {
      const buf = decodeDataUri(String(first.b64_json));
      return { buf, ext: detectExt(buf) };
    }
    if (first?.url) {
      const u = String(first.url);
      if (u.startsWith('data:')) {
        const buf = decodeDataUri(u);
        return { buf, ext: detectExt(buf) };
      }
      const { buf } = await downloadBytes(u, 180000, vault);
      return { buf, ext: detectExt(buf) };
    }
  }
  // 2. Direct url field
  if (typeof resp?.url === 'string' && resp.url.startsWith('http')) {
    const { buf } = await downloadBytes(resp.url, 180000, vault);
    return { buf, ext: detectExt(buf) };
  }
  // 3. Chat completions multimodal formats
  if (Array.isArray(resp?.choices) && resp.choices.length > 0) {
    const msg = resp.choices[0]?.message || {};
    if (Array.isArray(msg.images) && msg.images.length > 0) {
      const u = msg.images[0]?.image_url?.url;
      if (typeof u === 'string') {
        const buf = u.startsWith('data:') ? decodeDataUri(u) : (await downloadBytes(u, 180000, vault)).buf;
        return { buf, ext: detectExt(buf) };
      }
    }
    const content = msg.content;
    let text = '';
    if (Array.isArray(content)) {
      for (const part of content) {
        if (part?.type === 'image_url' && part.image_url?.url) {
          const u = String(part.image_url.url);
          const buf = u.startsWith('data:') ? decodeDataUri(u) : (await downloadBytes(u, 180000, vault)).buf;
          return { buf, ext: detectExt(buf) };
        }
        if (part?.inline_data?.data) {
          const buf = Buffer.from(String(part.inline_data.data), 'base64');
          return { buf, ext: detectExt(buf) };
        }
        if (typeof part?.text === 'string') text += `\n${part.text}`;
      }
    } else {
      text = String(content || '');
    }
    const mData = text.match(/data:(?:image|video)\/[a-zA-Z0-9.+-]+;base64,([A-Za-z0-9+/=\s]+)/);
    if (mData) {
      const buf = Buffer.from(mData[1].replace(/\s+/g, ''), 'base64');
      return { buf, ext: detectExt(buf) };
    }
    const mMd = text.match(/!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/);
    if (mMd) {
      const { buf } = await downloadBytes(mMd[1], 180000, vault);
      return { buf, ext: detectExt(buf) };
    }
    const mUrl = text.match(/(https?:\/\/[^\s"'<>)]+\.(?:png|jpg|jpeg|webp|mp4)(?:\?[^\s"'<>)]*)?)/i);
    if (mUrl) {
      const { buf } = await downloadBytes(mUrl[1], 180000, vault);
      return { buf, ext: detectExt(buf) };
    }
    const mAny = text.match(/(https?:\/\/[^\s"'<>)]+)/);
    if (mAny) {
      const { buf, contentType } = await downloadBytes(mAny[1], 180000, vault);
      if (contentType.includes('image') || contentType.includes('video') || detectExt(buf, '') !== '') {
        return { buf, ext: detectExt(buf) };
      }
    }
  }
  throw new Error(`Could not extract media payload from response keys=[${Object.keys(resp || {}).join(', ')}]`);
}

function resolveProfile(vault, alias) {
  const p = vault.profiles?.[alias];
  if (!p) throw new Error(`Unknown profile alias '${alias}'. Call workbench_list_profiles first.`);
  if (p.enabled === false) throw new Error(`Profile '${alias}' is disabled in the workbench.`);
  if (!p.baseUrl || !p.apiKey) throw new Error(`Profile '${alias}' credentials are incomplete.`);
  return p;
}

export async function listModelsForProfiles(profileAlias = '') {
  const vault = loadVaultRaw();
  const targets = profileAlias
    ? [resolveProfile(vault, profileAlias)]
    : Object.values(vault.profiles || {}).filter((p) => p.enabled !== false && p.baseUrl && p.apiKey);

  const results = [];
  for (const p of targets) {
    const start = Date.now();
    try {
      const base = String(p.baseUrl).replace(/\/+$/, '');
      const data = await fetchJson(`${base}/models`, p.apiKey, null, 20000, vault);
      const rawItems = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
      const models = rawItems.map((item) => {
        const id = typeof item === 'object' && item !== null ? String(item.id || '') : String(item);
        return { id, kind: classifyModel(id) };
      }).filter((m) => m.id);
      results.push({
        profile: p.id,
        label: p.label || p.id,
        status: 'online',
        latencyMs: Date.now() - start,
        count: models.length,
        models,
      });
    } catch (err) {
      results.push({
        profile: p.id,
        label: p.label || p.id,
        status: 'error',
        latencyMs: Date.now() - start,
        error: redactText(err?.message || String(err), vault),
        models: [],
      });
    }
  }
  return results;
}

export async function healthCheckProfiles() {
  const models = await listModelsForProfiles('');
  const publicProfiles = getPublicProfiles();
  return publicProfiles.map((pub) => {
    const hit = models.find((m) => m.profile === pub.id);
    return {
      ...pub,
      status: pub.enabled ? hit?.status || 'offline' : 'disabled',
      latencyMs: hit?.latencyMs ?? null,
      modelCount: hit?.count ?? 0,
      error: hit?.error || null,
    };
  });
}

async function callImagesEndpoint(prof, model, prompt, aspectOrSize, quality, timeoutMs, vault) {
  const base = String(prof.baseUrl).replace(/\/+$/, '');
  const payload = { model, prompt, n: 1 };
  if (aspectOrSize) {
    if (aspectOrSize.includes(':')) {
      const ml = model.toLowerCase();
      if (ml.includes('seedream')) {
        const ratioMap = {
          '16:9': '2560x1440',
          '4:3': '2048x1536',
          '3:2': '2160x1440',
          '4:5': '1728x2160',
          '1:1': '2048x2048',
          '9:16': '1440x2560',
        };
        payload.size = ratioMap[aspectOrSize] || '2560x1440';
        payload.aspect_ratio = aspectOrSize;
      } else if (ml.includes('gpt')) {
        const gptMap = {
          '16:9': '1536x1024',
          '3:2': '1536x1024',
          '1:1': '1024x1024',
          '9:16': '1024x1536',
          '4:5': '1024x1536',
        };
        payload.size = gptMap[aspectOrSize] || '1536x1024';
      } else {
        payload.aspect_ratio = aspectOrSize;
      }
    } else {
      payload.size = aspectOrSize;
    }
  }
  if (quality) payload.quality = quality;
  const resp = await fetchJson(`${base}/images/generations`, prof.apiKey, payload, timeoutMs, vault);
  return extractMedia(resp, vault);
}

async function callChatEndpoint(prof, model, prompt, aspectOrSize, timeoutMs, vault) {
  const base = String(prof.baseUrl).replace(/\/+$/, '');
  const fullPrompt = aspectOrSize && !prompt.includes(aspectOrSize)
    ? `${prompt}\n\nAspect ratio / size requirement: ${aspectOrSize}`
    : prompt;
  const payload = {
    model,
    messages: [{ role: 'user', content: fullPrompt }],
    stream: false,
  };
  const resp = await fetchJson(`${base}/chat/completions`, prof.apiKey, payload, timeoutMs, vault);
  return extractMedia(resp, vault);
}

export async function generateImage({
  prompt,
  outputPath,
  profile = 'auto',
  model = '',
  aspectRatio = '16:9',
  size = '',
  quality = '',
  mode = 'auto',
  timeoutSeconds = 180,
}) {
  if (!prompt || !String(prompt).trim()) throw new Error('prompt is required');
  if (!outputPath || !String(outputPath).trim()) throw new Error('output_path is required');

  const vault = loadVaultRaw();
  const absOut = path.resolve(String(outputPath));
  fs.mkdirSync(path.dirname(absOut), { recursive: true });
  const targetSize = size || aspectRatio || '16:9';
  const timeoutMs = Math.max(20, Math.min(480, Number(timeoutSeconds) || 180)) * 1000;

  let chain = [];
  if (profile === 'auto') {
    if (model) {
      for (const alias of ['studio-image-a', 'studio-video-a', 'studio-image-b']) {
        if (vault.profiles?.[alias]?.enabled !== false && vault.profiles?.[alias]) {
          chain.push([alias, model]);
        }
      }
    } else {
      const preferred = [
        ['studio-image-a', 'banana_pro'],
        ['studio-image-a', 'seedream5.0_pro'],
        ['studio-image-a', 'gpt_image_2'],
        ['studio-video-a', 'nano-banana-pro'],
        ['studio-video-a', 'gpt-image-2'],
        ['studio-image-b', 'gpt-image261k'],
      ];
      chain = preferred.filter(([a]) => vault.profiles?.[a]?.enabled !== false && vault.profiles?.[a]);
    }
  } else {
    const prof = resolveProfile(vault, profile);
    chain = [[profile, model || prof.defaultModel || 'banana_pro']];
  }

  if (chain.length === 0) {
    throw new Error('No enabled image profiles available in the sealed vault.');
  }

  const start = Date.now();
  const failures = [];
  const modes = mode === 'auto' ? ['images', 'chat'] : [mode];

  for (const [alias, mid] of chain) {
    const prof = vault.profiles[alias];
    for (const m of modes) {
      try {
        const { buf, ext } = m === 'images'
          ? await callImagesEndpoint(prof, mid, prompt, targetSize, quality, timeoutMs, vault)
          : await callChatEndpoint(prof, mid, prompt, targetSize, timeoutMs, vault);
        fs.writeFileSync(absOut, buf);
        const durationMs = Date.now() - start;
        const dims = readImageDimensions(buf);
        const entry = appendHistory({
          kind: 'image',
          profile: alias,
          model: mid,
          status: 'ok',
          aspectRatio: targetSize,
          prompt,
          outputPath: absOut,
          bytes: buf.length,
          durationMs,
        });
        return {
          ok: true,
          runId: entry.id,
          profile: alias,
          model: mid,
          mode: m,
          detectedFormat: ext,
          dimensions: dims || 'unknown',
          bytes: buf.length,
          savedPath: absOut,
          durationMs,
        };
      } catch (err) {
        failures.push(`[${alias}/${mid}/${m}] ${redactText(err?.message || String(err), vault)}`);
      }
    }
  }

  const combined = failures.slice(0, 4).join(' | ');
  appendHistory({
    kind: 'image',
    profile,
    model: model || 'auto',
    status: 'failed',
    aspectRatio: targetSize,
    prompt,
    outputPath: absOut,
    durationMs: Date.now() - start,
    error: combined,
  });
  throw new Error(`Image generation failed: ${combined}`);
}

function buildReferenceDataUri(imagePath) {
  const abs = path.resolve(imagePath);
  if (!fs.existsSync(abs)) throw new Error(`Reference image not found: ${abs}`);
  const buf = fs.readFileSync(abs);
  const ext = detectExt(buf, '.png');
  const mime = ext === '.jpg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

async function pollSingleVideo(prof, upstreamJobId, vault) {
  const base = String(prof.baseUrl).replace(/\/+$/, '');
  const st = await fetchJson(`${base}/videos/${encodeURIComponent(upstreamJobId)}`, prof.apiKey, null, 30000, vault);
  const rawStatus = String(st?.status || st?.state || 'processing').toLowerCase();
  const progress = st?.progress ?? null;
  if (['completed', 'succeeded', 'done', 'success', 'ready'].includes(rawStatus)) {
    let vurl = st?.url || st?.video_url || st?.output?.url || st?.output?.video_url || null;
    if (!vurl && Array.isArray(st?.data) && st.data[0]?.url) vurl = st.data[0].url;
    if (!vurl && Array.isArray(st?.outputs) && st.outputs[0]?.url) vurl = st.outputs[0].url;
    if (!vurl) {
      // Some OpenAI video gateways serve binary at /videos/{id}/content
      vurl = `${base}/videos/${encodeURIComponent(upstreamJobId)}/content`;
    }
    return { done: true, failed: false, status: 'completed', progress: 100, vurl };
  }
  if (['failed', 'error', 'cancelled', 'canceled'].includes(rawStatus)) {
    const errMsg = redactText(JSON.stringify(st?.error || st?.message || rawStatus).slice(0, 260), vault);
    return { done: true, failed: true, status: 'failed', error: errMsg };
  }
  return { done: false, failed: false, status: rawStatus, progress };
}

export async function generateVideo({
  prompt,
  outputPath,
  profile = 'studio-video-a',
  model = 'veo-3.1-fast',
  aspectRatio = '16:9',
  imagePath = '',
  wait = true,
  timeoutSeconds = 360,
}) {
  if (!prompt || !String(prompt).trim()) throw new Error('prompt is required');
  if (!outputPath || !String(outputPath).trim()) throw new Error('output_path is required');

  const vault = loadVaultRaw();
  const prof = resolveProfile(vault, profile);
  const base = String(prof.baseUrl).replace(/\/+$/, '');
  const ar = ['16:9', '9:16', '1:1'].includes(aspectRatio) ? aspectRatio : '16:9';
  const absOut = path.resolve(String(outputPath));
  fs.mkdirSync(path.dirname(absOut), { recursive: true });

  const payload = { model, aspect_ratio: ar, prompt };
  if (imagePath) {
    payload.image = buildReferenceDataUri(imagePath);
  }

  const start = Date.now();
  const job = await fetchJson(`${base}/videos`, prof.apiKey, payload, 45000, vault);
  const upstreamJobId = job?.id || job?.job_id || job?.task_id;
  if (!upstreamJobId) {
    throw new Error(`Upstream video service did not return a job identifier (keys=[${Object.keys(job || {}).join(', ')}])`);
  }

  const jobToken = `vjob_${crypto.randomBytes(8).toString('hex')}`;
  saveJobMapping(jobToken, {
    profile,
    model,
    aspectRatio: ar,
    upstreamJobId: String(upstreamJobId),
    outputPath: absOut,
    prompt: String(prompt).slice(0, 180),
    createdAt: new Date().toISOString(),
  });

  if (!wait) {
    return {
      ok: true,
      status: 'queued',
      jobToken,
      profile,
      model,
      aspectRatio: ar,
      outputPath: absOut,
      message: 'Video generation job started. Poll with workbench_check_video_job using job_token.',
    };
  }

  const deadline = Date.now() + Math.max(60, Math.min(900, Number(timeoutSeconds) || 360)) * 1000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 6000));
    const check = await pollSingleVideo(prof, String(upstreamJobId), vault);
    if (check.done && !check.failed) {
      const useAuth = check.vurl.startsWith(base) ? prof.apiKey : null;
      const { buf } = await downloadBytes(check.vurl, 240000, vault, useAuth);
      fs.writeFileSync(absOut, buf);
      const durationMs = Date.now() - start;
      const entry = appendHistory({
        kind: 'video',
        profile,
        model,
        status: 'ok',
        aspectRatio: ar,
        prompt,
        outputPath: absOut,
        bytes: buf.length,
        durationMs,
      });
      return {
        ok: true,
        runId: entry.id,
        jobToken,
        status: 'completed',
        profile,
        model,
        aspectRatio: ar,
        detectedFormat: detectExt(buf, '.mp4'),
        bytes: buf.length,
        savedPath: absOut,
        durationMs,
      };
    }
    if (check.failed) {
      appendHistory({
        kind: 'video',
        profile,
        model,
        status: 'failed',
        aspectRatio: ar,
        prompt,
        outputPath: absOut,
        durationMs: Date.now() - start,
        error: check.error,
      });
      throw new Error(`Video job failed: ${check.error}`);
    }
  }

  return {
    ok: true,
    status: 'processing',
    jobToken,
    profile,
    model,
    aspectRatio: ar,
    outputPath: absOut,
    message: `Still processing after ${timeoutSeconds}s. Call workbench_check_video_job with job_token to finish downloading.`,
  };
}

export async function checkVideoJob({ jobToken, outputPath = '' }) {
  if (!jobToken) throw new Error('job_token is required');
  const rec = loadJobMapping(String(jobToken));
  if (!rec) throw new Error(`Unknown job_token '${jobToken}'.`);
  const vault = loadVaultRaw();
  const prof = resolveProfile(vault, rec.profile);
  const base = String(prof.baseUrl).replace(/\/+$/, '');
  const absOut = path.resolve(outputPath || rec.outputPath);

  const check = await pollSingleVideo(prof, rec.upstreamJobId, vault);
  if (check.done && !check.failed) {
    fs.mkdirSync(path.dirname(absOut), { recursive: true });
    const useAuth = check.vurl.startsWith(base) ? prof.apiKey : null;
    const { buf } = await downloadBytes(check.vurl, 240000, vault, useAuth);
    fs.writeFileSync(absOut, buf);
    const entry = appendHistory({
      kind: 'video',
      profile: rec.profile,
      model: rec.model,
      status: 'ok',
      aspectRatio: rec.aspectRatio,
      prompt: rec.prompt,
      outputPath: absOut,
      bytes: buf.length,
      durationMs: Math.max(0, Date.now() - Date.parse(rec.createdAt || new Date().toISOString())),
    });
    return {
      ok: true,
      runId: entry.id,
      jobToken,
      status: 'completed',
      profile: rec.profile,
      model: rec.model,
      bytes: buf.length,
      savedPath: absOut,
    };
  }
  if (check.failed) {
    return {
      ok: false,
      jobToken,
      status: 'failed',
      profile: rec.profile,
      model: rec.model,
      error: check.error,
    };
  }
  return {
    ok: true,
    jobToken,
    status: check.status,
    progress: check.progress,
    profile: rec.profile,
    model: rec.model,
    outputPath: absOut,
  };
}
