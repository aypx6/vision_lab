import type { HistogramData, RgbaImage } from '../types/vision';
import { rgbToGray } from './color';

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
