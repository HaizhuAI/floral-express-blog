#!/usr/bin/env node
/**
 * Haizhu Media Workbench — Zero-Dependency Sanitized MCP Stdio Server
 * Protocol: JSON-RPC 2.0 over newline-delimited stdio (MCP 2024-11-05 / 2025-03-26)
 * Security invariant: Never exposes raw API keys, endpoints, headers, IPs, or signed media URLs.
 */

import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkVideoJob,
  generateImage,
  generateVideo,
  healthCheckProfiles,
  listModelsForProfiles,
} from './providers.mjs';
import {
  getEncryptionLabel,
  getPublicProfiles,
  readHistory,
  redactText,
} from './vault.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKBENCH_PORT = Number(process.env.HAIZHU_WORKBENCH_PORT || 47891);
const SERVER_INFO = {
  name: 'haizhu-media-workbench',
  version: '1.0.0',
};

const TOOLS = [
  {
    name: 'workbench_list_profiles',
    description: 'List configured media studio profile aliases without exposing any API keys, base URLs, or hostnames.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: 'workbench_list_models',
    description: 'Fetch live available image/video model IDs for one studio alias or all enabled aliases. Returns zero credential metadata.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        profile: {
          type: 'string',
          description: 'Optional opaque studio alias (e.g. studio-image-a, studio-image-b, studio-video-a). Omit to query all enabled profiles.',
        },
      },
    },
  },
  {
    name: 'workbench_health_check',
    description: 'Check online status, latency, and available model count across all sealed studio profiles.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: 'workbench_generate_image',
    description: 'Generate an image using a sealed media studio alias (or automatic fallback chain) and save it directly to output_path.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['prompt', 'output_path'],
      properties: {
        prompt: { type: 'string', description: 'Image generation prompt.' },
        output_path: { type: 'string', description: 'Absolute file path where the generated image will be saved.' },
        profile: { type: 'string', description: 'Opaque studio alias or "auto" (default: "auto").', default: 'auto' },
        model: { type: 'string', description: 'Optional model ID (e.g. banana_pro, seedream5.0_pro, gpt_image_2, gpt-image261k).' },
        aspect_ratio: { type: 'string', description: 'Aspect ratio such as 16:9, 4:3, 3:2, 4:5, 1:1, 9:16.', default: '16:9' },
        size: { type: 'string', description: 'Optional explicit pixel dimensions WxH (overrides aspect_ratio if provided).' },
        quality: { type: 'string', description: 'Optional quality hint (e.g. hd, high, 2k).' },
        mode: { type: 'string', enum: ['auto', 'images', 'chat'], default: 'auto' },
        timeout_seconds: { type: 'integer', minimum: 20, maximum: 480, default: 180 },
      },
    },
  },
  {
    name: 'workbench_generate_video',
    description: 'Generate an MP4 video via a sealed video studio alias (text-to-video or optional first-frame image-to-video) and save it to output_path.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['prompt', 'output_path'],
      properties: {
        prompt: { type: 'string', description: 'Video generation prompt describing camera motion, scene, lighting, and transitions.' },
        output_path: { type: 'string', description: 'Absolute .mp4 destination file path.' },
        profile: { type: 'string', description: 'Opaque video studio alias (default: "studio-video-a").', default: 'studio-video-a' },
        model: { type: 'string', description: 'Video model ID (e.g. veo-3.1, veo-3.1-fast, veo-3.1-lite, muse-video, vela-video).', default: 'veo-3.1-fast' },
        aspect_ratio: { type: 'string', enum: ['16:9', '9:16', '1:1'], default: '16:9' },
        image_path: { type: 'string', description: 'Optional local image path to use as reference frame for image-to-video.' },
        wait: { type: 'boolean', description: 'When true, polls until finished or timeout. When false, returns an opaque job_token immediately.', default: true },
        timeout_seconds: { type: 'integer', minimum: 60, maximum: 900, default: 360 },
      },
    },
  },
  {
    name: 'workbench_check_video_job',
    description: 'Poll an asynchronous video generation job using its opaque job_token and download the MP4 when completed.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['job_token'],
      properties: {
        job_token: { type: 'string', description: 'Opaque vjob_* token returned by workbench_generate_video.' },
        output_path: { type: 'string', description: 'Optional override absolute .mp4 path.' },
      },
    },
  },
  {
    name: 'workbench_job_history',
    description: 'Read the latest sanitized image and video generation ledger entries (no credentials or upstream URLs).',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      },
    },
  },
  {
    name: 'workbench_open_ui',
    description: 'Ensure the human-only local Workbench Web UI is listening on 127.0.0.1 so the user can manage write-only API keys, test prompts, and view generated media safely outside chat.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        launch_browser: { type: 'boolean', description: 'If true, opens the default system browser to the local workbench URL.', default: false },
      },
    },
  },
];

function isPortListening(port) {
  return new Promise((resolve) => {
    const sock = net.createConnection({ host: '127.0.0.1', port });
    sock.setTimeout(600);
    sock.once('connect', () => {
      sock.destroy();
      resolve(true);
    });
    sock.once('error', () => resolve(false));
    sock.once('timeout', () => {
      sock.destroy();
      resolve(false);
    });
  });
}

async function ensureWorkbenchUi(launchBrowser = false) {
  const url = `http://127.0.0.1:${WORKBENCH_PORT}`;
  let running = await isPortListening(WORKBENCH_PORT);
  if (!running) {
    const uiScript = path.join(__dirname, 'workbench_ui.mjs');
    const child = spawn(process.execPath, [uiScript], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      env: { ...process.env, HAIZHU_WORKBENCH_PORT: String(WORKBENCH_PORT) },
    });
    child.unref();
    for (let i = 0; i < 15; i += 1) {
      await new Promise((r) => setTimeout(r, 200));
      if (await isPortListening(WORKBENCH_PORT)) {
        running = true;
        break;
      }
    }
  }
  if (launchBrowser && running && process.platform === 'win32') {
    spawn('cmd.exe', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  }
  return {
    ok: running,
    url,
    encryption: getEncryptionLabel(),
    note: 'Localhost-only write-only vault UI. Existing API keys and endpoints are never sent back to the browser or model.',
  };
}

function sendMsg(msg) {
  const line = JSON.stringify(msg) + '\n';
  process.stdout.write(line);
}

function makeToolResult(data, isError = false) {
  const safeText = redactText(JSON.stringify(data, null, 2));
  return {
    isError,
    content: [{ type: 'text', text: safeText }],
  };
}

async function handleToolCall(name, args = {}) {
  switch (name) {
    case 'workbench_list_profiles':
      return makeToolResult({
        encryption: getEncryptionLabel(),
        secretExposurePolicy: 'strict-zero-read',
        profiles: getPublicProfiles(),
      });
    case 'workbench_list_models':
      return makeToolResult({
        results: await listModelsForProfiles(args.profile ? String(args.profile) : ''),
      });
    case 'workbench_health_check':
      return makeToolResult({
        encryption: getEncryptionLabel(),
        checkedAt: new Date().toISOString(),
        profiles: await healthCheckProfiles(),
      });
    case 'workbench_generate_image':
      return makeToolResult(
        await generateImage({
          prompt: args.prompt,
          outputPath: args.output_path,
          profile: args.profile || 'auto',
          model: args.model || '',
          aspectRatio: args.aspect_ratio || '16:9',
          size: args.size || '',
          quality: args.quality || '',
          mode: args.mode || 'auto',
          timeoutSeconds: args.timeout_seconds ?? 180,
        })
      );
    case 'workbench_generate_video':
      return makeToolResult(
        await generateVideo({
          prompt: args.prompt,
          outputPath: args.output_path,
          profile: args.profile || 'studio-video-a',
          model: args.model || 'veo-3.1-fast',
          aspectRatio: args.aspect_ratio || '16:9',
          imagePath: args.image_path || '',
          wait: args.wait !== false,
          timeoutSeconds: args.timeout_seconds ?? 360,
        })
      );
    case 'workbench_check_video_job':
      return makeToolResult(
        await checkVideoJob({
          jobToken: args.job_token,
          outputPath: args.output_path || '',
        })
      );
    case 'workbench_job_history':
      return makeToolResult({
        entries: readHistory(args.limit ?? 20),
      });
    case 'workbench_open_ui': {
      const uiInfo = await ensureWorkbenchUi(Boolean(args.launch_browser));
      return {
        isError: false,
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ok: uiInfo.ok,
                localPort: WORKBENCH_PORT,
                localUrl: `http://127.0.0.1:${WORKBENCH_PORT}`,
                encryption: uiInfo.encryption,
                note: uiInfo.note,
              },
              null,
              2
            ),
          },
        ],
      };
    }
    default:
      return makeToolResult({ error: `Unknown tool: ${name}` }, true);
  }
}

async function handleRequest(req) {
  if (!req || typeof req !== 'object') return;
  const { id, method, params } = req;
  const isNotification = id === undefined || id === null;

  try {
    if (method === 'initialize') {
      const requested = params?.protocolVersion;
      const protocolVersion = typeof requested === 'string' && requested ? requested : '2025-03-26';
      sendMsg({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion,
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER_INFO,
        },
      });
      return;
    }
    if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
      return;
    }
    if (method === 'ping') {
      if (!isNotification) sendMsg({ jsonrpc: '2.0', id, result: {} });
      return;
    }
    if (method === 'tools/list') {
      sendMsg({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
      return;
    }
    if (method === 'tools/call') {
      const result = await handleToolCall(params?.name, params?.arguments || {});
      sendMsg({ jsonrpc: '2.0', id, result });
      return;
    }
    if (!isNotification) {
      sendMsg({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      });
    }
  } catch (err) {
    if (!isNotification) {
      sendMsg({
        jsonrpc: '2.0',
        id,
        result: makeToolResult({ ok: false, error: redactText(err?.message || String(err)) }, true),
      });
    }
  }
}

let buffer = '';
let inFlight = 0;
let stdinEnded = false;

function maybeExit() {
  if (stdinEnded && inFlight === 0) process.exit(0);
}

function dispatchLine(raw) {
  let req;
  try {
    req = JSON.parse(raw);
  } catch {
    sendMsg({
      jsonrpc: '2.0',
      id: null,
      error: { code: -32700, message: 'Parse error' },
    });
    return;
  }
  inFlight += 1;
  Promise.resolve(handleRequest(req)).finally(() => {
    inFlight -= 1;
    maybeExit();
  });
}

process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  while (true) {
    // Tolerate Content-Length framed messages if any legacy client sends them
    const clMatch = buffer.match(/^Content-Length:\s*(\d+)\r?\n\r?\n/i);
    if (clMatch) {
      const len = Number(clMatch[1]);
      const headerLen = clMatch[0].length;
      if (Buffer.byteLength(buffer.slice(headerLen), 'utf8') < len) break;
      const body = buffer.slice(headerLen, headerLen + len);
      buffer = buffer.slice(headerLen + len);
      dispatchLine(body);
      continue;
    }
    const nl = buffer.indexOf('\n');
    if (nl < 0) break;
    const line = buffer.slice(0, nl).trim();
    buffer = buffer.slice(nl + 1);
    if (!line) continue;
    dispatchLine(line);
  }
});

process.stdin.on('end', () => {
  stdinEnded = true;
  maybeExit();
});
process.on('uncaughtException', (err) => {
  process.stderr.write(`[haizhu-media-workbench] ${redactText(err?.message || String(err))}\n`);
});
process.on('unhandledRejection', (err) => {
  process.stderr.write(`[haizhu-media-workbench] ${redactText(err?.message || String(err))}\n`);
});
