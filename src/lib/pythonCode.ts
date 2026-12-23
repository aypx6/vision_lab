import type {
  AdaptiveMode,
  BitwiseOp,
  CnnActivation,
  CnnFilter,
  CnnPool,
  ColorViewMode,
  ContourRetrieval,
  EdgeParams,
  FilterMode,
  FlipMode,
  GlobalThresholdVariant,
  HoughMode,
  KernelSize,
  MaskShape,
  MedianParams,
  MorphOp,
  MorphShape,
  ResizeInterp,
  ThresholdMethod,
  TransformKind,
} from '../types/vision';
import { normalizeKernel } from './kernel';

const HEADER = `import cv2
import numpy as np

# Load input.png (Note: cv2.imread returns BGR, not RGB!)
img = cv2.imread("input.png")
if img is None:
    raise FileNotFoundError("Could not load input.png")

# Match VisionLab's 1280 px max long-side downscaling
h, w = img.shape[:2]
long_side = max(h, w)
if long_side > 1280:
    scale = 1280 / long_side
    img = cv2.resize(img, (round(w * scale), round(h * scale)), interpolation=cv2.INTER_LINEAR)
`;

export function pythonColorSpace(mode: ColorViewMode): string {
  switch (mode) {
    case 'original':
      return `${HEADER}
# Convert BGR -> RGB if plotting with matplotlib
rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
cv2.imwrite("output.png", img)
`;
    case 'grayscale':
      return `${HEADER}
# OpenCV uses BT.601 luminance: Y = 0.299*R + 0.587*G + 0.114*B
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
cv2.imwrite("output.png", gray)
`;
    case 'r':
    case 'g':
    case 'b': {
      const chIndex = mode === 'b' ? 0 : mode === 'g' ? 1 : 2;
      const label = mode.toUpperCase();
      return `${HEADER}
# Remember: cv2.imread loads channels in B, G, R order (index 0=B, 1=G, 2=R)
out = np.zeros_like(img)
out[:, :, ${chIndex}] = img[:, :, ${chIndex}]  # Isolate ${label} channel
cv2.imwrite("output.png", out)
`;
    }
    case 'h':
    case 's':
    case 'v': {
      const chIndex = mode === 'h' ? 0 : mode === 's' ? 1 : 2;
      const extra =
        mode === 'h'
          ? '  # Scale 8-bit OpenCV Hue (0..179) to 0..255 for display\nout = np.round(hsv[:, :, 0].astype(np.float32) * (255.0 / 179.0)).astype(np.uint8)'
          : `out = hsv[:, :, ${chIndex}]  # Range: 0..255`;
      return `${HEADER}
# OpenCV 8-bit HSV conventions: H in [0, 179], S in [0, 255], V in [0, 255]
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
${extra}
cv2.imwrite("output.png", out)
`;
    }
    case 'hsv_false':
      return `${HEADER}
# Raw HSV tensor visualization (H scaled 0..179 -> 0..255)
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
vis = np.empty_like(hsv)
vis[:, :, 2] = np.round(hsv[:, :, 0].astype(np.float32) * (255.0 / 179.0)).astype(np.uint8)  # H -> R
vis[:, :, 1] = hsv[:, :, 1]  # S -> G
vis[:, :, 0] = hsv[:, :, 2]  # V -> B
cv2.imwrite("output.png", vis)
`;
  }
}

export function pythonBrightnessContrast(alpha: number, beta: number): string {
  return `${HEADER}
alpha = ${alpha.toFixed(2)}  # Contrast multiplier
beta = ${beta.toFixed(0)}      # Brightness offset

# Use np.clip (NOT cv2.convertScaleAbs, which takes abs() of negative values!)
out = np.clip(alpha * img.astype(np.float32) + beta, 0, 255).astype(np.uint8)
cv2.imwrite("output.png", out)
`;
}

export function pythonHistogram(equalize: boolean, isColor: boolean): string {
  if (!equalize) {
    return `${HEADER}
# Compute 256-bin luminance histogram (BT.601 Y)
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
hist = cv2.calcHist([gray], [0], None, [256], [0, 256])
print("Min/max intensity:", int(gray.min()), int(gray.max()))
cv2.imwrite("output.png", img)
`;
  }
  if (!isColor) {
    return `${HEADER}
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
out = cv2.equalizeHist(gray)
cv2.imwrite("output.png", out)
`;
  }
  return `${HEADER}
# Equalise luminance (Y) ONLY to preserve colour hue & saturation
ycrcb = cv2.cvtColor(img, cv2.COLOR_BGR2YCrCb)
y, cr, cb = cv2.split(ycrcb)
y_eq = cv2.equalizeHist(y)
out = cv2.cvtColor(cv2.merge([y_eq, cr, cb]), cv2.COLOR_YCrCb2BGR)
cv2.imwrite("output.png", out)
`;
}

function formatMatrix(values: number[], size: KernelSize): string {
  const rows: string[] = [];
  for (let r = 0; r < size; r++) {
    const slice = values.slice(r * size, (r + 1) * size);
    rows.push(`    [${slice.map((v) => Number(v.toFixed(4)).toString()).join(', ')}]`);
  }
  return `[\n${rows.join(',\n')},\n]`;
}

export function pythonKernel(
  size: KernelSize,
  values: number[],
  normalize: boolean,
  mode: FilterMode,
): string {
  const norm = normalizeKernel(values, normalize);
  const sum = values.reduce((a, b) => a + b, 0);
  const normLine =
    normalize && Math.abs(sum) > 1e-9
      ? `kernel = kernel / ${Number(sum.toFixed(4))}`
      : `# Normalization disabled (kernel sum = ${Number(sum.toFixed(4))})`;
  const flipLine =
    mode === 'convolution'
      ? `# True convolution: flip kernel 180° because cv2.filter2D computes correlation\nkernel_for_cv2 = np.flip(kernel, axis=(0, 1))`
      : `# cv2.filter2D computes cross-correlation (kernel is NOT flipped)\nkernel_for_cv2 = kernel`;

  return `${HEADER}
kernel = np.array(${formatMatrix(values, size)}, dtype=np.float32)
${normLine}
${flipLine}

# Explicit border mode matching VisionLab (cv2 default)
out = cv2.filter2D(
    img,
    ddepth=-1,  # keep uint8 with saturation
    kernel=kernel_for_cv2,
    borderType=cv2.BORDER_REFLECT_101,
)
# Effective top-left weight: ${Number(((mode === 'convolution' ? [...norm].reverse() : norm)[0] ?? 0).toFixed(4))}
cv2.imwrite("output.png", out)
`;
}

export function pythonMedian(params: MedianParams): string {
  return `${HEADER}
# Median filter removes salt-and-pepper noise while preserving sharp edges
# cv2.medianBlur internally uses border replication
out = cv2.medianBlur(img, ksize=${params.ksize})
cv2.imwrite("output.png", out)
`;
}

export function pythonEdges(params: EdgeParams): string {
  const blurBlock = params.preBlur
    ? `work = cv2.GaussianBlur(gray, (${params.blurKsize}, ${params.blurKsize}), 0, borderType=cv2.BORDER_REFLECT_101)`
    : `work = gray`;

  if (params.view === 'sobel') {
    return `${HEADER}
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
${blurBlock}

# Sobel gradient magnitude (ksize=${params.sobelKsize}, explicit BORDER_REFLECT_101)
gx = cv2.Sobel(work, cv2.CV_32F, 1, 0, ksize=${params.sobelKsize}, borderType=cv2.BORDER_REFLECT_101)
gy = cv2.Sobel(work, cv2.CV_32F, 0, 1, ksize=${params.sobelKsize}, borderType=cv2.BORDER_REFLECT_101)
mag = cv2.magnitude(gx, gy)
out = np.clip(mag / (mag.max() + 1e-6) * 255.0, 0, 255).astype(np.uint8)
cv2.imwrite("output.png", out)
`;
  }

  return `${HEADER}
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
${blurBlock}

# Canny hysteresis thresholds: low=${params.lowThreshold}, high=${params.highThreshold}
edges = cv2.Canny(work, threshold1=${params.lowThreshold}, threshold2=${params.highThreshold})
cv2.imwrite("output.png", edges)
`;
}

export function pythonThreshold(p: {
  method: ThresholdMethod;
  threshold: number;
  invert: boolean;
  variant: GlobalThresholdVariant;
  adaptiveMode: AdaptiveMode;
  blockSize: number;
  c: number;
}): string {
  if (p.method === 'otsu') {
    const flag = p.invert ? 'cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU' : 'cv2.THRESH_BINARY | cv2.THRESH_OTSU';
    return `${HEADER}
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
t_val, out = cv2.threshold(gray, 0, 255, ${flag})
print("Otsu threshold:", t_val)
cv2.imwrite("output.png", out)
`;
  }
  if (p.method === 'adaptive') {
    const am = p.adaptiveMode === 'mean' ? 'cv2.ADAPTIVE_THRESH_MEAN_C' : 'cv2.ADAPTIVE_THRESH_GAUSSIAN_C';
    const inv = p.invert ? 'cv2.THRESH_BINARY_INV' : 'cv2.THRESH_BINARY';
    return `${HEADER}
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
out = cv2.adaptiveThreshold(gray, 255, ${am}, ${inv}, blockSize=${p.blockSize}, C=${p.c})
cv2.imwrite("output.png", out)
`;
  }
  const flagMap: Record<GlobalThresholdVariant, string> = {
    binary: p.invert ? 'cv2.THRESH_BINARY_INV' : 'cv2.THRESH_BINARY',
    trunc: 'cv2.THRESH_TRUNC',
    tozero: p.invert ? 'cv2.THRESH_TOZERO_INV' : 'cv2.THRESH_TOZERO',
  };
  return `${HEADER}
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
_, out = cv2.threshold(gray, ${p.threshold}, 255, ${flagMap[p.variant]})
cv2.imwrite("output.png", out)
`;
}

export function pythonMask(p: {
  maskShape: MaskShape;
  bitwiseOp: BitwiseOp;
  radiusPct: number;
  centerXPct: number;
  centerYPct: number;
}): string {
  const drawBlock =
    p.maskShape === 'circle'
      ? `cv2.circle(mask, (cx, cy), r, 255, -1)`
      : p.maskShape === 'rect'
        ? `cv2.rectangle(mask, (cx - r, cy - r), (cx + r, cy + r), 255, -1)`
        : `cv2.circle(mask, (cx, cy), r, 255, -1)\ncv2.circle(mask, (cx, cy), max(2, int(r * 0.55)), 0, -1)`;
  const opBlock: Record<BitwiseOp, string> = {
    and: `out = cv2.bitwise_and(img, img, mask=mask)`,
    or: `out = cv2.bitwise_or(img, cv2.cvtColor(mask, cv2.COLOR_GRAY2BGR))`,
    xor: `out = cv2.bitwise_xor(img, cv2.cvtColor(mask, cv2.COLOR_GRAY2BGR))`,
    not: `inv = cv2.bitwise_not(mask)\nout = cv2.bitwise_or(cv2.bitwise_not(img, mask=mask), cv2.bitwise_and(img, img, mask=inv))`,
  };
  return `${HEADER}
h, w = img.shape[:2]
mask = np.zeros((h, w), dtype=np.uint8)
cx, cy = round(w * ${p.centerXPct / 100}), round(h * ${p.centerYPct / 100})
r = max(4, round(min(w, h) * ${p.radiusPct / 100}))
${drawBlock}

${opBlock[p.bitwiseOp]}
cv2.imwrite("output.png", out)
`;
}

export function pythonTransform(p: {
  kind: TransformKind;
  scale: number;
  interp: ResizeInterp;
  angle: number;
  tx: number;
  ty: number;
  flipMode: FlipMode;
  shear: number;
  perspective: number;
}): string {
  if (p.kind === 'resize') {
    const interpMap = { nearest: 'cv2.INTER_NEAREST', linear: 'cv2.INTER_LINEAR', cubic: 'cv2.INTER_CUBIC' };
    return `${HEADER}
h, w = img.shape[:2]
out = cv2.resize(img, (round(w * ${p.scale}), round(h * ${p.scale})), interpolation=${interpMap[p.interp]})
cv2.imwrite("output.png", out)
`;
  }
  if (p.kind === 'rotate') {
    return `${HEADER}
h, w = img.shape[:2]
M = cv2.getRotationMatrix2D((w / 2, h / 2), angle=${p.angle}, scale=${p.scale})
out = cv2.warpAffine(img, M, (w, h), borderMode=cv2.BORDER_CONSTANT, borderValue=(16, 13, 12))
cv2.imwrite("output.png", out)
`;
  }
  if (p.kind === 'translate') {
    return `${HEADER}
h, w = img.shape[:2]
M = np.array([[1.0, 0.0, ${p.tx}], [0.0, 1.0, ${p.ty}]], dtype=np.float32)
out = cv2.warpAffine(img, M, (w, h), borderMode=cv2.BORDER_CONSTANT, borderValue=(16, 13, 12))
cv2.imwrite("output.png", out)
`;
  }
  if (p.kind === 'flip') {
    const code = p.flipMode === 'horizontal' ? 1 : p.flipMode === 'vertical' ? 0 : -1;
    return `${HEADER}
out = cv2.flip(img, flipCode=${code})  # 1=horizontal, 0=vertical, -1=both
cv2.imwrite("output.png", out)
`;
  }
  if (p.kind === 'affine') {
    return `${HEADER}
h, w = img.shape[:2]
shear = ${p.shear}
pts1 = np.float32([[0, 0], [w - 1, 0], [0, h - 1]])
pts2 = np.float32([
    [max(0.0, shear * w * 0.4), h * 0.06],
    [w - 1 - max(0.0, -shear * w * 0.4), h * 0.02],
    [max(0.0, -shear * w * 0.4), h * 0.94],
])
M = cv2.getAffineTransform(pts1, pts2)
out = cv2.warpAffine(img, M, (w, h), borderMode=cv2.BORDER_CONSTANT, borderValue=(16, 13, 12))
cv2.imwrite("output.png", out)
`;
  }
  return `${HEADER}
h, w = img.shape[:2]
inset_x = w * ${p.perspective}
pts1 = np.float32([[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]])
pts2 = np.float32([[inset_x, h * ${p.perspective} * 0.35], [w - 1 - inset_x, h * ${p.perspective} * 0.35], [w - 1, h - 1], [0, h - 1]])
M = cv2.getPerspectiveTransform(pts1, pts2)
out = cv2.warpPerspective(img, M, (w, h), borderMode=cv2.BORDER_CONSTANT, borderValue=(16, 13, 12))
cv2.imwrite("output.png", out)
`;
}

export function pythonMorphology(p: {
  morphOp: MorphOp;
  shape: MorphShape;
  ksize: number;
  iterations: number;
  binarize: boolean;
}): string {
  const shapeMap = { rect: 'cv2.MORPH_RECT', ellipse: 'cv2.MORPH_ELLIPSE', cross: 'cv2.MORPH_CROSS' };
  const workBlock = p.binarize
    ? `gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)\n_, work = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)`
    : `work = img`;
  const opLine =
    p.morphOp === 'erode'
      ? `out = cv2.erode(work, se, iterations=${p.iterations})`
      : p.morphOp === 'dilate'
        ? `out = cv2.dilate(work, se, iterations=${p.iterations})`
        : `out = cv2.morphologyEx(work, cv2.MORPH_${p.morphOp.toUpperCase()}, se, iterations=${p.iterations})`;
  return `${HEADER}
se = cv2.getStructuringElement(${shapeMap[p.shape]}, (${p.ksize}, ${p.ksize}))
${workBlock}
${opLine}
cv2.imwrite("output.png", out)
`;
}

export function pythonContours(p: {
  useOtsu: boolean;
  threshold: number;
  minArea: number;
  approxEpsilonPct: number;
  retrieval: ContourRetrieval;
}): string {
  const retMap = { external: 'cv2.RETR_EXTERNAL', list: 'cv2.RETR_LIST', tree: 'cv2.RETR_TREE' };
  const thrLine = p.useOtsu
    ? `_, binary = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)`
    : `_, binary = cv2.threshold(blur, ${p.threshold}, 255, cv2.THRESH_BINARY)`;
  return `${HEADER}
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
blur = cv2.GaussianBlur(gray, (5, 5), 0, borderType=cv2.BORDER_REFLECT_101)
${thrLine}

contours, hierarchy = cv2.findContours(binary, ${retMap[p.retrieval]}, cv2.CHAIN_APPROX_SIMPLE)
out = img.copy()
for c in contours:
    if cv2.contourArea(c) < ${p.minArea}:
        continue
    peri = cv2.arcLength(c, True)
    approx = cv2.approxPolyDP(c, ${p.approxEpsilonPct / 100} * peri, True)
    x, y, bw, bh = cv2.boundingRect(approx)
    cv2.drawContours(out, [approx], -1, (255, 220, 56), 2)
    cv2.rectangle(out, (x, y), (x + bw, y + bh), (210, 106, 94), 1)
cv2.imwrite("output.png", out)
`;
}

export function pythonHough(p: {
  mode: HoughMode;
  lineThreshold: number;
  minLineLength: number;
  maxLineGap: number;
  dp: number;
  minDist: number;
  param2: number;
  minRadius: number;
  maxRadius: number;
}): string {
  if (p.mode === 'circles') {
    return `${HEADER}
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
blur = cv2.GaussianBlur(gray, (5, 5), 0, borderType=cv2.BORDER_REFLECT_101)
circles = cv2.HoughCircles(
    blur, cv2.HOUGH_GRADIENT, dp=${p.dp}, minDist=${p.minDist},
    param1=100, param2=${p.param2}, minRadius=${p.minRadius}, maxRadius=${p.maxRadius},
)
out = img.copy()
if circles is not None:
    for cx, cy, r in np.round(circles[0]).astype(int):
        cv2.circle(out, (cx, cy), r, (248, 189, 56), 2)
cv2.imwrite("output.png", out)
`;
  }
  return `${HEADER}
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 50, 150)
lines = cv2.HoughLinesP(edges, 1, np.pi / 180, threshold=${p.lineThreshold}, minLineLength=${p.minLineLength}, maxLineGap=${p.maxLineGap})
out = img.copy()
if lines is not None:
    for x1, y1, x2, y2 in lines[:, 0]:
        cv2.line(out, (x1, y1), (x2, y2), (153, 211, 52), 2)
cv2.imwrite("output.png", out)
`;
}

export function pythonTemplate(p: {
  tx: number;
  ty: number;
  tw: number;
  th: number;
  threshold: number;
}): string {
  return `${HEADER}
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
tpl = gray[${p.ty}:${p.ty + p.th}, ${p.tx}:${p.tx + p.tw}]
res = cv2.matchTemplate(gray, tpl, cv2.TM_CCOEFF_NORMED)

ys, xs = np.where(res >= ${p.threshold.toFixed(2)})
out = img.copy()
for x, y in zip(xs, ys):
    cv2.rectangle(out, (int(x), int(y)), (int(x) + ${p.tw}, int(y) + ${p.th}), (94, 197, 34), 2)
cv2.imwrite("output.png", out)
`;
}

const CNN_KERNELS: Record<CnnFilter, string> = {
  edge_v: '[[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]]',
  edge_h: '[[-1, -2, -1], [0, 0, 0], [1, 2, 1]]',
  edge_diag: '[[0, 1, 2], [-1, 0, 1], [-2, -1, 0]]',
  sharpen: '[[0, -1, 0], [-1, 5, -1], [0, -1, 0]]',
  blur: '[[1/9, 1/9, 1/9], [1/9, 1/9, 1/9], [1/9, 1/9, 1/9]]',
  laplacian: '[[0, 1, 0], [1, -4, 1], [0, 1, 0]]',
  custom: '[[0, 0, 0], [0, 1, 0], [0, 0, 0]]',
};

export function pythonCNN(p: {
  filter: CnnFilter;
  activation: CnnActivation;
  pool: CnnPool;
  poolSize: number;
}): string {
  const actLine =
    p.activation === 'relu'
      ? `act = np.maximum(0.0, conv)`
      : p.activation === 'leaky_relu'
        ? `act = np.where(conv >= 0, conv, 0.1 * conv)`
        : p.activation === 'sigmoid'
          ? `act = 1.0 / (1.0 + np.exp(-np.clip(conv * 4.0, -20, 20)))`
          : `act = conv`;
  const poolLine =
    p.pool === 'none'
      ? `pooled = act`
      : `h, w = act.shape[:2]\nph, pw = (h // ${p.poolSize}) * ${p.poolSize}, (w // ${p.poolSize}) * ${p.poolSize}\nblocks = act[:ph, :pw].reshape(ph // ${p.poolSize}, ${p.poolSize}, pw // ${p.poolSize}, ${p.poolSize})\npooled = blocks.${p.pool === 'max' ? 'max' : 'mean'}(axis=(1, 3))`;
  return `${HEADER}
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0
# Filter: ${p.filter}
kernel = np.array(${CNN_KERNELS[p.filter]}, dtype=np.float32)
conv = cv2.filter2D(gray, ddepth=cv2.CV_32F, kernel=kernel, borderType=cv2.BORDER_REFLECT_101)
${actLine}
${poolLine}
print("Feature map shape:", pooled.shape)
`;
}

export function pythonIoU(): string {
  return `def compute_iou(box_a, box_b):
    # Each box is (x, y, w, h)
    ax, ay, aw, ah = box_a
    bx, by, bw, bh = box_b
    x1, y1 = max(ax, bx), max(ay, by)
    x2, y2 = min(ax + aw, bx + bw), min(ay + ah, by + bh)
    inter = max(0, x2 - x1) * max(0, y2 - y1)
    union = aw * ah + bw * bh - inter
    return inter / union if union > 0 else 0.0

print("IoU:", compute_iou((40, 40, 120, 100), (80, 70, 120, 100)))
`;
}
