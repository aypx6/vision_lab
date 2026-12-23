import { describe, expect, it } from 'vitest';
import { applyBrightnessContrast } from '../lib/color';
import { applyFilter2DReference, getKernelPreset } from '../lib/kernel';
import { computeEdgeF1, computePSNR } from '../lib/metrics';
import {
  generateSaltPepperChallengePair,
  generateUnit1ChallengePair,
} from '../lib/sampleImages';
import { UNIT1_PASS_PSNR } from '../units/unit1/Unit1Challenge';
import { CHALLENGE_A_PASS_PSNR, CHALLENGE_B_PASS_F1 } from '../units/unit3/Unit3Challenge';
import type { RgbaImage } from '../types/vision';

/** Pure median filter matching cv2.medianBlur(ksize=3) to calibrate Challenge A in Node/jsdom. */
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

describe('challenge calibration', () => {
  it('Unit 1 challenge: untouched fails, reference inverse passes comfortably', () => {
    const pair = generateUnit1ChallengePair(240, 180);
    const baseline = computePSNR(pair.washed, pair.clean);
    const restored = applyBrightnessContrast(
      pair.washed,
      pair.groundTruthAlpha,
      pair.groundTruthBeta,
    );
    const refPsnr = computePSNR(restored, pair.clean);

    expect(baseline).toBeLessThan(UNIT1_PASS_PSNR - 8);
    expect(refPsnr).toBeGreaterThan(UNIT1_PASS_PSNR + 6);
  });

  it('Unit 3 Challenge A: untouched & linear Gaussian fail, median 3×3 passes', () => {
    const pair = generateSaltPepperChallengePair(240, 180, 0.14);
    const baseline = computePSNR(pair.noisy, pair.clean);
    const gauss = applyFilter2DReference(
      pair.noisy,
      3,
      getKernelPreset('gaussian', 3),
      true,
      'correlation',
    );
    const gaussPsnr = computePSNR(gauss, pair.clean);
    const med = median3x3(pair.noisy);
    const medPsnr = computePSNR(med, pair.clean);

    expect(baseline).toBeLessThan(CHALLENGE_A_PASS_PSNR - 9);
    expect(gaussPsnr).toBeLessThan(CHALLENGE_A_PASS_PSNR - 2);
    expect(medPsnr).toBeGreaterThan(CHALLENGE_A_PASS_PSNR + 1);
  });

  it('Unit 3 Challenge B: F1 pass mark cleanly separates blank/noisy from target match', () => {
    const target = {
      width: 32,
      height: 32,
      data: new Uint8ClampedArray(32 * 32 * 4),
    };
    const noisy = {
      width: 32,
      height: 32,
      data: new Uint8ClampedArray(32 * 32 * 4),
    };
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const i = (y * 32 + x) * 4;
        const isEdge = x === 16 ? 255 : 0;
        target.data[i] = isEdge;
        target.data[i + 1] = isEdge;
        target.data[i + 2] = isEdge;
        target.data[i + 3] = 255;

        const nVal = (x + y) % 2 === 0 ? 255 : 0;
        noisy.data[i] = nVal;
        noisy.data[i + 1] = nVal;
        noisy.data[i + 2] = nVal;
        noisy.data[i + 3] = 255;
      }
    }

    expect(computeEdgeF1(noisy, target, 1).f1).toBeLessThan(CHALLENGE_B_PASS_F1 - 0.5);
    expect(computeEdgeF1(target, target, 1).f1).toBeGreaterThanOrEqual(CHALLENGE_B_PASS_F1);
  });
});
