import { describe, expect, it } from 'vitest';
import {
  applyFilter2DReference,
  computePixelStepThrough,
  flipKernel180,
  getKernelPreset,
  normalizeKernel,
  reflect101,
} from '../lib/kernel';
import { pythonCNN } from '../lib/pythonCode';

describe('kernel math & BORDER_REFLECT_101', () => {
  it('matches OpenCV BORDER_REFLECT_101 index reflection', () => {
    // Sequence: gfedcb | abcdefgh | gfedcba (len = 8)
    expect(reflect101(-1, 8)).toBe(1);
    expect(reflect101(-2, 8)).toBe(2);
    expect(reflect101(0, 8)).toBe(0);
    expect(reflect101(7, 8)).toBe(7);
    expect(reflect101(8, 8)).toBe(6);
    expect(reflect101(9, 8)).toBe(5);
  });

  it('normalizes kernels with non-zero sum and leaves zero-sum kernels unchanged', () => {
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

    // Asymmetric ramp image where correlation != convolution
    const img = {
      width: 5,
      height: 5,
      data: new Uint8ClampedArray(25 * 4),
    };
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

    const corr = computePixelStepThrough(img, 2, 2, 3, emboss, false, 'correlation');
    const conv = computePixelStepThrough(img, 2, 2, 3, emboss, false, 'convolution');
    expect(corr.sum).not.toBe(conv.sum);

    // Symmetric Gaussian MUST match identically in correlation and convolution
    const gauss = getKernelPreset('gaussian', 3);
    const corrG = computePixelStepThrough(img, 2, 2, 3, gauss, true, 'correlation');
    const convG = computePixelStepThrough(img, 2, 2, 3, gauss, true, 'convolution');
    expect(corrG.sum).toBeCloseTo(convG.sum, 6);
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
    const out = applyFilter2DReference(img, 3, getKernelPreset('identity', 3), false, 'correlation');
    expect(Array.from(out.data)).toEqual(Array.from(img.data));

    const step = computePixelStepThrough(img, 0, 0, 3, getKernelPreset('box', 3), true, 'correlation');
    expect(step.cells[0]?.wasBorderReflected).toBe(true);
    expect(step.cells[0]?.imgX).toBe(1);
    expect(step.cells[0]?.imgY).toBe(1);
    expect(step.cells[4]?.wasBorderReflected).toBe(false);
    expect(step.clampedOutput).toBe(37); // exact average of reflected 3x3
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
