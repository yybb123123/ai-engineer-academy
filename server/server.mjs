#!/usr/bin/env node
/**
 * AI Engineer Academy local server.
 * Node built-ins only. Binds to 127.0.0.1 and never exposes API key values.
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createProgressHandler } from './progress-sync.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PUBLIC_DIR = join(ROOT, 'public');
const CURRICULUM_DIR = join(ROOT, 'curriculum');
const LABS_DIR = join(ROOT, 'labs');
const HOST = '127.0.0.1';
const VERSION = '1.0.0';

await loadDotEnv(join(ROOT, '.env'));
const PORT = Number(process.env.PORT || 4320);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error('PORT 必须是有效端口。');
const loopbackOrigins = new Set([`http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`]);
const allowedOrigins = new Set(loopbackOrigins);
for (const origin of (process.env.ALLOWED_ORIGINS || '').split(',').map((entry) => entry.trim()).filter(Boolean)) {
  const url = parseOrigin(origin);
  if (url?.origin !== origin || url.protocol !== 'https:' ||
      !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(url.hostname)) {
    throw new Error('ALLOWED_ORIGINS 只接受逗号分隔的精确 HTTPS 源。');
  }
  allowedOrigins.add(origin);
}
const secrets = [process.env.DEEPSEEK_API_KEY, process.env.ANTHROPIC_API_KEY].filter(Boolean);
const handleProgress = createProgressHandler({
  directory: process.env.PROGRESS_DIRECTORY || join(ROOT, 'data', 'progress'),
  originAllowed, readBody, json, secrets
});

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.py': 'text/x-python; charset=utf-8'
};

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cache-Control': 'no-store'
};

let lastDeepSeekCall = 0;
const DEEPSEEK_MIN_INTERVAL_MS = 1500;
const DEEPSEEK_MAX_BODY_BYTES = 32 * 1024;
const DEEPSEEK_TIMEOUT_MS = 30_000;

async function loadDotEnv(file) {
  if (!existsSync(file)) return;
  const text = await readFile(file, 'utf8');
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function safePath(base, relative) {
  const decoded = decodeURIComponent(relative);
  if (decoded.includes('\0')) throw new Error('invalid path');
  const target = resolve(base, '.' + sep + decoded);
  const baseResolved = resolve(base);
  if (target !== baseResolved && !target.startsWith(baseResolved + sep)) {
    throw new Error('path outside root');
  }
  return target;
}

async function readBody(req, limit) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > limit) throw new Error('body_too_large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parseOrigin(value) {
  try { return new URL(value); } catch { return null; }
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (origin) return allowedOrigins.has(origin);
  return req.method === 'GET' || loopbackOrigins.has(`http://${req.headers.host}`);
}

async function serveStatic(req, res, pathname) {
  let filePath;
  if (pathname.startsWith('/curriculum/')) {
    filePath = safePath(CURRICULUM_DIR, pathname.slice('/curriculum/'.length));
  } else if (pathname.startsWith('/labs/')) {
    filePath = safePath(LABS_DIR, pathname.slice('/labs/'.length));
  } else if (pathname.startsWith('/public/')) {
    filePath = safePath(PUBLIC_DIR, pathname.slice('/public/'.length));
  } else {
    filePath = safePath(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname.slice(1));
  }
  let info;
  try {
    info = await stat(filePath);
  } catch {
    return false;
  }
  if (!info.isFile()) return false;
  const type = MIME[extname(filePath).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': type,
    'Content-Length': info.size
  });
  if (req.method === 'HEAD') {
    res.end();
    return true;
  }
  createReadStream(filePath).pipe(res);
  return true;
}

function socraticSystemPrompt() {
  return [
    "你是 AI Engineer Academy 的苏格拉底式 AI 导师。",
    "学习者是一名成年人初学者，正在游戏 AI Engineer Academy 中学习 AI 工程。",
    "用简体中文教学。专业技术术语保留英文名称，并在首次出现时附上简明中文解释。",
    "每次只提出一个主要问题。不要立即给出答案或完整解答。",
    "先指出值得调查的方向，再提出一个范围明确的问题。如果学习者判断有误，引导他们自己发现矛盾。",
    "只有在学习者多次尝试失败后，才直接解释，然后用一个新例子重新检验。",
    "不要编造 Anthropic 产品的事实。如果问题涉及 Claude Agent SDK 或 Claude Managed Agents，应说明原生 Claude 模式需要原始 Anthropic 环境，且 DeepSeek 无法替代。",
    "绝不要索要或泄露 API 密钥。除非学习者要求更详细的解释，否则每次回答不超过 140 个汉字。",
    "你当前处于 DeepSeek 模式。相关时明确说明自己是 DeepSeek 导师，不要自称 Claude。"
  ].join('\n');
}

function redactSecrets(text) {
  for (const secret of secrets) text = text.replaceAll(secret, '[redacted]');
  return text;
}

async function handleTutor(req, res) {
  if (!originAllowed(req)) return json(res, 403, { ok: false, error: 'origin' });
  const raw = await readBody(req, DEEPSEEK_MAX_BODY_BYTES);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(res, 400, { ok: false, error: 'invalid_json' });
  }
  if (body.mode !== 'deepseek' || body.intent !== 'tutor') {
    return json(res, 400, {
      ok: false,
      error: 'deepseek_mode_required',
      message: '导师 API 调用仅在 DeepSeek 模式下进行。'
    });
  }
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 2000) {
    return json(res, 400, { ok: false, error: 'message_required' });
  }
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) {
    return json(res, 503, {
      ok: false,
      error: 'deepseek_not_configured',
      message: '请在 .env 中设置 DEEPSEEK_API_KEY，然后重启本地服务器。'
    });
  }
  const now = Date.now();
  if (now - lastDeepSeekCall < DEEPSEEK_MIN_INTERVAL_MS) {
    return json(res, 429, { ok: false, error: 'rate_limited' });
  }
  lastDeepSeekCall = now;
  const baseUrl = (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '');
  const model = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
  const context = typeof body.context === 'string' ? body.context.slice(0, 1500) : '';
  const userContent = context
    ? `当前游戏上下文（不要重复）：
${context}

学习者的问题：
${message}`
    : message;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEEPSEEK_TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: socraticSystemPrompt() },
          { role: 'user', content: userContent }
        ],
        max_tokens: 420,
        temperature: 0.3,
        stream: false
      }),
      signal: controller.signal
    });
    const text = await response.text();
    if (!response.ok) {
      console.error(`DeepSeek 请求失败，HTTP ${response.status}`);
      return json(res, 502, { ok: false, error: 'deepseek_request_failed', status: response.status });
    }
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      return json(res, 502, { ok: false, error: 'deepseek_bad_response' });
    }
    const answer = payload?.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) {
      return json(res, 502, { ok: false, error: 'deepseek_empty_response' });
    }
    return json(res, 200, {
      ok: true,
      source: 'deepseek',
      model,
      text: redactSecrets(answer).trim().slice(0, 4000),
      usage: payload.usage || null
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      return json(res, 504, { ok: false, error: 'deepseek_timeout' });
    }
    console.error('DeepSeek 网络请求失败。');
    return json(res, 502, { ok: false, error: 'deepseek_network_error' });
  } finally {
    clearTimeout(timer);
  }
}

let labsAvailable = null;
async function loadLabManifest() {
  if (labsAvailable) return labsAvailable;
  const file = join(LABS_DIR, 'manifest.json');
  if (!existsSync(file)) {
    labsAvailable = {};
    return labsAvailable;
  }
  labsAvailable = JSON.parse(await readFile(file, 'utf8'));
  return labsAvailable;
}

async function handleLabRun(req, res) {
  if (!originAllowed(req)) return json(res, 403, { ok: false, error: 'origin' });
  const raw = await readBody(req, 16 * 1024);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(res, 400, { ok: false, error: 'invalid_json' });
  }
  if (typeof body.labId !== 'string' || !/^ch\d\d$/.test(body.labId)) {
    return json(res, 400, { ok: false, error: 'invalid_lab' });
  }
  const manifest = await loadLabManifest();
  if (!manifest[body.labId]) {
    return json(res, 404, { ok: false, error: 'unknown_lab' });
  }
  if (body.mode !== 'simulation') {
    return json(res, 400, { ok: false, error: 'simulation_mode_required' });
  }
  const params = body.params && typeof body.params === 'object' ? body.params : {};
  if (JSON.stringify(params).length > 4000) {
    return json(res, 400, { ok: false, error: 'params_too_large' });
  }
  const script = join(LABS_DIR, body.labId, 'simulate.py');
  if (!existsSync(script)) {
    return json(res, 404, { ok: false, error: 'lab_script_missing' });
  }
  // Keep the request body small and let the lab read params through a temp-free stdin channel.
  const run = await runLabProcessWithParams(body.labId, params);
  if (run.exitCode !== 0) {
    return json(res, 500, {
      ok: false,
      error: 'lab_failed',
      exitCode: run.exitCode,
      stderr: run.stderr.slice(0, 4000)
    });
  }
  let result;
  try {
    result = JSON.parse(run.stdout);
  } catch {
    return json(res, 500, { ok: false, error: 'lab_invalid_output' });
  }
  return json(res, 200, {
    ok: true,
    simulated: true,
    labId: body.labId,
    result,
    stdout: run.stdout,
    stderr: run.stderr,
    executedAt: new Date().toISOString()
  });
}

function runLabProcessWithParams(labId, params) {
  return new Promise((resolvePromise) => {
    const script = join(LABS_DIR, labId, 'simulate.py');
    const child = spawn('python3', [script], {
      cwd: ROOT,
      env: {
        PATH: process.env.PATH || '/usr/bin:/bin',
        PYTHONIOENCODING: 'utf-8',
        PYTHONDONTWRITEBYTECODE: '1'
      },
      stdio: ['pipe', 'pipe', 'pipe']
    });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => {
      if (out.length < 48_000) out += d.toString('utf8');
    });
    child.stderr.on('data', (d) => {
      if (err.length < 8_000) err += d.toString('utf8');
    });
    const timer = setTimeout(() => child.kill('SIGKILL'), 10_000);
    child.on('close', (code) => {
      clearTimeout(timer);
      resolvePromise({ exitCode: code, stdout: out, stderr: err });
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      resolvePromise({ exitCode: -1, stdout: out, stderr: String(error.message) });
    });
    child.stdin.end(JSON.stringify({ labId, params }));
  });
}

async function route(req, res) {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const pathname = url.pathname;
  if (req.method === 'GET' && pathname === '/api/health') {
    return json(res, 200, { ok: true, version: VERSION, mode: 'simulation-ready' });
  }
  if (req.method === 'GET' && pathname === '/api/status') {
    return json(res, 200, {
      ok: true,
      version: VERSION,
      modes: {
        simulation: true,
        deepseek: Boolean(process.env.DEEPSEEK_API_KEY),
        nativeClaude: Boolean(process.env.ANTHROPIC_API_KEY)
      },
      deepseekModel: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      nativeNote: '原生 Claude 模式仅在游戏之外运行原始的 Anthropic 实验。本服务器从不代理 Anthropic 调用。',
      keyPolicy: 'API 密钥仅由本地服务器读取，绝不会发送到浏览器。'
    });
  }
  if (req.method === 'POST' && pathname === '/api/tutor') return handleTutor(req, res);
  if (req.method === 'POST' && pathname === '/api/lab/run') return handleLabRun(req, res);
  if (pathname === '/api/progress' || pathname === '/api/progress/session') return handleProgress(req, res, pathname);
  if (pathname.startsWith('/api/')) return json(res, 404, { ok: false, error: 'not_found' });
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return json(res, 405, { ok: false, error: 'method_not_allowed' });
  }
  const served = await serveStatic(req, res, pathname);
  if (!served) {
    return json(res, 404, { ok: false, error: 'not_found' });
  }
}

const server = createServer((req, res) => {
  route(req, res).catch((error) => {
    console.error(`请求错误：${error?.name === 'AbortError' ? 'timeout' : 'internal'}`);
    if (!res.headersSent) json(res, 500, { ok: false, error: 'server_error' });
    else res.end();
  });
});

server.listen(PORT, HOST, () => {
  console.log(`AI Engineer Academy 正在运行：http://${HOST}:${PORT}`);
  console.log(
    `模式可用性：模拟=可用，DeepSeek=${process.env.DEEPSEEK_API_KEY ? '已配置' : '未配置'}，原生 Claude=${process.env.ANTHROPIC_API_KEY ? '已配置（用于外部实验）' : '未配置'}`
  );
});

process.on('SIGINT', () => server.close(() => process.exit(0)));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
