import { describe, expect, it } from 'vitest';
import { computeIoU, runNMS } from '../lib/iou';
import { UNIT5_PASS_IOU, UNIT5_TARGET_BOX } from '../units/unit5/Unit5Challenge';

describe('IoU and Non-Maximum Suppression', () => {
  it('computes exact IoU for identical, disjoint, and overlapping boxes', () => {
    const a = { x: 0, y: 0, w: 100, h: 100 };
    expect(computeIoU(a, a).iou).toBeCloseTo(1.0, 6);
    expect(computeIoU(a, { x: 200, y: 200, w: 50, h: 50 }).iou).toBe(0);

    // Overlap: 50x100 = 5000; Union: 10000 + 10000 - 5000 = 15000 -> 1/3
    const ov = computeIoU(a, { x: 50, y: 0, w: 100, h: 100 });
    expect(ov.intersectionArea).toBe(5000);
    expect(ov.unionArea).toBe(15000);
    expect(ov.iou).toBeCloseTo(1 / 3, 6);
  });

  it('suppresses overlapping lower-score boxes with greedy NMS', () => {
    const boxes = [
      { x: 10, y: 10, w: 100, h: 100, score: 0.9 },
      { x: 15, y: 15, w: 100, h: 100, score: 0.75 }, // heavily overlaps box 0
      { x: 220, y: 20, w: 80, h: 80, score: 0.6 }, // separate object
    ];
    const kept = runNMS(boxes, 0.5);
    expect(kept).toHaveLength(2);
    expect(kept.map((b) => b.score)).toEqual([0.9, 0.6]);
  });

  it('validates Unit 5 challenge starting box fails and exact target passes', () => {
    const initial = { x: 50, y: 120, w: 160, h: 90 };
    expect(computeIoU(UNIT5_TARGET_BOX, initial).iou).toBeLessThan(UNIT5_PASS_IOU - 0.5);
    expect(computeIoU(UNIT5_TARGET_BOX, UNIT5_TARGET_BOX).iou).toBeGreaterThanOrEqual(
      UNIT5_PASS_IOU,
    );
  });
});
