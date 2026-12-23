import { describe, expect, it } from 'vitest';
import { computeEdgeF1, computeMAE, computePSNR } from '../lib/metrics';

function makeSolid(w: number, h: number, v: number) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  return { width: w, height: h, data };
}

function makeEdgeImage(w: number, h: number, edgeX: number) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = x === edgeX ? 255 : 0;
      const i = (y * w + x) * 4;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  return { width: w, height: h, data };
}

describe('metrics', () => {
  it('computes MAE and PSNR correctly', () => {
    const a = makeSolid(4, 4, 100);
    const b = makeSolid(4, 4, 100);
    const c = makeSolid(4, 4, 110);

    expect(computeMAE(a, b)).toBe(0);
    expect(computePSNR(a, b)).toBe(Infinity);
    expect(computeMAE(a, c)).toBe(10);
    // PSNR = 10 * log10(255^2 / 100) = 28.1308 dB
    expect(computePSNR(a, c)).toBeCloseTo(28.1308, 3);
  });

  it('scores identical and 1-px shifted edges as F1=1.0 with 1-px tolerance', () => {
    const target = makeEdgeImage(16, 16, 8);
    const exact = makeEdgeImage(16, 16, 8);
    const shifted1 = makeEdgeImage(16, 16, 9);
    const shifted3 = makeEdgeImage(16, 16, 11);

    expect(computeEdgeF1(exact, target, 1).f1).toBeCloseTo(1.0, 6);
    expect(computeEdgeF1(shifted1, target, 1).f1).toBeCloseTo(1.0, 6);
    expect(computeEdgeF1(shifted1, target, 0).f1).toBeCloseTo(0.0, 6);
    expect(computeEdgeF1(shifted3, target, 1).f1).toBeCloseTo(0.0, 6);
  });
});
