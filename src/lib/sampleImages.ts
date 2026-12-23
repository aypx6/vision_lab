import type { RgbaImage, SampleImageDef } from '../types/vision';
import { clampByte } from './color';

/** Deterministic PRNG (Mulberry32) so sample and challenge images are reproducible everywhere. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SAMPLE_IMAGES: SampleImageDef[] = [
  {
    id: 'studio',
    label: 'Studio Shapes',
    description: 'High-contrast RGB shapes, gradients, and crisp edges for colour & filter tests.',
    width: 640,
    height: 480,
  },
  {
    id: 'architect',
    label: 'Architecture',
    description: 'Geometric grid, windows, shadows, and diagonal roofline for edge detection.',
    width: 640,
    height: 480,
  },
  {
    id: 'colorwheel',
    label: 'Colour & Skin Tones',
    description: 'Hue spectrum bands, saturation ramp, and natural warm/cool tones.',
    width: 640,
    height: 480,
  },
  {
    id: 'objects',
    label: 'Objects Grid',
    description: 'Clean bright geometric shapes on a dark background for contours, Hough & detection.',
    width: 640,
    height: 480,
  },
  {
    id: 'pattern',
    label: 'Repeating Icons',
    description: 'Identical and slightly varied markers ideal for template matching & morphology.',
    width: 640,
    height: 480,
  },
];

function setPx(data: Uint8ClampedArray, w: number, x: number, y: number, r: number, g: number, b: number): void {
  const i = (y * w + x) * 4;
  data[i] = clampByte(r);
  data[i + 1] = clampByte(g);
  data[i + 2] = clampByte(b);
  data[i + 3] = 255;
}

/** Deterministic Studio Shapes scene (pure pixel math so it works in Node & browser identically). */
export function generateStudioShapes(w = 640, h = 480): RgbaImage {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Smooth slate background gradient
      const u = x / w;
      const v = y / h;
      let r = 22 + 34 * u + 16 * v;
      let g = 26 + 24 * u + 28 * v;
      let b = 38 + 42 * (1 - v);

      // Subtle checkerboard floor band near bottom
      if (y > h * 0.72) {
        const cx = Math.floor(x / 32);
        const cy = Math.floor(y / 32);
        const bright = (cx + cy) % 2 === 0;
        r = bright ? 168 : 42;
        g = bright ? 172 : 46;
        b = bright ? 182 : 56;
      }

      // Red circle (top-left)
      const d1 = Math.hypot(x - w * 0.24, y - h * 0.36);
      if (d1 < h * 0.2) {
        const shade = 0.65 + 0.35 * (1 - d1 / (h * 0.2));
        r = 232 * shade;
        g = 62 * shade;
        b = 72 * shade;
      }

      // Emerald tilted bar / rectangle (center)
      const rx = x - w * 0.52;
      const ry = y - h * 0.42;
      const ca = Math.cos(0.28);
      const sa = Math.sin(0.28);
      const lx = rx * ca + ry * sa;
      const ly = -rx * sa + ry * ca;
      if (Math.abs(lx) < w * 0.1 && Math.abs(ly) < h * 0.22) {
        const rim = Math.max(Math.abs(lx) / (w * 0.1), Math.abs(ly) / (h * 0.22)) > 0.88;
        r = rim ? 235 : 42;
        g = rim ? 245 : 196;
        b = rim ? 240 : 124;
      }

      // Blue/cyan triangle (right)
      const tx = (x - w * 0.77) / (w * 0.14);
      const ty = (y - h * 0.55) / (h * 0.32);
      if (ty < 0 && ty > -1 && Math.abs(tx) < -ty) {
        const grad = 1 + ty * 0.45;
        r = 56 * grad;
        g = 172 * grad;
        b = 244 * grad;
      }

      // Crisp yellow square badge
      if (x > w * 0.12 && x < w * 0.25 && y > h * 0.6 && y < h * 0.76) {
        const inner = x > w * 0.14 && x < w * 0.23 && y > h * 0.63 && y < h * 0.73;
        r = inner ? 245 : 212;
        g = inner ? 202 : 148;
        b = inner ? 48 : 28;
      }

      // Fine vertical resolution bars (great for sharpening & blur inspection)
      if (x > w * 0.66 && x < w * 0.92 && y > h * 0.1 && y < h * 0.24) {
        const bar = Math.floor((x - w * 0.66) / 6) % 2 === 0;
        r = bar ? 240 : 28;
        g = bar ? 240 : 28;
        b = bar ? 244 : 34;
      }

      // Horizontal smooth luminance ramp strip at top-left
      if (x > w * 0.06 && x < w * 0.52 && y > h * 0.07 && y < h * 0.14) {
        const val = ((x - w * 0.06) / (w * 0.46)) * 255;
        r = val;
        g = val;
        b = val;
      }

      // Bright specular ring
      const dRing = Math.hypot(x - w * 0.8, y - h * 0.63);
      if (Math.abs(dRing - h * 0.075) < 4) {
        r = 246;
        g = 158;
        b = 58;
      }

      setPx(data, w, x, y, r, g, b);
    }
  }
  return { width: w, height: h, data };
}

/** Deterministic architectural scene with strong horizontal/vertical/diagonal edges. */
export function generateArchitectureScene(w = 640, h = 480): RgbaImage {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const v = y / h;
      // Dusk sky gradient
      let r = 24 + 80 * v;
      let g = 34 + 66 * v;
      let b = 68 + 82 * (1 - v * 0.45);

      // Sun disk
      const ds = Math.hypot(x - w * 0.18, y - h * 0.24);
      if (ds < h * 0.09) {
        r = 250;
        g = 212;
        b = 132;
      }

      // Distant tower
      if (x > w * 0.68 && x < w * 0.9 && y > h * 0.22) {
        r = 46;
        g = 52;
        b = 68;
        const wx = (x - w * 0.7) % 24;
        const wy = (y - h * 0.25) % 28;
        if (x > w * 0.71 && x < w * 0.87 && wx < 13 && wy < 16) {
          const lit = (Math.floor(x / 24) * 7 + Math.floor(y / 28) * 13) % 3 === 0;
          r = lit ? 242 : 76;
          g = lit ? 204 : 92;
          b = lit ? 118 : 118;
        }
      }

      // Main building with pitched roof
      const roofY = h * 0.34 + Math.abs(x - w * 0.41) * 0.42;
      if (x > w * 0.14 && x < w * 0.68 && y > roofY) {
        // Facade
        const rightSide = x > w * 0.41;
        r = rightSide ? 148 : 196;
        g = rightSide ? 142 : 188;
        b = rightSide ? 136 : 178;

        // Roof overhang trim
        if (y - roofY < 14) {
          r = 48;
          g = 58;
          b = 76;
        }

        // Windows grid
        const inWall = y > h * 0.5 && y < h * 0.82 && x > w * 0.19 && x < w * 0.63;
        if (inWall && Math.abs(x - w * 0.41) > 12) {
          const wx = (x - Math.floor(w * 0.19)) % 46;
          const wy = (y - Math.floor(h * 0.5)) % 56;
          if (wx > 6 && wx < 32 && wy > 8 && wy < 40) {
            r = rightSide ? 32 : 42;
            g = rightSide ? 60 : 88;
            b = rightSide ? 94 : 132;
            // Mullion cross
            if (Math.abs(wx - 19) < 2 || Math.abs(wy - 24) < 2) {
              r = 216;
              g = 212;
              b = 204;
            }
          }
        }
      }

      // Ground plane
      if (y > h * 0.86) {
        r = 38 + 20 * u;
        g = 44 + 18 * u;
        b = 48 + 14 * u;
      }

      setPx(data, w, x, y, r, g, b);
    }
  }
  return { width: w, height: h, data };
}

/** Deterministic HSV colour-spectrum and natural-patch test chart. */
export function generateColorChart(w = 640, h = 480): RgbaImage {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const v = y / h;
      let r = 0;
      let g = 0;
      let b = 0;

      if (v < 0.62) {
        // Hue (left->right 0..360°) x Value/Saturation band
        const hDeg = u * 360;
        const sat = v < 0.31 ? 0.35 + (v / 0.31) * 0.65 : 1.0;
        const val = v < 0.31 ? 1.0 : 1.0 - ((v - 0.31) / 0.31) * 0.72;
        const c = val * sat;
        const xv = c * (1 - Math.abs(((hDeg / 60) % 2) - 1));
        const m = val - c;
        let r1 = 0, g1 = 0, b1 = 0;
        if (hDeg < 60) [r1, g1, b1] = [c, xv, 0];
        else if (hDeg < 120) [r1, g1, b1] = [xv, c, 0];
        else if (hDeg < 180) [r1, g1, b1] = [0, c, xv];
        else if (hDeg < 240) [r1, g1, b1] = [0, xv, c];
        else if (hDeg < 300) [r1, g1, b1] = [xv, 0, c];
        else [r1, g1, b1] = [c, 0, xv];
        r = (r1 + m) * 255;
        g = (g1 + m) * 255;
        b = (b1 + m) * 255;
      } else if (v < 0.84) {
        // 8 swatch cards (Macbeth-inspired)
        const idx = Math.min(7, Math.floor(u * 8));
        const swatches: [number, number, number][] = [
          [115, 82, 68],
          [194, 150, 130],
          [98, 122, 157],
          [87, 108, 67],
          [133, 128, 177],
          [103, 189, 170],
          [214, 126, 44],
          [80, 91, 166],
        ];
        const sw = swatches[idx] ?? [128, 128, 128];
        const cellX = (u * 8) - idx;
        const border = cellX < 0.06 || cellX > 0.94 || v < 0.64 || v > 0.82;
        r = border ? 22 : sw[0];
        g = border ? 23 : sw[1];
        b = border ? 27 : sw[2];
      } else {
        // Stepped grayscale strip (10 steps)
        const step = Math.floor(u * 10);
        const lum = Math.round((step / 9) * 255);
        r = lum;
        g = lum;
        b = lum;
      }

      setPx(data, w, x, y, r, g, b);
    }
  }
  return { width: w, height: h, data };
}

export function generateObjectsScene(w = 640, h = 480): RgbaImage {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 18;
      let g = 20;
      let b = 26;

      // 3 circles of varying sizes
      const circles: [number, number, number][] = [
        [w * 0.2, h * 0.28, h * 0.11],
        [w * 0.5, h * 0.72, h * 0.13],
        [w * 0.8, h * 0.26, h * 0.085],
      ];
      for (const [cx, cy, rad] of circles) {
        if (Math.hypot(x - cx, y - cy) <= rad) {
          r = 228;
          g = 232;
          b = 240;
        }
      }

      // Square & wide rectangle
      if (x >= w * 0.42 && x <= w * 0.58 && y >= h * 0.16 && y <= h * 0.38) {
        r = 216;
        g = 222;
        b = 234;
      }
      if (x >= w * 0.12 && x <= w * 0.34 && y >= h * 0.62 && y <= h * 0.78) {
        r = 210;
        g = 216;
        b = 228;
      }

      // Triangle (right-bottom)
      const tx = (x - w * 0.79) / (w * 0.11);
      const ty = (y - h * 0.8) / (h * 0.26);
      if (ty < 0 && ty > -1 && Math.abs(tx) < -ty) {
        r = 234;
        g = 236;
        b = 244;
      }

      setPx(data, w, x, y, r, g, b);
    }
  }
  return { width: w, height: h, data };
}

export function generatePatternScene(w = 640, h = 480): RgbaImage {
  const data = new Uint8ClampedArray(w * h * 4);
  // Deterministic 4×3 grid of target icons (cross inside circle) + 2 distractors
  const centers: [number, number, boolean][] = [
    [100, 100, true],
    [260, 100, true],
    [420, 100, false],
    [540, 100, true],
    [140, 250, true],
    [320, 250, false],
    [500, 250, true],
    [100, 390, true],
    [290, 390, true],
    [470, 390, true],
  ];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 20;
      let g = 22;
      let b = 28;
      for (const [cx, cy, isTarget] of centers) {
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        if (isTarget) {
          if (d <= 24) {
            r = 218;
            g = 224;
            b = 236;
            if (Math.abs(dx) < 5 && Math.abs(dy) < 16) {
              r = 32;
              g = 38;
              b = 52;
            }
            if (Math.abs(dy) < 5 && Math.abs(dx) < 16) {
              r = 32;
              g = 38;
              b = 52;
            }
          }
        } else if (Math.abs(dx) <= 22 && Math.abs(dy) <= 22) {
          r = 160;
          g = 168;
          b = 184;
        }
      }
      setPx(data, w, x, y, r, g, b);
    }
  }
  return { width: w, height: h, data };
}

/**
 * Unit 2 Challenge: synthetic high-contrast block glyphs under heavy uneven shadow gradient.
 * Global threshold fails badly; Adaptive threshold recovers the clean mask cleanly!
 */
export function generateUnevenDocumentPair(w = 480, h = 360): {
  cleanMask: RgbaImage;
  shaded: RgbaImage;
} {
  const cleanData = new Uint8ClampedArray(w * h * 4);
  const shadedData = new Uint8ClampedArray(w * h * 4);
  const bars: [number, number, number, number][] = [
    [52, 56, 150, 22],
    [224, 56, 180, 22],
    [52, 108, 220, 22],
    [296, 108, 128, 22],
    [52, 160, 110, 22],
    [184, 160, 240, 22],
    [52, 212, 190, 22],
    [264, 212, 160, 22],
    [52, 264, 270, 22],
    [344, 264, 80, 22],
  ];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let isInk = false;
      for (const [bx, by, bw, bh] of bars) {
        if (x >= bx && x < bx + bw && y >= by && y < by + bh) {
          // Notch segments like realistic text lines
          if ((x - bx) % 28 < 22) {
            isInk = true;
            break;
          }
        }
      }
      // Clean binary mask: background=255 (white page), text ink=0 (black)
      const maskVal = isInk ? 0 : 255;
      const idx = (y * w + x) * 4;
      cleanData[idx] = maskVal;
      cleanData[idx + 1] = maskVal;
      cleanData[idx + 2] = maskVal;
      cleanData[idx + 3] = 255;

      // Strong diagonal illumination falloff (bright top-left ~245, dark bottom-right ~75)
      const illum = 248 - 172 * (0.58 * (x / w) + 0.42 * (y / h));
      const pxVal = isInk ? Math.max(8, illum * 0.34) : illum;
      const byte = clampByte(pxVal);
      shadedData[idx] = byte;
      shadedData[idx + 1] = byte;
      shadedData[idx + 2] = byte;
      shadedData[idx + 3] = 255;
    }
  }
  return {
    cleanMask: { width: w, height: h, data: cleanData },
    shaded: { width: w, height: h, data: shadedData },
  };
}

/**
 * Unit 4 Challenge: deterministic count-the-objects scene containing EXACTLY 7 clean shapes
 * plus small dust specks that learners must filter out with minArea.
 */
export function generateCountingChallenge(w = 480, h = 360): {
  image: RgbaImage;
  expectedCount: number;
} {
  const data = new Uint8ClampedArray(w * h * 4);
  const shapes: { type: 'circle' | 'rect'; cx: number; cy: number; r: number }[] = [
    { type: 'circle', cx: 82, cy: 84, r: 30 },
    { type: 'rect', cx: 215, cy: 80, r: 28 },
    { type: 'circle', cx: 365, cy: 96, r: 34 },
    { type: 'rect', cx: 120, cy: 205, r: 26 },
    { type: 'circle', cx: 260, cy: 210, r: 32 },
    { type: 'rect', cx: 396, cy: 224, r: 25 },
    { type: 'circle', cx: 185, cy: 306, r: 24 },
  ];
  const rng = mulberry32(40477);
  const specks: [number, number][] = Array.from({ length: 28 }, () => [
    Math.floor(rng() * (w - 16)) + 8,
    Math.floor(rng() * (h - 16)) + 8,
  ]);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let lum = 22;
      for (const s of shapes) {
        if (s.type === 'circle' && Math.hypot(x - s.cx, y - s.cy) <= s.r) lum = 232;
        if (s.type === 'rect' && Math.abs(x - s.cx) <= s.r && Math.abs(y - s.cy) <= s.r * 0.78)
          lum = 224;
      }
      for (const [sx, sy] of specks) {
        if (Math.hypot(x - sx, y - sy) <= 3.5) lum = 215;
      }
      setPx(data, w, x, y, lum, lum, lum + 4);
    }
  }
  return { image: { width: w, height: h, data }, expectedCount: shapes.length };
}

export function getSampleImage(id: string): RgbaImage {
  switch (id) {
    case 'architect':
      return generateArchitectureScene(640, 480);
    case 'colorwheel':
      return generateColorChart(640, 480);
    case 'objects':
      return generateObjectsScene(640, 480);
    case 'pattern':
      return generatePatternScene(640, 480);
    case 'studio':
    default:
      return generateStudioShapes(640, 480);
  }
}

/**
 * Unit 1 Challenge: generates a known clean scene and a deliberately low-contrast version.
 * Transform used: washed = round(0.32 * clean + 88).
 * Reference inverse solution: alpha ≈ 3.0, beta ≈ -260 (or alpha = 2.8, beta = -220 passes comfortably).
 */
export function generateUnit1ChallengePair(w = 480, h = 360): {
  clean: RgbaImage;
  washed: RgbaImage;
  groundTruthAlpha: number;
  groundTruthBeta: number;
} {
  const clean = generateArchitectureScene(w, h);
  const washedData = new Uint8ClampedArray(clean.data.length);
  const factor = 0.35;
  const offset = 84;
  for (let i = 0; i < clean.data.length; i += 4) {
    washedData[i] = clampByte((clean.data[i] ?? 0) * factor + offset);
    washedData[i + 1] = clampByte((clean.data[i + 1] ?? 0) * factor + offset);
    washedData[i + 2] = clampByte((clean.data[i + 2] ?? 0) * factor + offset);
    washedData[i + 3] = 255;
  }
  return {
    clean,
    washed: { width: w, height: h, data: washedData },
    // Exact inverse of y = 0.35*x + 84 => x = (1/0.35)*y - 84/0.35
    groundTruthAlpha: Number((1 / factor).toFixed(2)),
    groundTruthBeta: Math.round(-offset / factor),
  };
}

/**
 * Unit 3 Challenge A: deterministic salt-and-pepper noise injected into clean geometric scene.
 */
export function generateSaltPepperChallengePair(w = 480, h = 360, density = 0.14): {
  clean: RgbaImage;
  noisy: RgbaImage;
  density: number;
} {
  const clean = generateStudioShapes(w, h);
  const noisyData = new Uint8ClampedArray(clean.data);
  const rng = mulberry32(20260319);
  for (let p = 0; p < w * h; p++) {
    const r = rng();
    if (r < density / 2) {
      const i = p * 4;
      noisyData[i] = 0;
      noisyData[i + 1] = 0;
      noisyData[i + 2] = 0;
    } else if (r < density) {
      const i = p * 4;
      noisyData[i] = 255;
      noisyData[i + 1] = 255;
      noisyData[i + 2] = 255;
    }
  }
  return {
    clean,
    noisy: { width: w, height: h, data: noisyData },
    density,
  };
}

/**
 * Unit 3 Challenge B input scene: architecture with mild sensor grain so Gaussian pre-blur
 * and proper hysteresis thresholds clearly separate real edges from noise.
 */
export function generateCannyChallengeInput(w = 480, h = 360): RgbaImage {
  const base = generateArchitectureScene(w, h);
  const out = new Uint8ClampedArray(base.data);
  const rng = mulberry32(88421);
  for (let p = 0; p < w * h; p++) {
    const n = (rng() + rng() - 1) * 14; // mild triangular noise
    const i = p * 4;
    out[i] = clampByte((out[i] ?? 0) + n);
    out[i + 1] = clampByte((out[i + 1] ?? 0) + n);
    out[i + 2] = clampByte((out[i + 2] ?? 0) + n);
  }
  return { width: w, height: h, data: out };
}
