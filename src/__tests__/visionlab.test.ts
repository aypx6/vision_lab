import { describe, expect, it } from 'vitest';
import {
  applyBrightnessContrast,
  applyBrightnessContrastValue,
  equalizeHistogramLuminance,
  hsvOpenCVToRgb,
  rgbToGray,
  rgbToHsvOpenCV,
} from '../lib/color';
import {
  applyFilter2DReference,
  computePixelStepThrough,
  flipKernel180,
  getKernelPreset,
  normalizeKernel,
  reflect101,
} from '../lib/kernel';
import {
  computeEdgeF1,
  computeHistogram,
  computeIoU,
  computeMAE,
  computePSNR,
  runNMS,
} from '../lib/metrics';
import { buildPath, parsePath } from '../hooks/useRouter';
import { pythonCNN } from '../lib/pythonCode';
import {
  generateSaltPepperChallengePair,
  generateUnit1ChallengePair,
} from '../lib/sampleImages';
import { UNIT1_PASS_PSNR } from '../units/unit1/Unit1Challenge';
import { CHALLENGE_A_PASS_PSNR, CHALLENGE_B_PASS_F1 } from '../units/unit3/Unit3Challenge';
import { UNIT5_PASS_IOU, UNIT5_TARGET_BOX } from '../units/unit5/Unit5Challenge';
import type { RgbaImage } from '../types/vision';

function makeSolid(w: number, h: number, v: number): RgbaImage {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  return { width: w, height: h, data };
}

function makeEdgeImage(w: number, h: number, edgeX: number): RgbaImage {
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

function median3x3(src: RgbaImage): RgbaImage {
  const { width: w, height: h, data } = src;
  const out = new Uint8ClampedArray(data.length);
  const vals = new Uint8Array(9);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        let k = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const sy = Math.max(0, Math.min(h - 1, y + dy));
          for (let dx = -1; dx <= 1; dx++) {
            const sx = Math.max(0, Math.min(w - 1, x + dx));
            vals[k++] = data[(sy * w + sx) * 4 + c] ?? 0;
          }
        }
        vals.sort();
        out[(y * w + x) * 4 + c] = vals[4] ?? 0;
      }
      out[(y * w + x) * 4 + 3] = 255;
    }
  }
  return { width: w, height: h, data: out };
}

describe('colour conversions', () => {
  it('computes BT.601 grayscale Y = 0.299R + 0.587G + 0.114B', () => {
    expect(rgbToGray(255, 0, 0)).toBe(76);
    expect(rgbToGray(0, 255, 0)).toBe(150);
    expect(rgbToGray(0, 0, 255)).toBe(29);
    expect(rgbToGray(255, 255, 255)).toBe(255);
    expect(rgbToGray(0, 0, 0)).toBe(0);
    expect(rgbToGray(100, 100, 100)).toBe(100);
  });

  it('converts RGB to OpenCV 8-bit HSV with H in [0, 179]', () => {
    expect(rgbToHsvOpenCV(255, 0, 0)).toEqual({ h: 0, s: 255, v: 255 });
    expect(rgbToHsvOpenCV(0, 255, 0)).toEqual({ h: 60, s: 255, v: 255 });
    expect(rgbToHsvOpenCV(0, 0, 255)).toEqual({ h: 120, s: 255, v: 255 });
    expect(rgbToHsvOpenCV(255, 255, 0)).toEqual({ h: 30, s: 255, v: 255 });
    expect(rgbToHsvOpenCV(0, 255, 255)).toEqual({ h: 90, s: 255, v: 255 });
    expect(rgbToHsvOpenCV(255, 0, 255)).toEqual({ h: 150, s: 255, v: 255 });
    expect(rgbToHsvOpenCV(128, 128, 128)).toEqual({ h: 0, s: 0, v: 128 });
    const almostRed = rgbToHsvOpenCV(255, 0, 2);
    expect(almostRed.h).toBeGreaterThanOrEqual(0);
    expect(almostRed.h).toBeLessThanOrEqual(179);
  });

  it('round-trips HSV back to RGB within ±3 per channel', () => {
    const samples: [number, number, number][] = [
      [220, 48, 90],
      [42, 196, 124],
      [56, 172, 244],
      [245, 202, 48],
      [115, 82, 68],
    ];
    for (const [r, g, b] of samples) {
      const hsv = rgbToHsvOpenCV(r, g, b);
      const [rr, gg, bb] = hsvOpenCVToRgb(hsv.h, hsv.s, hsv.v);
      expect(Math.abs(rr - r)).toBeLessThanOrEqual(3);
      expect(Math.abs(gg - g)).toBeLessThanOrEqual(3);
      expect(Math.abs(bb - b)).toBeLessThanOrEqual(3);
    }
  });

  it('clips negative values to 0 instead of taking abs', () => {
    expect(applyBrightnessContrastValue(20, 1.0, -50)).toBe(0);
    expect(applyBrightnessContrastValue(150, 2.0, 10)).toBe(255);
    expect(applyBrightnessContrastValue(50, 1.5, 10)).toBe(85);
    const img = {
      width: 2,
      height: 1,
      data: new Uint8ClampedArray([10, 100, 200, 255, 50, 150, 250, 255]),
    };
    const out = applyBrightnessContrast(img, 1.0, -40);
    expect(Array.from(out.data)).toEqual([0, 60, 160, 255, 10, 110, 210, 255]);
  });

  it('equalises luminance only on colour images and preserves pixel count', () => {
    const img = {
      width: 4,
      height: 1,
      data: new Uint8ClampedArray([
        80, 90, 100, 255,
        90, 100, 110, 255,
        100, 110, 120, 255,
        110, 120, 130, 255,
      ]),
    };
    const eq = equalizeHistogramLuminance(img);
    const h = computeHistogram(eq);
    expect(h.y.reduce((a, b) => a + b, 0)).toBe(4);
    expect(rgbToGray(eq.data[0] ?? 0, eq.data[1] ?? 0, eq.data[2] ?? 0)).toBeLessThanOrEqual(5);
    expect(rgbToGray(eq.data[12] ?? 0, eq.data[13] ?? 0, eq.data[14] ?? 0)).toBeGreaterThanOrEqual(250);
  });
});

describe('kernel math & BORDER_REFLECT_101', () => {
  it('matches OpenCV BORDER_REFLECT_101 index reflection', () => {
    expect(reflect101(-1, 8)).toBe(1);
    expect(reflect101(-2, 8)).toBe(2);
    expect(reflect101(0, 8)).toBe(0);
    expect(reflect101(7, 8)).toBe(7);
    expect(reflect101(8, 8)).toBe(6);
    expect(reflect101(9, 8)).toBe(5);
  });

  it('normalizes non-zero-sum kernels and leaves zero-sum kernels unchanged', () => {
    const box = getKernelPreset('box', 3);
    const normBox = normalizeKernel(box, true);
    expect(normBox.reduce((a, b) => a + b, 0)).toBeCloseTo(1.0, 6);
    expect(normBox[0]).toBeCloseTo(1 / 9, 6);
    const zeroSum = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
    expect(normalizeKernel(zeroSum, true)).toEqual(zeroSum);
  });

  it('flips asymmetric kernels 180° for convolution vs correlation', () => {
    const emboss = getKernelPreset('emboss', 3);
    const flipped = flipKernel180(emboss);
    expect(flipped[0]).toBe(emboss[8]);
    expect(flipped[8]).toBe(emboss[0]);
    expect(flipped[1]).toBe(emboss[7]);

    const img = { width: 5, height: 5, data: new Uint8ClampedArray(25 * 4) };
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const v = x * 30 + y * 20;
        const i = (y * 5 + x) * 4;
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
    }
    expect(computePixelStepThrough(img, 2, 2, 3, emboss, false, 'correlation').sum).not.toBe(
      computePixelStepThrough(img, 2, 2, 3, emboss, false, 'convolution').sum,
    );
    const gauss = getKernelPreset('gaussian', 3);
    expect(computePixelStepThrough(img, 2, 2, 3, gauss, true, 'correlation').sum).toBeCloseTo(
      computePixelStepThrough(img, 2, 2, 3, gauss, true, 'convolution').sum,
      6,
    );
  });

  it('identity kernel leaves image identical and flags reflected border cells at (0,0)', () => {
    const img = {
      width: 3,
      height: 3,
      data: new Uint8ClampedArray([
        10, 10, 10, 255, 20, 20, 20, 255, 30, 30, 30, 255,
        40, 40, 40, 255, 50, 50, 50, 255, 60, 60, 60, 255,
        70, 70, 70, 255, 80, 80, 80, 255, 90, 90, 90, 255,
      ]),
    };
    expect(
      Array.from(applyFilter2DReference(img, 3, getKernelPreset('identity', 3), false, 'correlation').data),
    ).toEqual(Array.from(img.data));
    const step = computePixelStepThrough(img, 0, 0, 3, getKernelPreset('box', 3), true, 'correlation');
    expect(step.cells[0]?.wasBorderReflected).toBe(true);
    expect(step.cells[0]?.imgX).toBe(1);
    expect(step.cells[0]?.imgY).toBe(1);
    expect(step.cells[4]?.wasBorderReflected).toBe(false);
    expect(step.clampedOutput).toBe(37);
  });

  it('emits matching CNN filter matrices in pythonCNN snippets', () => {
    expect(pythonCNN({ filter: 'edge_h', activation: 'relu', pool: 'max', poolSize: 2 })).toContain(
      '[[-1, -2, -1], [0, 0, 0], [1, 2, 1]]',
    );
    expect(pythonCNN({ filter: 'sharpen', activation: 'none', pool: 'none', poolSize: 2 })).toContain(
      '[[0, -1, 0], [-1, 5, -1], [0, -1, 0]]',
    );
    expect(pythonCNN({ filter: 'laplacian', activation: 'sigmoid', pool: 'avg', poolSize: 4 })).toContain(
      '[[0, 1, 0], [1, -4, 1], [0, 1, 0]]',
    );
  });
});

describe('metrics, IoU, and NMS', () => {
  it('computes MAE and PSNR correctly', () => {
    const a = makeSolid(4, 4, 100);
    expect(computeMAE(a, makeSolid(4, 4, 100))).toBe(0);
    expect(computePSNR(a, makeSolid(4, 4, 100))).toBe(Infinity);
    expect(computeMAE(a, makeSolid(4, 4, 110))).toBe(10);
    expect(computePSNR(a, makeSolid(4, 4, 110))).toBeCloseTo(28.1308, 3);
  });

  it('scores identical and 1-px shifted edges as F1=1.0 with 1-px tolerance', () => {
    const target = makeEdgeImage(16, 16, 8);
    expect(computeEdgeF1(makeEdgeImage(16, 16, 8), target, 1).f1).toBeCloseTo(1.0, 6);
    expect(computeEdgeF1(makeEdgeImage(16, 16, 9), target, 1).f1).toBeCloseTo(1.0, 6);
    expect(computeEdgeF1(makeEdgeImage(16, 16, 9), target, 0).f1).toBeCloseTo(0.0, 6);
    expect(computeEdgeF1(makeEdgeImage(16, 16, 11), target, 1).f1).toBeCloseTo(0.0, 6);
  });

  it('computes exact IoU and suppresses overlaps via greedy NMS', () => {
    const a = { x: 0, y: 0, w: 100, h: 100 };
    expect(computeIoU(a, a).iou).toBeCloseTo(1.0, 6);
    expect(computeIoU(a, { x: 200, y: 200, w: 50, h: 50 }).iou).toBe(0);
    const ov = computeIoU(a, { x: 50, y: 0, w: 100, h: 100 });
    expect(ov.intersectionArea).toBe(5000);
    expect(ov.unionArea).toBe(15000);
    expect(ov.iou).toBeCloseTo(1 / 3, 6);

    const kept = runNMS(
      [
        { x: 10, y: 10, w: 100, h: 100, score: 0.9 },
        { x: 15, y: 15, w: 100, h: 100, score: 0.75 },
        { x: 220, y: 20, w: 80, h: 80, score: 0.6 },
      ],
      0.5,
    );
    expect(kept.map((b) => b.score)).toEqual([0.9, 0.6]);
  });
});

describe('URL router', () => {
  it('parses and builds home, unit, and topic routes', () => {
    expect(parsePath('/')).toEqual({ page: 'home' });
    expect(parsePath('/home')).toEqual({ page: 'home' });
    expect(parsePath('/unknown')).toEqual({ page: 'home' });
    expect(parsePath('/unit-1')).toEqual({ page: 'unit', unitId: 'unit1', tab: 'learn' });
    expect(parsePath('/unit-3/lab')).toEqual({ page: 'unit', unitId: 'unit3', tab: 'lab' });
    expect(parsePath('/unit-5/challenge/')).toEqual({ page: 'unit', unitId: 'unit5', tab: 'challenge' });
    expect(parsePath('/unit-2/invalid')).toEqual({ page: 'unit', unitId: 'unit2', tab: 'learn' });
    expect(parsePath('/unit-3/topic/canny')).toEqual({ page: 'topic', unitId: 'unit3', topicSlug: 'canny' });
    expect(parsePath('/unit-3/topic/nonexistent')).toEqual({ page: 'unit', unitId: 'unit3', tab: 'learn' });

    expect(buildPath({ page: 'home' })).toBe('/');
    expect(buildPath({ page: 'unit', unitId: 'unit4', tab: 'challenge' })).toBe('/unit-4/challenge');
    expect(buildPath({ page: 'topic', unitId: 'unit1', topicSlug: 'hsv' })).toBe('/unit-1/topic/hsv');
  });
});

describe('challenge calibration', () => {
  it('Unit 1: untouched fails, reference inverse passes comfortably', () => {
    const pair = generateUnit1ChallengePair(240, 180);
    expect(computePSNR(pair.washed, pair.clean)).toBeLessThan(UNIT1_PASS_PSNR - 8);
    expect(
      computePSNR(
        applyBrightnessContrast(pair.washed, pair.groundTruthAlpha, pair.groundTruthBeta),
        pair.clean,
      ),
    ).toBeGreaterThan(UNIT1_PASS_PSNR + 6);
  });

  it('Unit 3A: untouched & linear Gaussian fail, median 3×3 passes', () => {
    const pair = generateSaltPepperChallengePair(240, 180, 0.14);
    expect(computePSNR(pair.noisy, pair.clean)).toBeLessThan(CHALLENGE_A_PASS_PSNR - 9);
    expect(
      computePSNR(
        applyFilter2DReference(pair.noisy, 3, getKernelPreset('gaussian', 3), true, 'correlation'),
        pair.clean,
      ),
    ).toBeLessThan(CHALLENGE_A_PASS_PSNR - 2);
    expect(computePSNR(median3x3(pair.noisy), pair.clean)).toBeGreaterThan(CHALLENGE_A_PASS_PSNR + 1);
  });

  it('Unit 3B & Unit 5: F1 and IoU pass marks cleanly separate baseline from target', () => {
    const target = makeEdgeImage(32, 32, 16);
    const noisy = { width: 32, height: 32, data: new Uint8ClampedArray(32 * 32 * 4) };
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const i = (y * 32 + x) * 4;
        const v = (x + y) % 2 === 0 ? 255 : 0;
        noisy.data[i] = v;
        noisy.data[i + 1] = v;
        noisy.data[i + 2] = v;
        noisy.data[i + 3] = 255;
      }
    }
    expect(computeEdgeF1(noisy, target, 1).f1).toBeLessThan(CHALLENGE_B_PASS_F1 - 0.5);
    expect(computeEdgeF1(target, target, 1).f1).toBeGreaterThanOrEqual(CHALLENGE_B_PASS_F1);

    expect(computeIoU(UNIT5_TARGET_BOX, { x: 50, y: 120, w: 160, h: 90 }).iou).toBeLessThan(
      UNIT5_PASS_IOU - 0.5,
    );
    expect(computeIoU(UNIT5_TARGET_BOX, UNIT5_TARGET_BOX).iou).toBeGreaterThanOrEqual(UNIT5_PASS_IOU);
  });
});
