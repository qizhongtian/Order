/**
 * 生成项目静态资源（纯 Node 实现，不依赖 canvas）：
 *  1. 菜品占位图（apps/server/uploads/seed/dish-N.png）
 *  2. 小程序 TabBar 图标（apps/miniprogram/src/static/tabbar/*.png）
 * 运行：node scripts/gen-assets.mjs
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/* ---------------- PNG 编码 ---------------- */
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ---------------- 颜色 ---------------- */
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/* ---------------- 画布 ---------------- */
class Canvas {
  constructor(width, height, ss = 3) {
    this.width = width;
    this.height = height;
    this.ss = ss;
    this.buf = new Float32Array(width * height * 4);
  }

  blend(x, y, [r, g, b], alpha) {
    const i = (y * this.width + x) * 4;
    const dstA = this.buf[i + 3];
    const srcA = alpha;
    const outA = srcA + dstA * (1 - srcA);
    if (outA <= 0) return;
    this.buf[i] = (r * srcA + this.buf[i] * dstA * (1 - srcA)) / outA;
    this.buf[i + 1] = (g * srcA + this.buf[i + 1] * dstA * (1 - srcA)) / outA;
    this.buf[i + 2] = (b * srcA + this.buf[i + 2] * dstA * (1 - srcA)) / outA;
    this.buf[i + 3] = outA;
  }

  /** test(px, py) 返回布尔，用超采样做抗锯齿 */
  fill(color, test, alpha = 1) {
    const rgb = hexToRgb(color);
    const { ss } = this;
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        let hits = 0;
        for (let sy = 0; sy < ss; sy += 1) {
          for (let sx = 0; sx < ss; sx += 1) {
            const px = x + (sx + 0.5) / ss;
            const py = y + (sy + 0.5) / ss;
            if (test(px, py)) hits += 1;
          }
        }
        if (hits > 0) this.blend(x, y, rgb, (hits / (ss * ss)) * alpha);
      }
    }
  }

  fillVerticalGradient(topColor, bottomColor) {
    const top = hexToRgb(topColor);
    const bottom = hexToRgb(bottomColor);
    for (let y = 0; y < this.height; y += 1) {
      const t = y / Math.max(1, this.height - 1);
      const rgb = [
        Math.round(top[0] + (bottom[0] - top[0]) * t),
        Math.round(top[1] + (bottom[1] - top[1]) * t),
        Math.round(top[2] + (bottom[2] - top[2]) * t),
      ];
      for (let x = 0; x < this.width; x += 1) {
        const i = (y * this.width + x) * 4;
        this.buf[i] = rgb[0];
        this.buf[i + 1] = rgb[1];
        this.buf[i + 2] = rgb[2];
        this.buf[i + 3] = 1;
      }
    }
  }

  toPNG() {
    const out = Buffer.alloc(this.width * this.height * 4);
    for (let i = 0; i < this.buf.length; i += 1) {
      const isAlpha = i % 4 === 3;
      const value = isAlpha ? this.buf[i] * 255 : this.buf[i];
      out[i] = Math.max(0, Math.min(255, Math.round(value)));
    }
    return encodePNG(this.width, this.height, out);
  }
}

/* ---------------- 几何辅助 ---------------- */
const circle = (cx, cy, r) => (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const ring = (cx, cy, r, w) => (x, y) => Math.abs(Math.hypot(x - cx, y - cy) - r) <= w / 2;
const rect = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

function roundRectSDF(x0, y0, x1, y1, r) {
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const hx = (x1 - x0) / 2 - r;
  const hy = (y1 - y0) / 2 - r;
  return (x, y) => {
    const qx = Math.abs(x - cx) - hx;
    const qy = Math.abs(y - cy) - hy;
    const dx = Math.max(qx, 0);
    const dy = Math.max(qy, 0);
    return Math.hypot(dx, dy) + Math.min(Math.max(qx, qy), 0) - r;
  };
}

const roundRect = (x0, y0, x1, y1, r) => {
  const sdf = roundRectSDF(x0, y0, x1, y1, r);
  return (x, y) => sdf(x, y) <= 0;
};

const roundRectStroke = (x0, y0, x1, y1, r, w) => {
  const sdf = roundRectSDF(x0, y0, x1, y1, r);
  return (x, y) => Math.abs(sdf(x, y)) <= w / 2;
};

const segment = (x1, y1, x2, y2, w) => (x, y) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((x - x1) * dx + (y - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)) <= w / 2;
};

const and = (...fns) => (x, y) => fns.every((fn) => fn(x, y));
const or = (...fns) => (x, y) => fns.some((fn) => fn(x, y));
const not = (fn) => (x, y) => !fn(x, y);

/* ---------------- 菜品占位图 ---------------- */
const DISH_PALETTES = [
  { bg: ['#FFEADB', '#FFF7EE'], plate: '#FFFFFF', foods: ['#F27A45', '#E8A24A', '#C9552F'] },
  { bg: ['#E8F3EA', '#FAFCF8'], plate: '#FFFFFF', foods: ['#4D9B72', '#8CBF7A', '#E5C05A'] },
  { bg: ['#FFF1DE', '#FFFBF3'], plate: '#FFFDFA', foods: ['#E5A13A', '#D96B3A', '#F2C879'] },
  { bg: ['#FDEBE6', '#FFFAF6'], plate: '#FFFFFF', foods: ['#D95C52', '#F09A72', '#E8C25A'] },
  { bg: ['#EFEAF6', '#FBF9FE'], plate: '#FFFFFF', foods: ['#8E7BB5', '#C6A9D9', '#E5C05A'] },
  { bg: ['#E6F1F6', '#F8FCFE'], plate: '#FFFFFF', foods: ['#5B9BD5', '#8FC0DE', '#F0B75E'] },
];

function makeDishImage(index, width = 600, height = 450) {
  const palette = DISH_PALETTES[index % DISH_PALETTES.length];
  const canvas = new Canvas(width, height, 3);
  canvas.fillVerticalGradient(palette.bg[0], palette.bg[1]);

  const cx = width / 2;
  const cy = height / 2 + 8;
  const plateR = Math.min(width, height) * 0.34;

  // 桌面阴影
  canvas.fill('#000000', circle(cx, cy + 10, plateR + 6), 0.05);
  // 盘子
  canvas.fill(palette.plate, circle(cx, cy, plateR));
  canvas.fill('#EFE4DA', ring(cx, cy, plateR - 3, 4), 0.9);

  // 食物色块（限制在盘内）
  const inside = circle(cx, cy, plateR - 16);
  const blobs = [
    { dx: -0.28, dy: -0.18, r: 0.36, c: palette.foods[0] },
    { dx: 0.24, dy: -0.1, r: 0.3, c: palette.foods[1] },
    { dx: -0.05, dy: 0.28, r: 0.3, c: palette.foods[2] },
    { dx: 0.3, dy: 0.26, r: 0.2, c: palette.foods[0] },
  ];
  blobs.forEach((b) => {
    canvas.fill(
      b.c,
      and(circle(cx + b.dx * plateR, cy + b.dy * plateR, b.r * plateR), inside),
      0.95,
    );
  });

  // 点缀
  const dots = [
    { dx: -0.34, dy: 0.3, r: 0.05 },
    { dx: 0.05, dy: -0.36, r: 0.045 },
    { dx: 0.36, dy: 0.05, r: 0.04 },
  ];
  dots.forEach((d) => {
    canvas.fill('#FFF6E8', and(circle(cx + d.dx * plateR, cy + d.dy * plateR, d.r * plateR), inside), 0.9);
  });

  return canvas.toPNG();
}

/* ---------------- TabBar 图标 ---------------- */
function makeIcon(kind, color, size = 81) {
  const canvas = new Canvas(size, size, 4);
  const w = size * 0.075;
  const s = size / 81;

  if (kind === 'home') {
    const roof = or(
      segment(12 * s, 38 * s, 40.5 * s, 14 * s, w),
      segment(40.5 * s, 14 * s, 69 * s, 38 * s, w),
    );
    canvas.fill(color, roof);
    canvas.fill(color, roundRectStroke(19 * s, 36 * s, 62 * s, 68 * s, 8 * s, w));
    canvas.fill(color, roundRectStroke(34 * s, 50 * s, 47 * s, 68 * s, 4 * s, w));
  } else if (kind === 'dish') {
    // 碗：半圆 + 碗口
    canvas.fill(color, and(ring(40.5 * s, 42 * s, 22 * s, w), (x, y) => y > 42 * s));
    canvas.fill(color, segment(14 * s, 42 * s, 67 * s, 42 * s, w));
    canvas.fill(color, roundRectStroke(30 * s, 62 * s, 51 * s, 72 * s, 5 * s, w));
    canvas.fill(color, segment(26 * s, 24 * s, 38 * s, 8 * s, w * 0.85));
  } else if (kind === 'meal') {
    canvas.fill(color, roundRectStroke(14 * s, 14 * s, 67 * s, 67 * s, 12 * s, w));
    canvas.fill(color, segment(25 * s, 30 * s, 48 * s, 30 * s, w));
    canvas.fill(color, segment(25 * s, 41 * s, 56 * s, 41 * s, w));
    canvas.fill(color, segment(25 * s, 52 * s, 42 * s, 52 * s, w));
  } else {
    // mine
    canvas.fill(color, ring(40.5 * s, 28 * s, 12 * s, w));
    canvas.fill(
      color,
      and(ring(40.5 * s, 66 * s, 20 * s, w), (x, y) => y < 64 * s),
    );
  }

  return canvas.toPNG();
}

/* ---------------- 输出 ---------------- */
const seedDir = join(ROOT, 'apps', 'server', 'uploads', 'seed');
const tabbarDir = join(ROOT, 'apps', 'miniprogram', 'src', 'static', 'tabbar');
mkdirSync(seedDir, { recursive: true });
mkdirSync(tabbarDir, { recursive: true });

for (let i = 1; i <= 10; i += 1) {
  writeFileSync(join(seedDir, `dish-${i}.png`), makeDishImage(i - 1));
}

const icons = [
  ['home', 'home'],
  ['dish', 'dish'],
  ['meal', 'meal'],
  ['mine', 'mine'],
];
for (const [name, kind] of icons) {
  writeFileSync(join(tabbarDir, `${name}.png`), makeIcon(kind, '#B3A79E'));
  writeFileSync(join(tabbarDir, `${name}-active.png`), makeIcon(kind, '#F27A45'));
}

console.log(`已生成 10 张菜品占位图 -> ${seedDir}`);
console.log(`已生成 8 个 TabBar 图标 -> ${tabbarDir}`);
