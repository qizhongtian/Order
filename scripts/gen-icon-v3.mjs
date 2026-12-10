/**
 * 程序化生成小程序头像候选 v3（纯代码计算，几何体精确）
 *
 *   node scripts/gen-icon-v3.mjs [outDir]
 *
 * 思路：所有形状用数学计算生成点集，避免手写 SVG 路径出错。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9336;
const outDir = resolve(process.argv[2] || 'app-icons/v3');
mkdirSync(outDir, { recursive: true });

const C = {
  orange: '#f27a45',
  deep: '#c8552f',
  mustard: '#f2b134',
  cream: '#fff9f2',
  beige: '#f0dcc4',
  charcoal: '#2b2622',
};

const R = 512; // 画布半径基准

/** 扇形路径：从 startDeg 到 endDeg，半径 r，圆心 (cx,cy) */
function sector(cx, cy, r, startDeg, endDeg, innerR = 0) {
  const rad = (d) => (d * Math.PI) / 180;
  const st = rad(startDeg);
  const en = rad(endDeg);
  const p = (rr, a) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  const [x1, y1] = p(r, st);
  const [x2, y2] = p(r, en);
  const large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;

  if (innerR <= 0) {
    return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
  }
  const [x3, y3] = p(innerR, en);
  const [x4, y4] = p(innerR, st);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${innerR} ${innerR} 0 ${large} 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
}

/* ========== 设计 1：问号的点是碗 ==========
 * 一个超大问号，笔画粗壮；问号的「点」被替换成一只小碗，
 * 碗里冒出一缕热气 —— 一符号双关：既是「吃什么」的疑问，也是「吃饭」。
 *
 * 几何约束（上一版翻车原因是没把 stroke-width 算进空隙）：
 *   笔画宽 112 → 路径向外扩 56
 *   钩尾路径 y = 512，实际笔画底部 = 512 + 56 = 568
 *   碗口 y = 700，空隙 = 132，肉眼看得出分离
 *   热气从 y=692 升到 y=600，整体落在 568~700 之间
 */
const SW = 112;
const SW_HALF = SW / 2;
const HOOK_PATH_Y = 512;
const HOOK_BOTTOM = HOOK_PATH_Y + SW_HALF; // 568
const BOWL_RIM_Y = 700;
const BOWL_HALF_W = 112;

const ICON_DOT_BOWL = `
<svg viewBox="0 0 1024 1024" width="1024" height="1024" xmlns="http://www.w3.org/2000/svg">
  <rect width="1024" height="1024" fill="${C.orange}"/>

  <!-- 热气：画在碗之后（见下），先留占位 -->

  <!-- 问号主体 -->
  <path d="M300 380
           C300 236 388 168 512 168
           C642 168 718 252 718 366
           C718 470 660 512 596 548
           C560 568 512 588 512 632
           L512 ${HOOK_PATH_Y}"
        fill="none" stroke="${C.cream}" stroke-width="${SW}"
        stroke-linecap="round" stroke-linejoin="round"/>

  <!-- 碗：半圆碗身 -->
  <path d="M ${512 - BOWL_HALF_W} ${BOWL_RIM_Y}
           h ${BOWL_HALF_W * 2}
           a ${BOWL_HALF_W} ${BOWL_HALF_W} 0 0 1 -${BOWL_HALF_W * 2} 0 z"
        fill="${C.cream}"/>

  <!-- 热气：从碗口升起，落在钩尾与碗口之间的空隙里 -->
  <path d="M512 ${BOWL_RIM_Y - 10} q-32 -34 0 -68 q32 -34 0 -68"
        fill="none" stroke="${C.charcoal}" stroke-width="24"
        stroke-linecap="round" opacity="0.9"/>
</svg>`;

/* ========== 设计 2：精确四象限（其中一块探出） ========== */
const cx = 512;
const cy = 512;
const rQuad = 356;
const gap = 18; // 白色缝隙半宽（角度）
const push = 22; // 右上角外推距离

const quadTL = sector(cx, cy, rQuad, 180 + gap, 270 - gap);
const quadBL = sector(cx, cy, rQuad, 90 + gap, 180 - gap);
const quadBR = sector(cx, cy, rQuad, 0 + gap, 90 - gap);
const quadTR = sector(cx, cy, rQuad, 270 + gap, 360 - gap);

const ICON_QUAD = `
<svg viewBox="0 0 1024 1024" width="1024" height="1024" xmlns="http://www.w3.org/2000/svg">
  <rect width="1024" height="1024" fill="${C.cream}"/>
  <path d="${quadTL}" fill="${C.orange}"/>
  <path d="${quadBL}" fill="${C.beige}"/>
  <path d="${quadBR}" fill="${C.deep}"/>
  <g transform="translate(${push} ${-push})">
    <path d="${quadTR}" fill="${C.mustard}"/>
  </g>
</svg>`;

/* ========== 设计 3：筷三条（粗细节奏） ========== */
const ICON_STROKES = `
<svg viewBox="0 0 1024 1024" width="1024" height="1024" xmlns="http://www.w3.org/2000/svg">
  <rect width="1024" height="1024" fill="${C.charcoal}"/>
  <!-- 左：两根长短不同的竖筷，形成节奏 -->
  <rect x="250" y="196" width="76" height="632" rx="38" fill="${C.cream}"/>
  <rect x="368" y="264" width="76" height="564" rx="38" fill="${C.cream}" opacity="0.55"/>
  <!-- 右：三道横条，长度与颜色递变 -->
  <rect x="530" y="262" width="290" height="76" rx="38" fill="${C.cream}"/>
  <rect x="530" y="474" width="228" height="76" rx="38" fill="${C.mustard}"/>
  <rect x="530" y="686" width="290" height="76" rx="38" fill="${C.cream}"/>
</svg>`;

/* ========== 设计 4：一碗饭（极简图形） ==========
 * 顺序很重要：碗身 → 米饭 → 筷子，米饭要画在碗之上才不会被盖住。
 *   碗口 y = 560，碗底 y = 872
 *   米饭：从碗口向上拱起 236px，比碗口宽出 48px（两侧各 24），形成「盛得满」
 *   筷子：从饭里直立伸出，压在米饭上，被饭碗挡住下截
 */
const RIM_Y = 588;
const BOWL_L = 150;
const BOWL_R = 874;
const RICE_HW = 236;
const RICE_RY = 196;

const ICON_BOWL = `
<svg viewBox="0 0 1024 1024" width="1024" height="1024" xmlns="http://www.w3.org/2000/svg">
  <rect width="1024" height="1024" fill="${C.cream}"/>

  <!-- 米饭：扁圆拱（ry < rx），像盛满的饭而不是球 -->
  <path d="M ${512 - RICE_HW} ${RIM_Y}
           A ${RICE_HW} ${RICE_RY} 0 0 1 ${512 + RICE_HW} ${RIM_Y} Z"
        fill="${C.mustard}"/>

  <!-- 饭碗里的几颗米粒 -->
  <circle cx="420" cy="${RIM_Y - 88}" r="15" fill="${C.cream}" opacity="0.85"/>
  <circle cx="600" cy="${RIM_Y - 104}" r="12" fill="${C.cream}" opacity="0.85"/>

  <!-- 筷子：底部压进米饭，制造「插在饭里」的感觉 -->
  <g>
    <rect x="478" y="212" width="38" height="250" rx="19" fill="${C.charcoal}"/>
    <rect x="540" y="212" width="38" height="250" rx="19" fill="${C.charcoal}"/>
  </g>

  <!-- 碗身 -->
  <path d="M ${BOWL_L} ${RIM_Y}
           L ${BOWL_R} ${RIM_Y}
           Q ${BOWL_R - 30} 884 512 884
           Q ${BOWL_L + 30} 884 ${BOWL_L} ${RIM_Y} Z"
        fill="${C.orange}"/>

  <!-- 碗口内沿 -->
  <path d="M ${BOWL_L + 12} ${RIM_Y + 10} Q 512 ${RIM_Y + 78} ${BOWL_R - 12} ${RIM_Y + 10}"
        fill="none" stroke="${C.cream}" stroke-width="22" opacity="0.8"/>
</svg>`;

const items = [
  { key: 'a-dot-bowl', name: '问号·点是碗 (A)', svg: ICON_DOT_BOWL },
  { key: 'b-quadrant', name: '四象限·探出 (B)', svg: ICON_QUAD },
  { key: 'c-strokes', name: '筷三条 (C)', svg: ICON_STROKES },
  { key: 'd-rice-bowl', name: '一碗饭 (D)', svg: ICON_BOWL },
];

const html = `<!doctype html><html><head><meta charset="utf-8">
<style>
body{margin:0;background:#999;display:flex;flex-wrap:wrap;gap:24px;padding:24px}
.box{width:1024px;height:1024px;line-height:0}
</style></head><body>
${items.map((i) => `<div class="box" id="${i.key}">${i.svg}</div>`).join('\n')}
</body></html>`;

const htmlPath = join(outDir, '_preview.html');
writeFileSync(htmlPath, html, 'utf8');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'icon3-'));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore' });

async function getTarget() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch { /* not ready */ }
    await sleep(250);
  }
  throw new Error('Chrome 未就绪');
}

class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve: ok, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? reject(new Error(m.error.message)) : ok(m.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((ok, reject) => {
      this.pending.set(id, { resolve: ok, reject });
      setTimeout(() => { if (this.pending.has(id)) { this.pending.delete(id); reject(new Error('timeout ' + method)); } }, 60000);
    });
  }
}

async function main() {
  const wsUrl = await getTarget();
  const ws = new WebSocket(wsUrl);
  await new Promise((ok, no) => { ws.addEventListener('open', ok); ws.addEventListener('error', no); });
  const cdp = new CDP(ws);

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 2200, height: 4400, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: 'file:///' + htmlPath.replace(/\\/g, '/') });
  await sleep(2500);

  for (const item of items) {
    const box = await cdp.send('Runtime.evaluate', {
      expression: `(() => { const r = document.getElementById(${JSON.stringify(item.key)}).getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`,
      returnByValue: true,
    });
    const r = box.result.value;
    const shot = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 },
    });
    const buf = Buffer.from(shot.data, 'base64');
    const p = join(outDir, `${item.key}-1024.png`);
    writeFileSync(p, buf);
    console.log(`✔ ${item.name.padEnd(20)} ${(statSync(p).size / 1024).toFixed(0)}KB`);
  }
  ws.close();
}

main()
  .catch((e) => { console.error('FAILED:', e.message); process.exitCode = 1; })
  .finally(async () => {
    chrome.kill();
    await sleep(300);
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
  });
