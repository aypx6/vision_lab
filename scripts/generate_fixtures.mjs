/**
 * Generates deterministic fixture PNGs + JSON expected outputs for Python parity verification.
 * Run: node scripts/generate_fixtures.mjs
 * Then: python3 scripts/verify_python_parity.py
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve('fixtures');
fs.mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function writeRgbPng(filePath, width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 3 + 1)] = 0; // filter none
    for (let x = 0; x < width; x++) {
      const si = (y * width + x) * 4;
      const di = y * (width * 3 + 1) + 1 + x * 3;
      raw[di] = rgba[si];
      raw[di + 1] = rgba[si + 1];
      raw[di + 2] = rgba[si + 2];
    }
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const png = Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(filePath, png);
}

const w = 32;
const h = 24;
const rgba = new Uint8ClampedArray(w * h * 4);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    rgba[i] = Math.min(255, Math.round((x / (w - 1)) * 255));
    rgba[i + 1] = Math.min(255, Math.round((y / (h - 1)) * 255));
    rgba[i + 2] = (x + y) % 5 === 0 ? 220 : 40;
    rgba[i + 3] = 255;
  }
}

const inputPath = path.join(outDir, 'input.png');
writeRgbPng(inputPath, w, h, rgba);

const clampByte = (v) => (v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v));
const truncByte = (v) => (v <= 0 ? 0 : v >= 255 ? 255 : Math.trunc(v));
const reflect101 = (idx, len) => {
  let i = idx;
  while (i < 0 || i >= len) {
    if (i < 0) i = -i;
    if (i >= len) i = 2 * len - 2 - i;
  }
  return i;
};

// Reference outputs matching browser logic
const grayOut = [];
const bcOut = [];
const embossCorrOut = [];
const embossConvOut = [];
const emboss = [-2, -1, 0, -1, 1, 1, 0, 1, 2];
const embossFlipped = [...emboss].reverse();

for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
    grayOut.push(clampByte(0.299 * r + 0.587 * g + 0.114 * b));
    bcOut.push(
      truncByte(1.4 * r - 35),
      truncByte(1.4 * g - 35),
      truncByte(1.4 * b - 35),
    );
    for (let c = 0; c < 3; c++) {
      let sCorr = 0;
      let sConv = 0;
      for (let ky = 0; ky < 3; ky++) {
        const sy = reflect101(y + ky - 1, h);
        for (let kx = 0; kx < 3; kx++) {
          const sx = reflect101(x + kx - 1, w);
          const v = rgba[(sy * w + sx) * 4 + c];
          sCorr += v * emboss[ky * 3 + kx];
          sConv += v * embossFlipped[ky * 3 + kx];
        }
      }
      embossCorrOut.push(clampByte(sCorr));
      embossConvOut.push(clampByte(sConv));
    }
  }
}

fs.writeFileSync(
  path.join(outDir, 'expected.json'),
  JSON.stringify(
    {
      width: w,
      height: h,
      alpha: 1.4,
      beta: -35,
      kernel: emboss,
      gray: grayOut,
      brightnessContrast: bcOut,
      embossCorrelation: embossCorrOut,
      embossConvolution: embossConvOut,
    },
    null,
    2,
  ),
);

console.log(`Generated fixtures in ${outDir} (${w}x${h})`);
