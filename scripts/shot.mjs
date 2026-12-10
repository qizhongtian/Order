/**
 * 用 Chrome DevTools Protocol 截图 / 简单点击，用于 H5 视觉验收
 *
 *   node scripts/shot.mjs <url> <out.png> [options]
 *
 * options:
 *   --click "<文本>"    点击包含该文本的元素（可多次传入）
 *   --wait <ms>         每步等待，默认 2500
 *   --width <px>        视口宽，默认 390
 *   --height <px>       视口高，默认 844
 *   --full              截整页
 *
 * 依赖：本机 Chrome + Node 22（内置 WebSocket）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;

const argv = process.argv.slice(2);
const url = argv[0];
const out = argv[1];
const clicks = [];
let waitMs = 2500;
let width = 390;
let height = 844;
let full = false;
let hash = '';

for (let i = 2; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--click') clicks.push(argv[++i]);
  else if (a === '--wait') waitMs = Number(argv[++i]);
  else if (a === '--width') width = Number(argv[++i]);
  else if (a === '--height') height = Number(argv[++i]);
  else if (a === '--hash') hash = argv[++i];
  else if (a === '--full') full = true;
}

if (!url || !out) {
  console.error('usage: node scripts/shot.mjs <url> <out.png> [--click text] [--wait ms] [--width n] [--height n] [--full]');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'shot-'));

const chrome = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  'about:blank',
], { stdio: 'ignore' });

async function getTarget() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      /* not ready */
    }
    await sleep(250);
  }
  throw new Error('Chrome 调试端口未就绪');
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout: ${method}`));
        }
      }, 30000);
    });
  }
}

async function main() {
  const wsUrl = await getTarget();
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve);
    ws.addEventListener('error', reject);
  });
  const cdp = new CDP(ws);

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

  await cdp.send('Page.navigate', { url });
  await sleep(waitMs);

  for (const text of clicks) {
    const expr = `(() => {
      const t = ${JSON.stringify(text)};
      const all = Array.from(document.querySelectorAll('*'));
      const hit = all.filter(el => el.children.length === 0 && (el.textContent || '').includes(t)).pop()
        || all.filter(el => (el.textContent || '').includes(t)).pop();
      if (!hit) return 'NOT_FOUND';
      let node = hit;
      for (let i = 0; i < 6 && node; i++) {
        node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        node.dispatchEvent(new TouchEvent('touchstart', { bubbles: true }));
        node.dispatchEvent(new TouchEvent('touchend', { bubbles: true }));
        node = node.parentElement;
      }
      return 'CLICKED';
    })()`;
    const r = await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true });
    console.log(`click "${text}": ${r.result?.value}`);
    await sleep(waitMs);
  }

  if (hash) {
    await cdp.send('Runtime.evaluate', {
      expression: `location.hash = ${JSON.stringify(hash)}`,
    });
    await sleep(waitMs);
  }

  const metrics = await cdp.send('Page.getLayoutMetrics');
  const cssW = Math.ceil(metrics.cssContentSize.width);
  const cssH = Math.ceil(metrics.cssContentSize.height);
  console.log(`viewport=${width}x${height} content=${cssW}x${cssH}`);

  const shot = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: full,
    clip: full ? { x: 0, y: 0, width: cssW, height: cssH, scale: 2 } : undefined,
  });

  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log(`saved: ${out}`);
  ws.close();
}

main()
  .catch((err) => {
    console.error('FAILED:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    chrome.kill();
    await sleep(300);
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  });
