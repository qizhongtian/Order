#!/usr/bin/env node
/**
 * 部署前自检。
 *
 * 目的：在 push 到 GitHub 之前，把云托管构建阶段才会暴露的问题提前抓出来。
 * 云托管一次构建失败要等 3~5 分钟才知道，本地几秒就能查完。
 *
 * 用法：
 *   node scripts/preflight.mjs
 *   node scripts/preflight.mjs --strict   # 警告也视为失败
 */

import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const STRICT = process.argv.includes('--strict');

const results = [];
const ok = (name, detail = '') => results.push({ level: 'ok', name, detail });
const warn = (name, detail = '') => results.push({ level: 'warn', name, detail });
const fail = (name, detail = '') => results.push({ level: 'fail', name, detail });

function read(rel) {
  const p = join(ROOT, rel);
  return existsSync(p) ? readFileSync(p, 'utf8') : null;
}

// ── 1. 构建根目录三件套 ───────────────────────────────────────────
// 云托管「代码根目录」必须填仓库根，靠的就是这三个文件。
for (const f of ['pnpm-workspace.yaml', 'pnpm-lock.yaml', 'package.json']) {
  if (existsSync(join(ROOT, f))) ok(`存在 ${f}`);
  else fail(`缺少 ${f}`, '云托管代码根目录必须是仓库根，这里缺文件会导致 install 失败');
}

// ── 2. Dockerfile ────────────────────────────────────────────────
const dockerfile = read('deploy/Dockerfile');
if (!dockerfile) {
  fail('缺少 deploy/Dockerfile');
} else {
  ok('存在 deploy/Dockerfile');

  const copied = dockerfile.match(/COPY\s+([^\n]+)/g) ?? [];
  const copyTargets = [];
  for (const line of copied) {
    // COPY --from=builder ... 的源是镜像内路径，不在宿主机，跳过
    if (line.includes('--from=')) continue;
    // COPY a b c dest  → 取除最后一个外的参数
    const parts = line.replace(/^COPY\s+/, '').split(/\s+/).filter(Boolean);
    copyTargets.push(...parts.slice(0, -1));
  }

  for (const t of copyTargets) {
    if (t.includes('*') || t.startsWith('--')) continue;
    if (!existsSync(join(ROOT, t))) {
      fail(`Dockerfile COPY 的源不存在: ${t}`, '本地构建也会在这一步挂掉');
    }
  }
  ok(`Dockerfile 的 ${copyTargets.length} 个 COPY 源均已检查`);

  if (!dockerfile.includes('EXPOSE 80')) {
    warn('Dockerfile 未声明 EXPOSE 80', '云托管「监听端口」要和它一致');
  }
  if (!dockerfile.includes('HEALTHCHECK')) {
    warn('Dockerfile 无 HEALTHCHECK', '平台可能误判容器状态');
  }

  const rootDockerfile = read('Dockerfile');
  if (!rootDockerfile) {
    fail('缺少根目录 Dockerfile', 'CloudBase CLI 云托管部署需要仓库根 Dockerfile');
  } else if (rootDockerfile.replace(/\\r\\n/g, '\\n') !== dockerfile.replace(/\\r\\n/g, '\\n')) {
    fail('根目录 Dockerfile 与 deploy/Dockerfile 不一致', '请同步两个文件后再部署');
  } else {
    ok('根目录 Dockerfile 与 deploy/Dockerfile 一致');
  }
}

// ── 3. 入口脚本 ───────────────────────────────────────────────────
const entry = read('deploy/docker-entrypoint.sh');
if (!entry) {
  fail('缺少 deploy/docker-entrypoint.sh');
} else {
  ok('存在 deploy/docker-entrypoint.sh');
  if (!entry.includes('MYSQL_ADDRESS')) {
    fail('入口脚本未处理 MYSQL_ADDRESS', '云托管只注入 MYSQL_*，不会给 DATABASE_URL');
  }
  // CRLF 会让容器里 sh 报 "no such file or directory"
  if (entry.includes('\r\n')) {
    fail('docker-entrypoint.sh 是 CRLF 换行', 'Linux 容器会报 bad interpreter，需转成 LF');
  } else {
    ok('入口脚本换行符为 LF');
  }
}

// ── 4. Prisma 双 schema ──────────────────────────────────────────
const localSchema = read('apps/server/prisma/schema.prisma');
const mysqlSchema = read('apps/server/prisma/schema.mysql.prisma');
if (!localSchema) fail('缺少 schema.prisma');
else if (!localSchema.includes('sqlite')) warn('schema.prisma 不是 sqlite', '本地开发应该用 sqlite');
else ok('本地 schema 使用 sqlite');

if (!mysqlSchema) fail('缺少 schema.mysql.prisma', '生产用 MySQL 版，需由 sync-schema.mjs 生成');
else if (!mysqlSchema.includes('mysql')) warn('schema.mysql.prisma 不是 mysql 方言');
else ok('生产 schema 使用 mysql');

if (!existsSync(join(ROOT, 'apps/server/scripts/sync-schema.mjs'))) {
  fail('缺少 sync-schema.mjs', 'Dockerfile 构建时会执行它');
} else {
  ok('存在 sync-schema.mjs');
}

// ── 5. 生产环境安全开关 ──────────────────────────────────────────
const mpConfig = read('apps/miniprogram/src/config.ts');
if (!mpConfig) {
  warn('读不到 miniprogram/src/config.ts');
} else {
  const mode = mpConfig.match(/export const API_MODE[^=]*=\s*'([^']+)'/)?.[1];
  const demo = mpConfig.match(/DEMO_DEV_ID\s*=\s*'([^']*)'/)?.[1];

  if (mode === 'http') {
    warn(`API_MODE = 'http'`, '上线前需执行 use-cloudrun.mjs 切换');
  } else {
    ok(`API_MODE = '${mode}'`);
  }

  if (demo) {
    warn(`DEMO_DEV_ID = '${demo}'`, '演示入口未关闭，提交审核前必须置空');
  } else {
    ok('DEMO_DEV_ID 已置空');
  }
}

// ── 6. 不该进仓库的东西 ──────────────────────────────────────────
try {
  const tracked = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);

  const forbidden = [
    { re: /^\.env$/, why: '环境变量文件含密钥' },
    { re: /(^|\/)dev\.db$/, why: '本地 SQLite 数据库' },
    { re: /(^|\/)node_modules\//, why: '依赖目录' },
    { re: /(^|\/)dist\//, why: '构建产物' },
  ];

  let dirty = 0;
  for (const f of forbidden) {
    const hit = tracked.filter((t) => f.re.test(t));
    if (hit.length) {
      fail(`仓库含不该提交的文件: ${hit.slice(0, 3).join(', ')}${hit.length > 3 ? ' …' : ''}`, f.why);
      dirty++;
    }
  }
  if (!dirty) ok(`仓库无敏感/冗余文件（共 ${tracked.length} 个文件）`);

  if (!tracked.some((t) => t.startsWith('apps/server/uploads/seed/'))) {
    warn('种子图片未入库', '线上演示菜品图会 404');
  } else {
    ok('种子图片已入库');
  }
} catch {
  warn('git 不可用，跳过仓库内容检查');
}

// ── 7. .dockerignore ────────────────────────────────────────────
if (!existsSync(join(ROOT, '.dockerignore'))) {
  warn('缺少 .dockerignore', '会把 node_modules 塞进构建上下文，上传变慢');
} else {
  const di = read('.dockerignore') ?? '';
  if (!di.includes('node_modules')) fail('.dockerignore 未忽略 node_modules');
  else ok('.dockerignore 已忽略 node_modules');
}

// ── 输出 ─────────────────────────────────────────────────────────
const ICON = { ok: '✓', warn: '!', fail: '✗' };
const COLOR = { ok: '\x1b[32m', warn: '\x1b[33m', fail: '\x1b[31m' };
const RESET = '\x1b[0m';
const DIM = '\x1b[2m';

console.log('\n部署前自检\n' + '─'.repeat(56));
for (const r of results) {
  console.log(`${COLOR[r.level]}${ICON[r.level]}${RESET} ${r.name}`);
  if (r.detail) console.log(`  ${DIM}${r.detail}${RESET}`);
}
console.log('─'.repeat(56));

const fails = results.filter((r) => r.level === 'fail').length;
const warns = results.filter((r) => r.level === 'warn').length;

if (fails) {
  console.log(`${COLOR.fail}✗ ${fails} 项必须修复${RESET}${warns ? `，另有 ${warns} 项提醒` : ''}\n`);
  process.exit(1);
}
if (warns && STRICT) {
  console.log(`${COLOR.warn}! ${warns} 项提醒（--strict 模式下视为失败）${RESET}\n`);
  process.exit(1);
}
if (warns) {
  console.log(`${COLOR.warn}! ${warns} 项提醒${RESET}，可以部署，但建议逐条确认\n`);
} else {
  console.log(`${COLOR.ok}✓ 全部通过，可以推送部署${RESET}\n`);
}
