import type { Box2D, HistogramData, RgbaImage } from '../types/vision';
import { clampByte, rgbToGray } from './color';

/** Mean Absolute Error (0..255) across RGB channels. */
export function computeMAE(a: RgbaImage, b: RgbaImage): number {
  const len = a.width * a.height;
  if (len === 0) return 0;
  let sum = 0;
  for (let p = 0; p < len; p++) {
    const i = p * 4;
    sum += Math.abs((a.data[i] ?? 0) - (b.data[i] ?? 0));
    sum += Math.abs((a.data[i + 1] ?? 0) - (b.data[i + 1] ?? 0));
    sum += Math.abs((a.data[i + 2] ?? 0) - (b.data[i + 2] ?? 0));
  }
  return sum / (len * 3);
}

/**
 * Peak Signal-to-Noise Ratio (dB) across RGB channels.
 * Returns `Infinity` when images are identical.
 */
export function computePSNR(a: RgbaImage, b: RgbaImage): number {
  const len = a.width * a.height;
  if (len === 0) return 0;
  let sse = 0;
  for (let p = 0; p < len; p++) {
    const i = p * 4;
    const dr = (a.data[i] ?? 0) - (b.data[i] ?? 0);
    const dg = (a.data[i + 1] ?? 0) - (b.data[i + 1] ?? 0);
    const db = (a.data[i + 2] ?? 0) - (b.data[i + 2] ?? 0);
    sse += dr * dr + dg * dg + db * db;
  }
  const mse = sse / (len * 3);
  if (mse === 0) return Infinity;
  return 10 * Math.log10((255 * 255) / mse);
}

/**
 * Build a visual difference heatmap between candidate and target images.
 * Amplified by `gain` so subtle errors remain visible.
 */
export function buildDiffOverlay(candidate: RgbaImage, target: RgbaImage, gain = 4): RgbaImage {
  const out = new Uint8ClampedArray(candidate.data.length);
  for (let i = 0; i < candidate.data.length; i += 4) {
    const dr = Math.abs((candidate.data[i] ?? 0) - (target.data[i] ?? 0));
    const dg = Math.abs((candidate.data[i + 1] ?? 0) - (target.data[i + 1] ?? 0));
    const db = Math.abs((candidate.data[i + 2] ?? 0) - (target.data[i + 2] ?? 0));
    const err = Math.min(255, ((dr + dg + db) / 3) * gain);
    // Low error -> dark blue/slate; high error -> warm amber/red
    out[i] = clampByte(err * 1.15);
    out[i + 1] = clampByte(err > 128 ? (255 - err) * 1.1 : err * 0.45);
    out[i + 2] = clampByte(Math.max(20, 60 - err * 0.25));
    out[i + 3] = 255;
  }
  return { width: candidate.width, height: candidate.height, data: out };
}

export interface EdgeF1Result {
  precision: number;
  recall: number;
  f1: number;
  tpPred: number;
  totalPred: number;
  tpTarget: number;
  totalTarget: number;
  /** Colour-coded overlay: emerald=TP, rose=FP, sky=FN */
  overlay: RgbaImage;
}

/** Extract binary edge mask (0 or 1) from an RGBA image using grayscale threshold >= 128. */
export function extractBinaryMask(img: RgbaImage): Uint8Array {
  const n = img.width * img.height;
  const mask = new Uint8Array(n);
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    const gray = rgbToGray(img.data[i] ?? 0, img.data[i + 1] ?? 0, img.data[i + 2] ?? 0);
    mask[p] = gray >= 128 ? 1 : 0;
  }
  return mask;
}

function hasNeighborOn(mask: Uint8Array, w: number, h: number, x: number, y: number, tol: number): boolean {
  const y0 = Math.max(0, y - tol);
  const y1 = Math.min(h - 1, y + tol);
  const x0 = Math.max(0, x - tol);
  const x1 = Math.min(w - 1, x + tol);
  for (let ny = y0; ny <= y1; ny++) {
    const row = ny * w;
    for (let nx = x0; nx <= x1; nx++) {
      if (mask[row + nx] === 1) return true;
    }
  }
  return false;
}

/**
 * Compute edge F1 score with configurable pixel tolerance (Chebyshev distance <= tolerancePx).
 * Default tolerance is 1 pixel (3×3 neighborhood).
 */
export function computeEdgeF1(
  predImg: RgbaImage,
  targetImg: RgbaImage,
  tolerancePx = 1,
): EdgeF1Result {
  const w = targetImg.width;
  const h = targetImg.height;
  const pred = extractBinaryMask(predImg);
  const target = extractBinaryMask(targetImg);
  const overlay = new Uint8ClampedArray(w * h * 4);

  let totalPred = 0;
  let tpPred = 0;
  let totalTarget = 0;
  let tpTarget = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const i = p * 4;
      const isPred = pred[p] === 1;
      const isTarget = target[p] === 1;

      let matchedPred = false;
      let matchedTarget = false;

      if (isPred) {
        totalPred++;
        if (hasNeighborOn(target, w, h, x, y, tolerancePx)) {
          tpPred++;
          matchedPred = true;
        }
      }
      if (isTarget) {
        totalTarget++;
        if (hasNeighborOn(pred, w, h, x, y, tolerancePx)) {
          tpTarget++;
          matchedTarget = true;
        }
      }

      if (isPred && matchedPred) {
        // True Positive: emerald
        overlay[i] = 34;
        overlay[i + 1] = 197;
        overlay[i + 2] = 94;
      } else if (isPred && !matchedPred) {
        // False Positive: coral/red
        overlay[i] = 244;
        overlay[i + 1] = 63;
        overlay[i + 2] = 94;
      } else if (isTarget && !matchedTarget) {
        // False Negative (missed edge): sky blue
        overlay[i] = 56;
        overlay[i + 1] = 189;
        overlay[i + 2] = 248;
      } else {
        // Background
        overlay[i] = 12;
        overlay[i + 1] = 13;
        overlay[i + 2] = 16;
      }
      overlay[i + 3] = 255;
    }
  }

  const precision = totalPred === 0 ? 0 : tpPred / totalPred;
  const recall = totalTarget === 0 ? 0 : tpTarget / totalTarget;
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);

  return {
    precision,
    recall,
    f1,
    tpPred,
    totalPred,
    tpTarget,
    totalTarget,
    overlay: { width: w, height: h, data: overlay },
  };
}

/** Compute 256-bin R, G, B, and BT.601 luminance (Y) histograms. */
export function computeHistogram(img: RgbaImage): HistogramData {
  const r = new Array<number>(256).fill(0);
  const g = new Array<number>(256).fill(0);
  const b = new Array<number>(256).fill(0);
  const y = new Array<number>(256).fill(0);

  for (let i = 0; i < img.data.length; i += 4) {
    const rv = img.data[i] ?? 0;
    const gv = img.data[i + 1] ?? 0;
    const bv = img.data[i + 2] ?? 0;
    const yv = rgbToGray(rv, gv, bv);
    r[rv] = (r[rv] ?? 0) + 1;
    g[gv] = (g[gv] ?? 0) + 1;
    b[bv] = (b[bv] ?? 0) + 1;
    y[yv] = (y[yv] ?? 0) + 1;
  }

  return { r, g, b, y };
}

export interface IoUBreakdown {
  intersectionArea: number;
  areaA: number;
  areaB: number;
  unionArea: number;
  iou: number;
  interRect: { x: number; y: number; w: number; h: number } | null;
}

/** Exact Intersection over Union (IoU) calculation for axis-aligned bounding boxes. */
export function computeIoU(a: Box2D, b: Box2D): IoUBreakdown {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const iw = Math.max(0, x2 - x1);
  const ih = Math.max(0, y2 - y1);
  const inter = iw * ih;
  const areaA = Math.max(0, a.w) * Math.max(0, a.h);
  const areaB = Math.max(0, b.w) * Math.max(0, b.h);
  const union = areaA + areaB - inter;
  return {
    intersectionArea: inter,
    areaA,
    areaB,
    unionArea: union,
    iou: union > 0 ? inter / union : 0,
    interRect: inter > 0 ? { x: x1, y: y1, w: iw, h: ih } : null,
  };
}

/** Greedy Non-Maximum Suppression (NMS) ordered by descending confidence score. */
export function runNMS<T extends Box2D & { score: number }>(
  boxes: T[],
  iouThreshold: number,
): T[] {
  const ordered = [...boxes].sort((a, b) => b.score - a.score);
  const kept: T[] = [];
  for (const cand of ordered) {
    if (kept.every((k) => computeIoU(cand, k).iou < iouThreshold)) {
      kept.push(cand);
    }
  }
  return kept;
}
