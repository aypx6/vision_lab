import type { RgbaImage } from '../types/vision';

export const MAX_IMAGE_EDGE = 1280;
export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB
export const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/bmp', 'image/gif'];

export function computeScaledDimensions(
  width: number,
  height: number,
  maxEdge = MAX_IMAGE_EDGE,
): { width: number; height: number; wasScaled: boolean } {
  if (width <= 0 || height <= 0) {
    return { width: 1, height: 1, wasScaled: false };
  }
  const longSide = Math.max(width, height);
  if (longSide <= maxEdge) {
    return { width, height, wasScaled: false };
  }
  const scale = maxEdge / longSide;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    wasScaled: true,
  };
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return `Unsupported file type (${file.type || 'unknown'}). Upload a PNG, JPEG, WebP, BMP, or GIF image.`;
  }
  if (file.size === 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Image exceeds the 20 MB limit. Please pick a smaller file.';
  }
  return null;
}

export async function loadImageFile(file: File): Promise<{
  image: RgbaImage;
  originalWidth: number;
  originalHeight: number;
  wasScaled: boolean;
}> {
  const err = validateImageFile(file);
  if (err) throw new Error(err);

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode this image file. It may be corrupted.'));
      el.src = objectUrl;
    });

    const originalWidth = img.naturalWidth;
    const originalHeight = img.naturalHeight;
    if (originalWidth <= 0 || originalHeight <= 0) {
      throw new Error('Image has invalid dimensions.');
    }

    const { width, height, wasScaled } = computeScaledDimensions(originalWidth, originalHeight, MAX_IMAGE_EDGE);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');
    ctx.drawImage(img, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);
    return {
      image: { width, height, data: new Uint8ClampedArray(imageData.data) },
      originalWidth,
      originalHeight,
      wasScaled,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function drawRgbaToCanvas(canvas: HTMLCanvasElement, img: RgbaImage): void {
  if (canvas.width !== img.width) canvas.width = img.width;
  if (canvas.height !== img.height) canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const data = new Uint8ClampedArray(img.data.length);
  data.set(img.data);
  const imageData = new ImageData(data, img.width, img.height);
  ctx.putImageData(imageData, 0, 0);
}

export function captureVideoFrame(video: HTMLVideoElement, maxEdge = MAX_IMAGE_EDGE): RgbaImage | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (vw === 0 || vh === 0) return null;
  const { width, height } = computeScaledDimensions(vw, vh, maxEdge);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, width, height);
  const id = ctx.getImageData(0, 0, width, height);
  return { width, height, data: new Uint8ClampedArray(id.data) };
}
