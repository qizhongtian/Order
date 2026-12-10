#!/usr/bin/env node
/**
 * 把小程序切到「微信云托管」模式（发布前用）
 *
 *   node scripts/use-cloudrun.mjs --env prod-1g2h3j4k5l6m --appid wx1234567890abcdef
 *   node scripts/use-cloudrun.mjs --local    # 切回本地 http 模式
 *
 * 做的事：
 *   1. 改写 apps/miniprogram/src/config.ts 的 API_MODE / CLOUD_RUN / API_BASE_URL / DEMO_DEV_ID
 *   2. 改写 apps/miniprogram/src/manifest.json 的 appid
 *   3. 自动执行 pnpm build:mp
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const CONFIG = resolve(ROOT, 'apps/miniprogram/src/config.ts');
const MANIFEST = resolve(ROOT, 'apps/miniprogram/src/manifest.json');

function arg(name, fallback = '') {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const toLocal = process.argv.includes('--local');
const envId = arg('env');
const appid = arg('appid');
const service = arg('service', 'family-menu');
const assetBase = arg('asset', '');

if (!toLocal && !envId) {
  console.error(`用法：
  node scripts/use-cloudrun.mjs --env <云托管环境ID> --appid <小程序AppID> [--service family-menu] [--asset https://图片域名]
  node scripts/use-cloudrun.mjs --local`);
  process.exit(1);
}

let config = readFileSync(CONFIG, 'utf8');

if (toLocal) {
  config = config
    .replace(/export const API_MODE: 'http' \| 'cloudrun' = '[a-z]+';/, "export const API_MODE: 'http' | 'cloudrun' = 'http';")
    .replace(/export const API_BASE_URL = '[^']*';/, "export const API_BASE_URL = 'http://localhost:3000/api/v1';")
    .replace(/export const ASSET_BASE_URL = '[^']*';/, "export const ASSET_BASE_URL = 'http://localhost:3000';")
    .replace(/export const DEMO_DEV_ID = '[^']*';/, "export const DEMO_DEV_ID = 'demo1';");
  writeFileSync(CONFIG, config);
  console.log('✔ 已切回本地 http 模式（demo 入口恢复）');
} else {
  config = config
    .replace(/export const API_MODE: 'http' \| 'cloudrun' = '[a-z]+';/, "export const API_MODE: 'http' | 'cloudrun' = 'cloudrun';")
    .replace(/export const DEMO_DEV_ID = '[^']*';/, "export const DEMO_DEV_ID = '';")
    .replace(/env: '[^']*',\n  service: '[^']*',/, `env: '${envId}',\n  service: '${service}',`);

  // 云托管模式下 ASSET_BASE_URL 只影响「图片」访问；接口走 callContainer 内网，不用域名。
  // 若暂时没有对外的 https 图片地址，先用云托管默认公网域名。
  if (assetBase) {
    config = config.replace(
      /export const ASSET_BASE_URL = '[^']*';/,
      `export const ASSET_BASE_URL = '${assetBase.replace(/\/$/, '')}';`,
    );
  }

  writeFileSync(CONFIG, config);
  console.log(`✔ 已切到云托管模式 env=${envId} service=${service}`);
  console.log('  注意：图片上传/访问需要公网 https 地址，见 docs/deployment.md 3.7');
}

if (appid) {
  if (!existsSync(MANIFEST)) {
    console.error(`✖ 找不到 ${MANIFEST}`);
  } else {
    const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
    manifest['mp-weixin'].appid = appid;
    writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`✔ appid 已设为 ${appid}`);
  }
}

console.log('\n开始构建小程序...');
execSync('pnpm build:mp', { cwd: ROOT, stdio: 'inherit' });
console.log('\n✔ 构建完成：apps/miniprogram/dist/build/mp-weixin');
console.log('  下一步：开发者工具导入该目录 → 上传 → 公众平台提交审核');
