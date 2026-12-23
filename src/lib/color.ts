import type { HsvPixel, RgbaImage } from '../types/vision';

/** Clamp a numeric value into [0, 255] and round to nearest integer (matches uint8 np.clip + astype). */
export function clampByte(v: number): number {
  if (v <= 0) return 0;
  if (v >= 255) return 255;
  return Math.round(v);
}

/**
 * Standard BT.601 luminance formula matching OpenCV `cvtColor(..., COLOR_RGB2GRAY)`:
 * Y = 0.299 * R + 0.587 * G + 0.114 * B
 */
export function rgbToGray(r: number, g: number, b: number): number {
  return clampByte(0.299 * r + 0.587 * g + 0.114 * b);
}

/**
 * Exact integer/float match to OpenCV 8-bit `cvtColor(..., COLOR_RGB2HSV)`.
 * OpenCV 8-bit conventions:
 * - H in [0, 179]  (degrees / 2)
 * - S in [0, 255]
 * - V in [0, 255]
 */
export function rgbToHsvOpenCV(r: number, g: number, b: number): HsvPixel {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  const v = max;
  const s = max === 0 ? 0 : Math.round((255 * delta) / max);

  let hDeg = 0;
  if (delta !== 0) {
    if (max === r) {
      hDeg = 60 * ((g - b) / delta);
    } else if (max === g) {
      hDeg = 120 + 60 * ((b - r) / delta);
    } else {
      hDeg = 240 + 60 * ((r - g) / delta);
    }
    if (hDeg < 0) hDeg += 360;
  }

  // OpenCV divides degrees by 2 and rounds; wrap 180 -> 0
  let h = Math.round(hDeg / 2);
  if (h >= 180) h = 0;

  return {
    h: Math.max(0, Math.min(179, h)),
    s: Math.max(0, Math.min(255, s)),
    v: Math.max(0, Math.min(255, v)),
  };
}

/** Convert OpenCV 8-bit HSV (H: 0..179, S: 0..255, V: 0..255) back to RGB (0..255). */
export function hsvOpenCVToRgb(h: number, s: number, v: number): [number, number, number] {
  const hDeg = (h % 180) * 2;
  const sNorm = s / 255;
  const vNorm = v / 255;
  const c = vNorm * sNorm;
  const x = c * (1 - Math.abs(((hDeg / 60) % 2) - 1));
  const m = vNorm - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hDeg < 60) {
    [r1, g1, b1] = [c, x, 0];
  } else if (hDeg < 120) {
    [r1, g1, b1] = [x, c, 0];
  } else if (hDeg < 180) {
    [r1, g1, b1] = [0, c, x];
  } else if (hDeg < 240) {
    [r1, g1, b1] = [0, x, c];
  } else if (hDeg < 300) {
    [r1, g1, b1] = [x, 0, c];
  } else {
    [r1, g1, b1] = [c, 0, x];
  }

  return [
    clampByte((r1 + m) * 255),
    clampByte((g1 + m) * 255),
    clampByte((b1 + m) * 255),
  ];
}

/**
 * Pure reference brightness/contrast transform matching:
 *   np.clip(alpha * img.astype(np.float32) + beta, 0, 255).astype(np.uint8)
 * IMPORTANT: Does NOT take absolute values of negative results (unlike cv2.convertScaleAbs).
 */
export function applyBrightnessContrastValue(val: number, alpha: number, beta: number): number {
  const out = alpha * val + beta;
  if (out <= 0) return 0;
  if (out >= 255) return 255;
  return Math.trunc(out); // matches numpy .astype(np.uint8) truncation toward zero for >= 0
}

export function applyBrightnessContrast(
  src: RgbaImage,
  alpha: number,
  beta: number,
): RgbaImage {
  const out = new Uint8ClampedArray(src.data.length);
  for (let i = 0; i < src.data.length; i += 4) {
    out[i] = applyBrightnessContrastValue(src.data[i] ?? 0, alpha, beta);
    out[i + 1] = applyBrightnessContrastValue(src.data[i + 1] ?? 0, alpha, beta);
    out[i + 2] = applyBrightnessContrastValue(src.data[i + 2] ?? 0, alpha, beta);
    out[i + 3] = src.data[i + 3] ?? 255;
  }
  return { width: src.width, height: src.height, data: out };
}

/** Check whether an RGBA image is effectively grayscale (R==G==B). */
export function isGrayscaleImage(img: RgbaImage): boolean {
  const step = Math.max(1, Math.floor((img.width * img.height) / 2000));
  for (let p = 0; p < img.width * img.height; p += step) {
    const i = p * 4;
    if (img.data[i] !== img.data[i + 1] || img.data[i + 1] !== img.data[i + 2]) {
      return false;
    }
  }
  return true;
}

/**
 * Pure reference luminance-only histogram equalisation (matching cv2.cvtColor YCrCb + equalizeHist on Y).
 */
export function equalizeHistogramLuminance(src: RgbaImage): RgbaImage {
  const n = src.width * src.height;
  const yArr = new Uint8Array(n);
  const crArr = new Float32Array(n);
  const cbArr = new Float32Array(n);
  const hist = new Uint32Array(256);

  for (let p = 0; p < n; p++) {
    const i = p * 4;
    const r = src.data[i] ?? 0;
    const g = src.data[i + 1] ?? 0;
    const b = src.data[i + 2] ?? 0;
    // ITU-R BT.601 full-range YCrCb used by OpenCV
    const y = clampByte(0.299 * r + 0.587 * g + 0.114 * b);
    const cr = (r - y) * 0.713 + 128;
    const cb = (b - y) * 0.564 + 128;
    yArr[p] = y;
    crArr[p] = cr;
    cbArr[p] = cb;
    hist[y] = (hist[y] ?? 0) + 1;
  }

  // OpenCV equalizeHist maps first non-zero bin to 0
  let firstNonZero = 0;
  while (firstNonZero < 256 && (hist[firstNonZero] ?? 0) === 0) firstNonZero++;
  const total = n - (hist[firstNonZero] ?? 0);
  const lut = new Uint8Array(256);
  if (total <= 0) {
    for (let k = 0; k < 256; k++) lut[k] = k;
  } else {
    let sum = 0;
    for (let k = 0; k < 256; k++) {
      if (k < firstNonZero) {
        lut[k] = 0;
      } else {
        sum += hist[k] ?? 0;
        lut[k] = clampByte(((sum - (hist[firstNonZero] ?? 0)) * 255) / total);
      }
    }
  }

  const out = new Uint8ClampedArray(src.data.length);
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    const yEq = lut[yArr[p] ?? 0] ?? 0;
    const cr = (crArr[p] ?? 128) - 128;
    const cb = (cbArr[p] ?? 128) - 128;
    out[i] = clampByte(yEq + 1.403 * cr);
    out[i + 1] = clampByte(yEq - 0.714 * cr - 0.344 * cb);
    out[i + 2] = clampByte(yEq + 1.773 * cb);
    out[i + 3] = src.data[i + 3] ?? 255;
  }
  return { width: src.width, height: src.height, data: out };
}
