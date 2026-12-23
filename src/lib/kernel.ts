import type { FilterMode, KernelPreset, KernelSize, RgbaImage } from '../types/vision';
import { clampByte, rgbToGray } from './color';

export interface KernelPresetMeta {
  id: Exclude<KernelPreset, 'custom'>;
  label: string;
  description: string;
  defaultNormalize: boolean;
}

export const KERNEL_PRESETS: KernelPresetMeta[] = [
  {
    id: 'box',
    label: 'Box Blur',
    description: 'Uniform average of all neighbours.',
    defaultNormalize: true,
  },
  {
    id: 'gaussian',
    label: 'Gaussian',
    description: 'Weighted average emphasizing the center pixel.',
    defaultNormalize: true,
  },
  {
    id: 'sharpen',
    label: 'Sharpen',
    description: 'Amplifies the center relative to its neighbours.',
    defaultNormalize: false,
  },
  {
    id: 'emboss',
    label: 'Emboss',
    description: 'Directional derivative highlighting depth shifts.',
    defaultNormalize: false,
  },
  {
    id: 'identity',
    label: 'Identity',
    description: 'Leaves every pixel unchanged.',
    defaultNormalize: false,
  },
];

const PRESETS_3: Record<Exclude<KernelPreset, 'custom'>, number[]> = {
  box: [1, 1, 1, 1, 1, 1, 1, 1, 1],
  gaussian: [1, 2, 1, 2, 4, 2, 1, 2, 1],
  sharpen: [0, -1, 0, -1, 5, -1, 0, -1, 0],
  emboss: [-2, -1, 0, -1, 1, 1, 0, 1, 2],
  identity: [0, 0, 0, 0, 1, 0, 0, 0, 0],
};

const PRESETS_5: Record<Exclude<KernelPreset, 'custom'>, number[]> = {
  box: Array<number>(25).fill(1),
  gaussian: [
    1, 4, 6, 4, 1,
    4, 16, 24, 16, 4,
    6, 24, 36, 24, 6,
    4, 16, 24, 16, 4,
    1, 4, 6, 4, 1,
  ],
  sharpen: [
    0, 0, -1, 0, 0,
    0, -1, -2, -1, 0,
    -1, -2, 17, -2, -1,
    0, -1, -2, -1, 0,
    0, 0, -1, 0, 0,
  ],
  emboss: [
    -2, -1, -1, 0, 0,
    -1, -1, 0, 0, 1,
    -1, 0, 1, 0, 1,
    0, 0, 0, 1, 1,
    0, 0, 1, 1, 2,
  ],
  identity: [
    0, 0, 0, 0, 0,
    0, 0, 0, 0, 0,
    0, 0, 1, 0, 0,
    0, 0, 0, 0, 0,
    0, 0, 0, 0, 0,
  ],
};

export function getKernelPreset(preset: Exclude<KernelPreset, 'custom'>, size: KernelSize): number[] {
  return size === 3 ? [...PRESETS_3[preset]] : [...PRESETS_5[preset]];
}

export function kernelSum(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0);
}

/** Normalize kernel by its sum if sum != 0; otherwise return a copy unchanged. */
export function normalizeKernel(values: number[], normalize: boolean): number[] {
  if (!normalize) return [...values];
  const s = kernelSum(values);
  if (Math.abs(s) < 1e-9) return [...values];
  return values.map((v) => v / s);
}

/** Flip kernel 180° (rot90 twice) to turn OpenCV correlation into true mathematical convolution. */
export function flipKernel180(values: number[]): number[] {
  return [...values].reverse();
}

/** Prepare the exact kernel array sent to OpenCV `filter2D` (which performs correlation). */
export function prepareKernelForFilter2D(
  values: number[],
  normalize: boolean,
  mode: FilterMode,
): number[] {
  const norm = normalizeKernel(values, normalize);
  return mode === 'convolution' ? flipKernel180(norm) : norm;
}

/**
 * OpenCV `BORDER_REFLECT_101` index reflection: `gfedcb|abcdefgh|gfedcba`.
 * Matches `cv.BORDER_REFLECT_101` and `cv2.BORDER_REFLECT_101` identically.
 */
export function reflect101(idx: number, len: number): number {
  if (len <= 1) return 0;
  let i = idx;
  while (i < 0 || i >= len) {
    if (i < 0) i = -i;
    if (i >= len) i = 2 * len - 2 - i;
  }
  return i;
}

export interface StepThroughCell {
  ky: number;
  kx: number;
  imgX: number;
  imgY: number;
  wasBorderReflected: boolean;
  pixelValue: number;
  weight: number;
  product: number;
}

export interface StepThroughResult {
  centerX: number;
  centerY: number;
  size: KernelSize;
  mode: FilterMode;
  sum: number;
  clampedOutput: number;
  cells: StepThroughCell[];
}

/**
 * Computes the exact single-pixel arithmetic of `cv2.filter2D` on grayscale intensity,
 * using `BORDER_REFLECT_101`. When `mode === 'convolution'`, the kernel is flipped 180°
 * before multiplying, matching mathematical convolution.
 */
export function computePixelStepThrough(
  img: RgbaImage,
  centerX: number,
  centerY: number,
  size: KernelSize,
  rawValues: number[],
  normalize: boolean,
  mode: FilterMode,
): StepThroughResult {
  const radius = Math.floor(size / 2);
  const effectiveKernel = prepareKernelForFilter2D(rawValues, normalize, mode);
  const cells: StepThroughCell[] = [];
  let sum = 0;

  for (let ky = 0; ky < size; ky++) {
    for (let kx = 0; kx < size; kx++) {
      const targetX = centerX + (kx - radius);
      const targetY = centerY + (ky - radius);
      const imgX = reflect101(targetX, img.width);
      const imgY = reflect101(targetY, img.height);
      const idx = (imgY * img.width + imgX) * 4;
      const gray = rgbToGray(img.data[idx] ?? 0, img.data[idx + 1] ?? 0, img.data[idx + 2] ?? 0);
      const kIdx = ky * size + kx;
      const weight = effectiveKernel[kIdx] ?? 0;
      const product = gray * weight;
      sum += product;
      cells.push({
        ky,
        kx,
        imgX,
        imgY,
        wasBorderReflected: targetX !== imgX || targetY !== imgY,
        pixelValue: gray,
        weight,
        product,
      });
    }
  }

  return {
    centerX,
    centerY,
    size,
    mode,
    sum,
    clampedOutput: clampByte(sum),
    cells,
  };
}

/**
 * Pure reference 2D filter2D implementation (BORDER_REFLECT_101) for tests and parity checks.
 */
export function applyFilter2DReference(
  src: RgbaImage,
  size: KernelSize,
  rawValues: number[],
  normalize: boolean,
  mode: FilterMode,
): RgbaImage {
  const radius = Math.floor(size / 2);
  const k = prepareKernelForFilter2D(rawValues, normalize, mode);
  const out = new Uint8ClampedArray(src.data.length);

  for (let y = 0; y < src.height; y++) {
    for (let x = 0; x < src.width; x++) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      for (let ky = 0; ky < size; ky++) {
        const sy = reflect101(y + ky - radius, src.height);
        for (let kx = 0; kx < size; kx++) {
          const sx = reflect101(x + kx - radius, src.width);
          const w = k[ky * size + kx] ?? 0;
          const idx = (sy * src.width + sx) * 4;
          sr += (src.data[idx] ?? 0) * w;
          sg += (src.data[idx + 1] ?? 0) * w;
          sb += (src.data[idx + 2] ?? 0) * w;
        }
      }
      const oIdx = (y * src.width + x) * 4;
      out[oIdx] = clampByte(sr);
      out[oIdx + 1] = clampByte(sg);
      out[oIdx + 2] = clampByte(sb);
      out[oIdx + 3] = src.data[oIdx + 3] ?? 255;
    }
  }
  return { width: src.width, height: src.height, data: out };
}
