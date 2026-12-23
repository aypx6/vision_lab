import type { Box2D } from '../types/vision';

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
