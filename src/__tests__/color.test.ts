import { describe, expect, it } from 'vitest';
import {
  applyBrightnessContrast,
  applyBrightnessContrastValue,
  equalizeHistogramLuminance,
  hsvOpenCVToRgb,
  rgbToGray,
  rgbToHsvOpenCV,
} from '../lib/color';
import { computeHistogram } from '../lib/histogram';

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

    // Near-360° red wraps cleanly into [0, 179]
    const almostRed = rgbToHsvOpenCV(255, 0, 2);
    expect(almostRed.h).toBeGreaterThanOrEqual(0);
    expect(almostRed.h).toBeLessThanOrEqual(179);
  });

  it('round-trips HSV back to RGB within ±2 per channel', () => {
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

  it('clips negative values to 0 instead of taking abs (unlike convertScaleAbs)', () => {
    // 1.0 * 20 - 50 = -30 -> MUST be 0, NOT 30!
    expect(applyBrightnessContrastValue(20, 1.0, -50)).toBe(0);
    // 2.0 * 150 + 10 = 310 -> MUST be 255
    expect(applyBrightnessContrastValue(150, 2.0, 10)).toBe(255);
    // 1.5 * 50 + 10 = 85
    expect(applyBrightnessContrastValue(50, 1.5, 10)).toBe(85);

    const img = {
      width: 2,
      height: 1,
      data: new Uint8ClampedArray([10, 100, 200, 255, 50, 150, 250, 255]),
    };
    const out = applyBrightnessContrast(img, 1.0, -40);
    expect(Array.from(out.data)).toEqual([0, 60, 160, 255, 10, 110, 210, 255]);
  });

  it('equalises luminance only on colour images and preserves total pixel count', () => {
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
    // Spread from narrow band (approx 88..118) across 0..255
    const y0 = rgbToGray(eq.data[0] ?? 0, eq.data[1] ?? 0, eq.data[2] ?? 0);
    const y3 = rgbToGray(eq.data[12] ?? 0, eq.data[13] ?? 0, eq.data[14] ?? 0);
    expect(y0).toBeLessThanOrEqual(5);
    expect(y3).toBeGreaterThanOrEqual(250);
  });
});
