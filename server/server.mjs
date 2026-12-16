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

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PUBLIC_DIR = join(ROOT, 'public');
const CURRICULUM_DIR = join(ROOT, 'curriculum');
const LABS_DIR = join(ROOT, 'labs');
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 4320);
const VERSION = '1.0.0';

await loadDotEnv(join(ROOT, '.env'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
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

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  return origin === `http://127.0.0.1:${PORT}` || origin === `http://localhost:${PORT}`;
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
    'You are the AI Engineer Academy Socratic tutor.',
    'The learner is an adult beginner learning AI engineering in the game AI Engineer Academy.',
    'Teach in Chinese, keeping technical terms in English with Chinese explanations.',
    'Ask one main question at a time. Do not immediately give the answer or a complete solution.',
    'First point to the area worth investigating, then ask a narrow question. If the learner is wrong, help them find the contradiction.',
    'Only after several failed attempts should you explain directly, and then re-test with a new example.',
    'Do not invent facts about Anthropic products. If a question depends on Claude Agent SDK or Claude Managed Agents, say that Native Claude Mode requires the original Anthropic environment and that DeepSeek cannot replace it.',
    'Never ask for or reveal API keys. Answer in at most 140 Chinese characters unless the learner asks for a longer explanation.',
    'You are in DeepSeek Mode. Clearly say this is a DeepSeek tutor when it is relevant; do not call yourself Claude.'
  ].join('\n');
}

function cleanForLog(value) {
  return String(value || '')
    .replace(/sk-[A-Za-z0-9_-]+/g, '[redacted]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [redacted]')
    .slice(0, 500);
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
      message: 'Tutor API calls are made only in DeepSeek Mode.'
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
      message: 'Set DEEPSEEK_API_KEY in .env, then restart the local server.'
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
    ? `Current game context (do not repeat it):\n${context}\n\nLearner question:\n${message}`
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
      console.error(`DeepSeek request failed with HTTP ${response.status}`);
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
      text: answer.trim().slice(0, 4000),
      usage: payload.usage || null
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      return json(res, 504, { ok: false, error: 'deepseek_timeout' });
    }
    console.error(`DeepSeek request error: ${cleanForLog(error?.message)}`);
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
      nativeNote: 'Native Claude Mode runs original Anthropic experiments outside this app only. This server never proxies Anthropic calls.',
      keyPolicy: 'API keys are read only by the local server and are never sent to the browser.'
    });
  }
  if (req.method === 'POST' && pathname === '/api/tutor') return handleTutor(req, res);
  if (req.method === 'POST' && pathname === '/api/lab/run') return handleLabRun(req, res);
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
    console.error(`Request error: ${cleanForLog(error?.message)}`);
    if (!res.headersSent) json(res, 500, { ok: false, error: 'server_error' });
    else res.end();
  });
});

server.listen(PORT, HOST, () => {
  console.log(`AI Engineer Academy is running at http://${HOST}:${PORT}`);
  console.log(
    `Mode availability: Simulation=yes, DeepSeek=${process.env.DEEPSEEK_API_KEY ? 'configured' : 'not configured'}, Native Claude=${process.env.ANTHROPIC_API_KEY ? 'configured for external labs' : 'not configured'}`
  );
});

process.on('SIGINT', () => server.close(() => process.exit(0)));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
