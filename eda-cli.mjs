#!/usr/bin/env node
/**
 * eda-cli — 嘉立创EDA（EasyEDA Pro）桥接命令行
 *
 * 通过本地 bridge-server（HTTP 49620-49629）在运行中的 EDA 里执行 API 代码。
 * 零依赖，Node 18+ 内置 fetch。
 *
 * 用法：
 *   node eda-cli.mjs health
 *   node eda-cli.mjs windows
 *   node eda-cli.mjs select <windowId>
 *   node eda-cli.mjs exec "return await eda.dmt_Project.getCurrentProjectInfo();"
 *   node eda-cli.mjs exec --file script.js
 *   node eda-cli.mjs exec -w <windowId> "..."
 *   node eda-cli.mjs save
 *   node eda-cli.mjs start            # 后台拉起 bridge-server（未运行时）
 *
 * 环境变量：
 *   EASYEDA_BRIDGE   桥接脚本路径（start 子命令用）
 *   EASYEDA_PORT     固定桥接端口（默认自动扫描 49620-49629）
 */

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const PORT_START = 49620;
const PORT_END = 49629;

// ── 端口发现 ──────────────────────────────────────────────────────────
async function probe(port) {
  try {
    const ctrl = AbortSignal.timeout(600);
    const res = await fetch(`http://127.0.0.1:${port}/health`, { signal: ctrl });
    const j = await res.json();
    return j.service === 'easyeda-bridge' ? port : null;
  } catch {
    return null;
  }
}

async function findPort() {
  if (process.env.EASYEDA_PORT) return Number(process.env.EASYEDA_PORT);
  for (let p = PORT_START; p <= PORT_END; p++) {
    const hit = await probe(p);
    if (hit) return hit;
  }
  throw new Error(
    '未发现 bridge 服务（扫描了 49620-49629）。先运行 `eda-cli start`，并确认 EDA 里已装 run-api-gateway 扩展。'
  );
}

async function api(port, path, opts = {}) {
  const res = await fetch(`http://127.0.0.1:${port}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  if (!res.ok) throw new Error(body?.error || `HTTP ${res.status}`);
  return body;
}

// ── 参数解析 ────────────────────────────────────────────────────────────
function parseArgs(argv) {
  const args = { _: [], windowId: null, file: null, raw: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-w' || a === '--window') args.windowId = argv[++i];
    else if (a === '-f' || a === '--file') args.file = argv[++i];
    else if (a === '--raw') args.raw = true;
    else args._.push(a);
  }
  return args;
}

// ── 子命令 ────────────────────────────────────────────────────────────
const commands = {
  async health() {
    const port = await findPort();
    const j = await api(port, '/health');
    print(j);
  },

  async windows() {
    const port = await findPort();
    const j = await api(port, '/eda-windows');
    print(j);
  },

  async select(args) {
    const id = args._[0];
    if (!id) throw new Error('用法: eda-cli select <windowId>');
    const port = await findPort();
    const j = await api(port, '/eda-windows/select', { method: 'POST', body: JSON.stringify({ windowId: id }) });
    print(j);
  },

  async exec(args) {
    let code = args._.join(' ');
    if (args.file) {
      const { readFileSync } = await import('node:fs');
      code = readFileSync(resolve(HERE, args.file), 'utf8');
    }
    if (!code.trim()) throw new Error('缺少代码：eda-cli exec "<js>" 或 --file script.js');
    const port = await findPort();
    const j = await api(port, '/execute', {
      method: 'POST',
      body: JSON.stringify({ code, windowId: args.windowId || undefined }),
    });
    print(j.result ?? j);
  },

  async save(args) {
    const port = await findPort();
    const j = await api(port, '/execute', {
      method: 'POST',
      body: JSON.stringify({ code: 'await eda.sch_Document.save(); return "saved";', windowId: args.windowId || undefined }),
    });
    print(j.result ?? j);
  },

  start() {
    const bridge = process.env.EASYEDA_BRIDGE ||
      resolve(HERE, '..', '..', '..', '.user_skills', 'easyeda-api', 'scripts', 'bridge-server.mjs');
    const candidate = existsSync(bridge) ? bridge : null;
    if (!candidate) {
      throw new Error(`找不到 bridge-server.mjs：${bridge}。设置 EASYEDA_BRIDGE 环境变量指向它。`);
    }
    const child = spawn(process.execPath, [candidate], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();
    console.log(`已后台启动 bridge：${candidate}（PID ${child.pid}）`);
  },
};

function print(v) {
  if (typeof v === 'string') console.log(v);
  else console.log(JSON.stringify(v, null, 2));
}

// ── 入口 ───────────────────────────────────────────────────────────────
const [cmd, ...rest] = process.argv.slice(2);
const args = parseArgs(rest);

if (!cmd || cmd === '-h' || cmd === '--help') {
  console.log(`嘉立创EDA 桥接 CLI

命令：
  health                       查看桥接与 EDA 连接状态
  windows                      列出已连接的 EDA 窗口
  select <windowId>            切换活动窗口
  exec "<js>" [-w id]          在 EDA 里执行 API 代码并打印结果
  exec --file script.js        从文件读取代码执行
  save                         保存当前原理图/PCB
  start                        后台拉起 bridge-server

示例：
  eda-cli exec "return await eda.dmt_Project.getCurrentProjectInfo();"
  eda-cli exec -w 580e68cb-c0a4-45cd-95b5-b34af6536880 "return await eda.sch_Document.save();"
`);
  process.exit(0);
}

try {
  const fn = commands[cmd];
  if (!fn) throw new Error(`未知命令: ${cmd}（用 --help 查看）`);
  await fn(args);
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exit(1);
}
