import type { UnitId } from '../types/vision';

export interface TopicParamRow {
  name: string;
  role: string;
  notes: string;
}

export interface TopicQuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface TopicArticle {
  slug: string;
  unitId: UnitId;
  title: string;
  tagline: string;
  readTime: string;
  level: 'Beginner' | 'Intermediate' | 'Applied';
  overview: string;
  formula?: {
    expression: string;
    caption: string;
  };
  steps: string[];
  parameters: TopicParamRow[];
  code: string;
  outputNote: string;
  pros: string[];
  pitfalls: string[];
  tryInLabLabel: string;
}

export const TOPICS: TopicArticle[] = [
  // ================= UNIT 1 =================
  {
    slug: 'channels',
    unitId: 'unit1',
    title: 'Image Tensors, RGBA vs BGR & Pixel Coordinates',
    tagline: 'How images are stored as numeric arrays in HTML Canvas and OpenCV Python.',
    readTime: '3 min',
    level: 'Beginner',
    overview:
      'Every digital image is a matrix of numbers indexed by (row, column) = (y, x) starting at the top-left corner (0, 0). Each pixel holds 8-bit unsigned integers (uint8) from 0 to 255. Different libraries store colour channels in different orders — HTML Canvas uses RGBA while OpenCV Python loads images as BGR.',
    formula: {
      expression: 'img.shape = (height, width, channels)   |   pixel = img[y, x]',
      caption: 'Notice y (row) comes FIRST in NumPy/OpenCV indexing, followed by x (column).',
    },
    steps: [
      'Load the image into memory as a 3D uint8 array of height × width × channels.',
      'Access a single pixel with img[y, x] (row y, column x).',
      'Check channel order: Canvas = [R, G, B, A]; cv2.imread = [B, G, R].',
      'Convert explicitly (COLOR_RGBA2RGB or COLOR_BGR2RGB) before comparing or plotting.',
    ],
    parameters: [
      { name: 'R / G / B', role: 'Red, green, blue intensities', notes: 'Integer values from 0 (off) to 255 (full).' },
      { name: 'A (Alpha)', role: 'Opacity / transparency channel', notes: 'Present in Canvas & PNG with alpha; 255 = opaque.' },
      { name: 'dtype (uint8)', role: 'Unsigned 8-bit integer', notes: 'Wraps on overflow if you forget to cast to float32 before math.' },
    ],
    code: `import cv2

img = cv2.imread("input.png")       # Shape: (H, W, 3) in BGR order
h, w, c = img.shape
b, g, r = img[120, 160]             # Row y=120, Col x=160
print(f"Size: {w}x{h}, RGB=({r}, {g}, {b})")`,
    outputNote: 'Prints image dimensions and the RGB values at x=160, y=120 without swapping red and blue.',
    pros: [
      'Direct array slicing lets you inspect or edit any region instantly.',
      'Uniform uint8 memory layout is compact and SIMD/GPU-friendly.',
    ],
    pitfalls: [
      'Mixing up (x, y) vs [y, x] causes IndexError or transposed coordinates.',
      'Displaying a BGR OpenCV image in matplotlib makes reds look blue.',
    ],
    tryInLabLabel: 'Open Unit 1 Pixel Inspector',
  },
  {
    slug: 'grayscale',
    unitId: 'unit1',
    title: 'Grayscale Luminance Conversion (BT.601)',
    tagline: 'Why computers weight green more heavily than red and blue.',
    readTime: '3 min',
    level: 'Beginner',
    overview:
      'Grayscale collapses a 3-channel colour image into a single intensity channel (H, W). Instead of averaging (R+G+B)/3, OpenCV uses the perceptual BT.601 luminance formula because human eyes contain far more green-sensitive cones than blue-sensitive ones.',
    formula: {
      expression: 'Y = 0.299 · R + 0.587 · G + 0.114 · B',
      caption: 'Weights sum to exactly 1.000 so pure white (255, 255, 255) stays 255.',
    },
    steps: [
      'Read pixel values (R, G, B) at coordinate (x, y).',
      'Multiply each channel by its perceptual weight (0.299, 0.587, 0.114).',
      'Sum the weighted products and clamp/round to [0, 255] uint8.',
      'Repeat across every pixel to produce a 2D array of shape (H, W).',
    ],
    parameters: [
      { name: '0.299 (R)', role: 'Red luminance weight', notes: 'Moderate perceived brightness contribution.' },
      { name: '0.587 (G)', role: 'Green luminance weight', notes: 'Largest weight — eyes are most sensitive to green.' },
      { name: '0.114 (B)', role: 'Blue luminance weight', notes: 'Smallest weight — blue appears darkest to humans.' },
    ],
    code: `import cv2

img = cv2.imread("input.png")
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
cv2.imwrite("output.png", gray)`,
    outputNote: 'Outputs a single-channel 8-bit grayscale image 3× smaller in memory than BGR.',
    pros: [
      'Cuts memory and compute by 3× for edge detection, thresholding, and OCR.',
      'Matches human perception better than equal averaging.',
    ],
    pitfalls: [
      'Discard colour carefully — distinct hues with identical luminance (e.g., red vs green of same Y) look identical in gray.',
    ],
    tryInLabLabel: 'Compare R, G, B & Grayscale in Lab',
  },
  {
    slug: 'hsv',
    unitId: 'unit1',
    title: 'HSV Colour Space (OpenCV 8-bit Conventions)',
    tagline: 'Separating pure colour from lighting brightness for robust tracking.',
    readTime: '4 min',
    level: 'Beginner',
    overview:
      'In RGB, a shadow changes all three channels simultaneously, making simple colour thresholds fragile. HSV separates pigment (Hue), colour purity (Saturation), and brightness (Value). To fit Hue into a single byte (0–255), OpenCV halves the standard 0–359° circle to 0–179.',
    formula: {
      expression: 'H = round(H° / 2) ∈ [0, 179],   S = round(255 · Δ / max),   V = max',
      caption: 'Δ = max(R, G, B) − min(R, G, B). Red wraps around near both H=0 and H=179.',
    },
    steps: [
      'Compute max, min, and chroma Δ = max − min for each pixel.',
      'Set Value V = max and Saturation S = 255·Δ/max (0 when max is 0).',
      'Compute Hue angle H° (0–359°) based on which channel equals max.',
      'Divide H° by 2 and wrap 180 back to 0 so it fits in uint8.',
    ],
    parameters: [
      { name: 'H (0–179)', role: 'Hue (colour type)', notes: 'Red≈0/179, Yellow≈30, Green≈60, Cyan≈90, Blue≈120, Magenta≈150.' },
      { name: 'S (0–255)', role: 'Saturation (vividness)', notes: '0 = neutral gray/white; 255 = pure vivid pigment.' },
      { name: 'V (0–255)', role: 'Value (brightness)', notes: '0 = pure black; 255 = full brightness.' },
    ],
    code: `import cv2
import numpy as np

img = cv2.imread("input.png")
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
# Mask green pixels (OpenCV Hue around 60)
mask = cv2.inRange(hsv, np.array([45, 70, 50]), np.array([75, 255, 255]))
cv2.imwrite("green_mask.png", mask)`,
    outputNote: 'Produces a crisp binary mask isolating green objects even across shadows.',
    pros: [
      'Far more resilient to indoor/outdoor lighting shifts than RGB thresholds.',
      'Intuitive for humans to reason about pigment vs brightness.',
    ],
    pitfalls: [
      'Assuming Hue runs 0–360 in OpenCV misses every blue and magenta pixel!',
      'Red spans two separate bands (0–10 and 170–179), so combine two masks for red.',
    ],
    tryInLabLabel: 'Inspect H, S, V Channels in Lab',
  },
  {
    slug: 'brightness-contrast',
    unitId: 'unit1',
    title: 'Brightness, Contrast & Saturating Clipping',
    tagline: 'Linear gain-and-bias adjustment — and why convertScaleAbs can bite you.',
    readTime: '3 min',
    level: 'Beginner',
    overview:
      'Brightness adds a constant offset β to every pixel; contrast multiplies pixel spacing by a gain factor α. Performing the math in float32 and saturating with np.clip ensures negative results become 0 (black) and values above 255 become 255 (white).',
    formula: {
      expression: 'I_out = clip(α · I_in + β, 0, 255)',
      caption: 'Always compute in float32 first, clip to [0, 255], then cast back to uint8.',
    },
    steps: [
      'Cast the input image from uint8 to float32 to prevent wrap-around overflow.',
      'Multiply every pixel by contrast gain α and add brightness offset β.',
      'Clamp values below 0 to 0 and above 255 to 255 using np.clip.',
      'Cast back to uint8 for display or saving.',
    ],
    parameters: [
      { name: 'α (alpha)', role: 'Contrast multiplier', notes: 'α > 1 stretches contrast; 0 < α < 1 compresses it.' },
      { name: 'β (beta)', role: 'Brightness offset', notes: 'β > 0 brightens; β < 0 darkens (clips negatives to 0).' },
    ],
    code: `import cv2
import numpy as np

img = cv2.imread("input.png")
alpha, beta = 1.6, -40
# Do NOT use cv2.convertScaleAbs (it takes abs() of negative numbers!)
out = np.clip(alpha * img.astype(np.float32) + beta, 0, 255).astype(np.uint8)
cv2.imwrite("output.png", out)`,
    outputNote: 'Boosts contrast while cleanly crushing negative dark values to pure black (0).',
    pros: [
      'Fast, predictable, exact inverse possible for unclipped linear compression.',
    ],
    pitfalls: [
      'cv2.convertScaleAbs(img, alpha=1, beta=-50) turns intensity 20 into |-30| = 30 (bright!) instead of 0.',
      'Uint8 wrap-around turns 250 + 20 into 14 (black speck!).',
    ],
    tryInLabLabel: 'Test α & β Live in Lab',
  },
  {
    slug: 'histogram',
    unitId: 'unit1',
    title: 'Histograms & Luminance-Only Equalisation',
    tagline: 'Spreading clustered brightness levels across 0–255 without warping colour.',
    readTime: '4 min',
    level: 'Beginner',
    overview:
      'An image histogram counts how many pixels fall into each brightness bin (0–255). Histogram equalisation uses the cumulative distribution function (CDF) to spread narrow, low-contrast distributions across the entire range. For colour images, always equalise luminance (Y in YCrCb) only.',
    formula: {
      expression: 'Y_eq = round((CDF(Y) − CDF_min) / (N − CDF_min) · 255)',
      caption: 'Equalising Y alone preserves chrominance (Cr, Cb) so hues stay faithful.',
    },
    steps: [
      'Convert colour BGR image into YCrCb space and split into Y, Cr, Cb.',
      'Compute the 256-bin histogram and CDF of the Y channel.',
      'Remap Y through cv2.equalizeHist(y) so the darkest bin maps to 0 and brightest to 255.',
      'Merge [y_eq, cr, cb] back and convert YCrCb → BGR.',
    ],
    parameters: [
      { name: 'CDF(Y)', role: 'Cumulative pixel count ≤ Y', notes: 'Monotonically non-decreasing curve from 0 to N.' },
      { name: 'Y channel', role: 'Luminance plane in YCrCb', notes: 'Separates brightness from colour information.' },
    ],
    code: `import cv2

img = cv2.imread("input.png")
ycrcb = cv2.cvtColor(img, cv2.COLOR_BGR2YCrCb)
y, cr, cb = cv2.split(ycrcb)
y_eq = cv2.equalizeHist(y)
out = cv2.cvtColor(cv2.merge([y_eq, cr, cb]), cv2.COLOR_YCrCb2BGR)
cv2.imwrite("output.png", out)`,
    outputNote: 'Enhances global contrast sharply while preserving natural hues and skin tones.',
    pros: [
      'Parameter-free automatic contrast boost for hazy, medical, or flat imagery.',
    ],
    pitfalls: [
      'Equalising R, G, B separately shifts colours unpredictably.',
      'Can amplify background noise in flat, nearly constant regions.',
    ],
    tryInLabLabel: 'Toggle Equalisation in Lab',
  },

  // ================= UNIT 2 =================
  {
    slug: 'thresholding',
    unitId: 'unit2',
    title: 'Global, Otsu & Adaptive Thresholding',
    tagline: 'Turning grayscale pixels into clean binary masks under even or shadowed lighting.',
    readTime: '4 min',
    level: 'Beginner',
    overview:
      'Thresholding classifies pixels as foreground (255) or background (0). Global thresholding uses one fixed cutoff T, Otsu chooses T automatically from a bimodal histogram, and Adaptive thresholding computes a fresh local cutoff for every pixel to defeat uneven shadows.',
    formula: {
      expression: 'Adaptive: T(x, y) = μ_block(x, y) − C',
      caption: 'Each pixel is compared against the local mean or Gaussian-weighted average around it.',
    },
    steps: [
      'Convert the input image to grayscale.',
      'Choose Global (fixed T), Otsu (automatic bimodal T), or Adaptive (local window).',
      'For Adaptive, pick an odd blockSize large enough to cover a stroke plus background.',
      'Subtract a small constant C so flat paper stays cleanly white (or black if inverted).',
    ],
    parameters: [
      { name: 'threshold (T)', role: 'Manual cutoff (0–255)', notes: 'Used in global thresholding only.' },
      { name: 'blockSize', role: 'Local window size (odd)', notes: 'Must be ≥ 3 and odd (e.g., 15, 25, 35).' },
      { name: 'C', role: 'Constant offset', notes: 'Higher C suppresses faint background grain.' },
    ],
    code: `import cv2

gray = cv2.imread("input.png", cv2.IMREAD_GRAYSCALE)
_, otsu = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
adapt = cv2.adaptiveThreshold(
    gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 25, 8
)
cv2.imwrite("adaptive.png", adapt)`,
    outputNote: 'Otsu succeeds on evenly lit scans; Adaptive extracts crisp text even across strong shadows.',
    pros: ['Extremely fast and foundational for OCR, contours, and industrial inspection.'],
    pitfalls: ['A single global threshold fails completely when a shadow makes dark background darker than lit foreground.'],
    tryInLabLabel: 'Compare Global, Otsu & Adaptive',
  },
  {
    slug: 'masking',
    unitId: 'unit2',
    title: 'Binary Masking & Bitwise Operations',
    tagline: 'Using 0/255 stencils with AND, OR, NOT, and XOR to isolate regions of interest.',
    readTime: '3 min',
    level: 'Beginner',
    overview:
      'A binary mask acts like a painter’s stencil: white (255) pixels stay active while black (0) pixels are excluded. OpenCV’s bitwise operators combine images pixel-by-pixel with the mask for ROI isolation, overlays, and difference tests.',
    formula: {
      expression: 'AND: I & M    OR: I | M    XOR: I ^ M    NOT: ~I',
      caption: 'Bitwise operations act identically across all channels of aligned uint8 images.',
    },
    steps: [
      'Create an empty single-channel mask: np.zeros((h, w), dtype=np.uint8).',
      'Draw the ROI shape (circle, rectangle, or polygon) filled with 255.',
      'Apply cv2.bitwise_and(img, img, mask=mask) to keep only the ROI.',
      'Try OR, XOR, or masked NOT for compositing or inversion effects.',
    ],
    parameters: [
      { name: 'mask', role: 'Single-channel uint8 stencil', notes: 'Must match input image (H, W) exactly.' },
      { name: 'bitwise_and', role: 'ROI extraction', notes: 'Zeros out pixels outside the mask.' },
      { name: 'bitwise_xor', role: 'Toggle / invert under mask', notes: 'Useful for visualising overlapping mask changes.' },
    ],
    code: `import cv2
import numpy as np

img = cv2.imread("input.png")
h, w = img.shape[:2]
mask = np.zeros((h, w), dtype=np.uint8)
cv2.circle(mask, (w // 2, h // 2), min(w, h) // 3, 255, -1)
roi = cv2.bitwise_and(img, img, mask=mask)
cv2.imwrite("roi.png", roi)`,
    outputNote: 'Keeps only the circular center region and sets surrounding pixels to black.',
    pros: ['Zero floating-point math — blazing fast even on high-res video streams.'],
    pitfalls: ['Mask shape mismatch raises cv2.error; ensure mask is 2D uint8 (no colour channels).'],
    tryInLabLabel: 'Test Masks & Bitwise Ops',
  },
  {
    slug: 'transforms',
    unitId: 'unit2',
    title: 'Geometric Transforms, Interpolation & Warps',
    tagline: 'From resize and rotation to 3×3 perspective homographies.',
    readTime: '4 min',
    level: 'Intermediate',
    overview:
      'Geometric transforms relocate pixels via coordinate mappings. Affine transforms (2×3 matrices) preserve parallel lines — covering translation, scaling, rotation, and shear. Perspective transforms (3×3 homographies) capture 3D tilt so slanted documents become flat rectangles.',
    formula: {
      expression: '[x′, y′, 1]ᵀ = H · [x, y, 1]ᵀ',
      caption: 'Use 3 point pairs for getAffineTransform and 4 point pairs for getPerspectiveTransform.',
    },
    steps: [
      'Choose the transform type: resize, flip, affine (rotate/shift/shear), or perspective.',
      'Build the transformation matrix M (2×3) or H (3×3).',
      'Pick interpolation (NEAREST for masks, LINEAR for speed, CUBIC for quality).',
      'Warp pixels with an explicit borderMode / borderValue.',
    ],
    parameters: [
      { name: 'INTER_NEAREST', role: 'Closest neighbour copy', notes: 'Preserves exact discrete values in binary/label masks.' },
      { name: 'INTER_LINEAR', role: '2×2 bilinear average', notes: 'Default balanced choice for resizing & warps.' },
      { name: 'INTER_CUBIC', role: '4×4 bicubic spline', notes: 'Sharpest smooth gradients when upscaling photos.' },
    ],
    code: `import cv2

img = cv2.imread("input.png")
h, w = img.shape[:2]
M = cv2.getRotationMatrix2D((w / 2, h / 2), angle=18, scale=1.0)
rotated = cv2.warpAffine(img, M, (w, h), borderValue=(16, 13, 12))
cv2.imwrite("rotated.png", rotated)`,
    outputNote: 'Rotates the image around its center with consistent dark background padding.',
    pros: ['Unlocks document de-skewing, camera calibration, and ML data augmentation.'],
    pitfalls: ['Never use bilinear/cubic interpolation on segmentation masks — it invents invalid intermediate class IDs!'],
    tryInLabLabel: 'Explore Transforms in Lab',
  },

  // ================= UNIT 3 =================
  {
    slug: 'kernels',
    unitId: 'unit3',
    title: '2D Kernels: Correlation vs True Convolution',
    tagline: 'Sliding weight matrices across pixels — and the 180° flip difference.',
    readTime: '4 min',
    level: 'Intermediate',
    overview:
      'Spatial filtering replaces each pixel with a weighted sum of its neighbourhood. OpenCV’s filter2D computes cross-correlation (sliding K directly). True mathematical convolution rotates K by 180° first. Symmetric kernels (Box, Gaussian) match either way; asymmetric kernels (Emboss) flip direction.',
    formula: {
      expression: 'Correlation: (I ★ K)(x, y) = Σ I(x+i, y+j)·K(i, j)   |   Convolution: I ★ rot180(K)',
      caption: 'VisionLab uses cv2.BORDER_REFLECT_101 identically in the backend, step-through UI, and Python code.',
    },
    steps: [
      'Choose a 3×3 or 5×5 kernel matrix (Box, Gaussian, Sharpen, Emboss, or custom).',
      'Optionally normalise weights by their sum (skip if sum = 0).',
      'Flip the kernel 180° if computing true convolution.',
      'Slide over every pixel using BORDER_REFLECT_101 and clamp results to [0, 255].',
    ],
    parameters: [
      { name: 'normalize', role: 'Divide weights by sum', notes: 'Preserves overall image brightness for blur kernels.' },
      { name: 'borderType', role: 'Edge padding rule', notes: 'BORDER_REFLECT_101 mirrors pixels without repeating the edge pixel.' },
    ],
    code: `import cv2
import numpy as np

img = cv2.imread("input.png")
k = np.array([[-2, -1, 0], [-1, 1, 1], [0, 1, 2]], dtype=np.float32)
corr = cv2.filter2D(img, -1, k, borderType=cv2.BORDER_REFLECT_101)
conv = cv2.filter2D(img, -1, np.flip(k, (0, 1)), borderType=cv2.BORDER_REFLECT_101)`,
    outputNote: 'Emboss shadows reverse sides between corr and conv because the kernel is asymmetric.',
    pros: ['Single unified operation powers blurring, sharpening, embossing, and CNN layers.'],
    pitfalls: ['Forgetting to normalise a Box 5×5 kernel multiplies brightness by 25 and saturates the entire image white!'],
    tryInLabLabel: 'Step Through Pixels in Kernel Editor',
  },
  {
    slug: 'median',
    unitId: 'unit3',
    title: 'Median Filtering for Salt-and-Pepper Noise',
    tagline: 'Why sorting neighbours beats averaging when extreme outliers strike.',
    readTime: '3 min',
    level: 'Intermediate',
    overview:
      'Linear blurs average extreme black (0) and white (255) noise specks right into surrounding pixels, turning specks into smudges and softening edges. Median filtering sorts the pixel values in a k×k window and outputs the middle value, completely ignoring isolated outliers.',
    formula: {
      expression: 'I_out(x, y) = median({ I(x + i, y + j) : |i|, |j| ≤ r })',
      caption: 'A non-linear rank filter — cannot be written as a single convolution matrix.',
    },
    steps: [
      'Gather all k² intensities inside the odd k×k neighbourhood.',
      'Sort the list numerically from lowest to highest.',
      'Pick the exact middle element at index (k² − 1) / 2.',
    ],
    parameters: [
      { name: 'ksize', role: 'Odd window width/height', notes: '3×3 preserves finest details; larger sizes remove denser clusters.' },
    ],
    code: `import cv2

img = cv2.imread("input.png")
clean = cv2.medianBlur(img, ksize=3)
cv2.imwrite("clean.png", clean)`,
    outputNote: 'Removes isolated salt-and-pepper specks while keeping sharp object edges crisp.',
    pros: ['Huge PSNR advantage over Box/Gaussian blur on impulse noise.'],
    pitfalls: ['Large windows (e.g., 11×11) give images a flat painterly look and round sharp corners.'],
    tryInLabLabel: 'Try Median Blur in Lab',
  },
  {
    slug: 'morphology',
    unitId: 'unit3',
    title: 'Morphological Operations (Erode, Dilate, Open, Close)',
    tagline: 'Sculpting binary masks with structuring elements.',
    readTime: '3 min',
    level: 'Intermediate',
    overview:
      'Morphology probes a binary image with a small shape called a structuring element (rectangle, ellipse, or cross). Erosion shrinks white regions (removes specks); dilation expands them (closes gaps). Chaining them produces Opening, Closing, and Morphological Gradient.',
    formula: {
      expression: 'Open = dilate(erode(I))   |   Close = erode(dilate(I))   |   Grad = dilate(I) − erode(I)',
      caption: 'Open removes stray bright dots; Close fills small dark pinholes inside objects.',
    },
    steps: [
      'Create a structuring element with cv2.getStructuringElement(shape, (k, k)).',
      'Optional: binarise the image first with Otsu thresholding.',
      'Apply erode, dilate, or morphologyEx with the chosen iteration count.',
    ],
    parameters: [
      { name: 'shape', role: 'Structuring element geometry', notes: 'RECT, ELLIPSE (rounded), or CROSS.' },
      { name: 'iterations', role: 'Number of repeated passes', notes: 'More passes amplify shrinking/growing strength.' },
    ],
    code: `import cv2

gray = cv2.imread("input.png", cv2.IMREAD_GRAYSCALE)
_, bw = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
se = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
opened = cv2.morphologyEx(bw, cv2.MORPH_OPEN, se, iterations=1)`,
    outputNote: 'Cleans speckles while keeping major foreground objects nearly identical in size.',
    pros: ['Fast, deterministic cleanup step right before contour extraction.'],
    pitfalls: ['Applying too many iterations merges nearby separate objects or erases thin text strokes.'],
    tryInLabLabel: 'Open Morphology Lab',
  },
  {
    slug: 'sobel',
    unitId: 'unit3',
    title: 'Sobel Operator & Gradient Magnitude',
    tagline: 'Measuring how steeply brightness changes along horizontal and vertical axes.',
    readTime: '3 min',
    level: 'Intermediate',
    overview:
      'An edge is simply a rapid jump in pixel intensity. Sobel approximates the horizontal derivative (Gx) and vertical derivative (Gy) with smoothed finite-difference kernels, then combines them with the Pythagorean theorem to get total edge strength.',
    formula: {
      expression: 'G = √(G_x² + G_y²),    θ = atan2(G_y, G_x)',
      caption: 'Compute Sobel in CV_32F so negative derivatives aren’t truncated to 0!',
    },
    steps: [
      'Convert to grayscale and optionally apply a small Gaussian pre-blur.',
      'Compute Gx and Gy in float32 using cv2.Sobel.',
      'Combine with cv2.magnitude(gx, gy) and normalise to [0, 255] for display.',
    ],
    parameters: [
      { name: 'ksize (3 or 5)', role: 'Derivative kernel width', notes: '5×5 applies stronger smoothing than 3×3.' },
      { name: 'ddepth (CV_32F)', role: 'Output numeric type', notes: 'Prevents clipping negative edge slopes to zero.' },
    ],
    code: `import cv2

gray = cv2.imread("input.png", cv2.IMREAD_GRAYSCALE)
gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3, borderType=cv2.BORDER_REFLECT_101)
gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3, borderType=cv2.BORDER_REFLECT_101)
mag = cv2.normalize(cv2.magnitude(gx, gy), None, 0, 255, cv2.NORM_MINMAX).astype("uint8")`,
    outputNote: 'Produces a soft continuous edge-strength map bright along steep transitions.',
    pros: ['Preserves gradient strength AND direction θ (used internally by Canny & HOG).'],
    pitfalls: ['Running Sobel into uint8 drops half of all edges (negative bright-to-dark transitions)!'],
    tryInLabLabel: 'Compare Sobel & Canny in Lab',
  },
  {
    slug: 'canny',
    unitId: 'unit3',
    title: 'Canny Edge Detection (Step-by-Step)',
    tagline: 'How four simple stages turn gradients into razor-thin 1-px edge maps.',
    readTime: '4 min',
    level: 'Intermediate',
    overview:
      'Canny is the classic gold-standard edge detector because it suppresses noise, thins thick Sobel ridges down to single-pixel lines, and links faint connected edges via double-threshold hysteresis.',
    formula: {
      expression: 'G ≥ T_high → Strong   |   T_low ≤ G < T_high → Weak (kept if linked to Strong)',
      caption: 'A reliable starting rule of thumb is T_high ≈ 2× to 3× T_low.',
    },
    steps: [
      'Gaussian blur to suppress high-frequency sensor grain.',
      'Sobel gradient magnitude G and direction θ.',
      'Non-maximum suppression: discard pixels that aren’t local peaks along θ.',
      'Hysteresis thresholding: keep strong edges plus weak edges connected to strong ones.',
    ],
    parameters: [
      { name: 'threshold1 (T_low)', role: 'Lower link threshold', notes: 'Controls how far weak edge tails extend.' },
      { name: 'threshold2 (T_high)', role: 'Upper seed threshold', notes: 'Higher values keep only the strongest edges.' },
      { name: 'preBlur', role: 'Optional Gaussian smoothing', notes: 'Dramatically reduces false noise speckles.' },
    ],
    code: `import cv2

gray = cv2.imread("input.png", cv2.IMREAD_GRAYSCALE)
blur = cv2.GaussianBlur(gray, (5, 5), 0, borderType=cv2.BORDER_REFLECT_101)
edges = cv2.Canny(blur, threshold1=60, threshold2=150)
cv2.imwrite("edges.png", edges)`,
    outputNote: 'Clean binary edge image ready for Hough transforms or contour tracing.',
    pros: ['Single-pixel-wide, well-localised, connected contours with low false positives.'],
    pitfalls: ['Setting T_low too close to 0 without pre-blurring floods the map with texture noise.'],
    tryInLabLabel: 'Tune Canny Live in Lab',
  },

  // ================= UNIT 4 =================
  {
    slug: 'contours',
    unitId: 'unit4',
    title: 'Contours, Hierarchy & Polygon Approximation',
    tagline: 'Tracing object outlines to measure area, perimeter, vertices & shapes.',
    readTime: '4 min',
    level: 'Intermediate',
    overview:
      'Contours convert disconnected white blobs in a binary image into lists of boundary points. From each contour you can calculate area, perimeter, bounding box, circularity, and simplified polygon vertices (triangles, squares, rectangles).',
    formula: {
      expression: 'Circularity = 4π · Area / Perimeter²',
      caption: 'Perfect circles score 1.0; elongated rectangles and jagged blobs score lower.',
    },
    steps: [
      'Blur slightly and threshold into a binary mask (e.g., Otsu).',
      'Call cv2.findContours(binary, retrievalMode, cv2.CHAIN_APPROX_SIMPLE).',
      'Filter out tiny noise specks with cv2.contourArea(c) >= minArea.',
      'Simplify curves with cv2.approxPolyDP and draw bounding boxes.',
    ],
    parameters: [
      { name: 'RETR_EXTERNAL', role: 'Outer contours only', notes: 'Best for object counting when holes don’t matter.' },
      { name: 'minArea', role: 'Minimum blob area (px²)', notes: 'Filters out dust specks and JPEG noise.' },
      { name: 'approxEpsilon', role: 'Polygon simplification ε', notes: 'Percentage of perimeter allowed to deviate.' },
    ],
    code: `import cv2

gray = cv2.imread("input.png", cv2.IMREAD_GRAYSCALE)
_, bw = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
contours, _ = cv2.findContours(bw, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
big = [c for c in contours if cv2.contourArea(c) >= 250]
print("Counted objects:", len(big))`,
    outputNote: 'Prints the count of clean foreground objects larger than 250 px².',
    pros: ['Fast, interpretable measurements without needing any neural network.'],
    pitfalls: ['Touching objects merge into a single contour unless separated via erosion or watershed.'],
    tryInLabLabel: 'Inspect Contour Table in Lab',
  },
  {
    slug: 'hough',
    unitId: 'unit4',
    title: 'Hough Line & Circle Transforms',
    tagline: 'Finding geometric primitives even when edges are broken or noisy.',
    readTime: '4 min',
    level: 'Intermediate',
    overview:
      'Instead of connecting adjacent edge pixels, Hough transforms let every edge pixel vote in parameter space. Lines map to (ρ, θ) and circles map to (cx, cy, r). Peaks with high vote totals pinpoint clean lines and circles even across occlusions.',
    formula: {
      expression: 'ρ = x · cos(θ) + y · sin(θ)',
      caption: 'Collinear points in (x, y) become intersecting sinusoids in (ρ, θ) voting space.',
    },
    steps: [
      'Smooth the grayscale image and detect edges (Canny).',
      'Accumulate votes for candidate line segments (HoughLinesP) or circles (HoughCircles).',
      'Keep only peaks exceeding the vote threshold and geometric constraints.',
    ],
    parameters: [
      { name: 'threshold / param2', role: 'Minimum votes to detect', notes: 'Lower values find faint shapes but add false positives.' },
      { name: 'minLineLength', role: 'Shortest allowed segment', notes: 'Drops tiny broken edge fragments.' },
      { name: 'minRadius / maxRadius', role: 'Circle radius bounds', notes: 'Tight bounds dramatically speed up & clean detection.' },
    ],
    code: `import cv2
import numpy as np

gray = cv2.imread("input.png", cv2.IMREAD_GRAYSCALE)
edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 50, 150)
lines = cv2.HoughLinesP(edges, 1, np.pi / 180, 65, minLineLength=40, maxLineGap=10)`,
    outputNote: 'Returns endpoints (x1, y1, x2, y2) for every detected straight line segment.',
    pros: ['Tolerates gaps, partial occlusion, and moderate edge noise remarkably well.'],
    pitfalls: ['HoughCircles is sensitive to param2 and radius bounds — tune them together.'],
    tryInLabLabel: 'Test Hough Lines & Circles',
  },
  {
    slug: 'template-matching',
    unitId: 'unit4',
    title: 'Template Matching (TM_CCOEFF_NORMED)',
    tagline: 'Sliding a known patch across a scene to score every candidate location.',
    readTime: '3 min',
    level: 'Intermediate',
    overview:
      'Template matching compares a small reference crop T against every overlapping window in image I. Using TM_CCOEFF_NORMED centres both patches around zero mean and divides by energy, outputting a correlation map from −1 to +1 that handles mild brightness changes.',
    formula: {
      expression: 'R(x, y) = Σ T′ · I′ / √(Σ T′² · Σ I′²)',
      caption: 'Values near +1 indicate an exact match; NMS collapses adjacent high pixels into one box.',
    },
    steps: [
      'Extract the grayscale template patch T of size (th, tw).',
      'Run cv2.matchTemplate(gray, tpl, cv2.TM_CCOEFF_NORMED).',
      'Threshold positions where R(x, y) ≥ threshold.',
      'Apply greedy NMS so clustered pixels become one clean detection box.',
    ],
    parameters: [
      { name: 'threshold', role: 'Min correlation score', notes: 'Typically 0.75–0.90 for crisp repeating icons.' },
      { name: 'tpl (tx, ty, tw, th)', role: 'Source patch box', notes: 'Must be smaller than the search image.' },
    ],
    code: `import cv2
import numpy as np

gray = cv2.imread("input.png", cv2.IMREAD_GRAYSCALE)
tpl = gray[72:128, 72:128]
res = cv2.matchTemplate(gray, tpl, cv2.TM_CCOEFF_NORMED)
ys, xs = np.where(res >= 0.78)
print("Above-threshold pixels:", len(xs))`,
    outputNote: 'Locates every matching icon coordinate inside the scene.',
    pros: ['Zero training data required — works instantly from a single reference patch.'],
    pitfalls: ['Fails if target rotates or changes scale! Try multi-scale pyramids or feature matching (ORB/SIFT) when scale varies.'],
    tryInLabLabel: 'Explore Template Heatmap in Lab',
  },

  // ================= UNIT 5 =================
  {
    slug: 'cnn-layer',
    unitId: 'unit5',
    title: 'CNN Feature Maps (Conv → Activation → Pool)',
    tagline: 'Seeing how a single convolutional neural network block transforms an image.',
    readTime: '4 min',
    level: 'Applied',
    overview:
      'Every CNN stacks three simple building blocks: a 3×3 convolution filter (identical to Unit 3, except weights are learned from data), a non-linear activation like ReLU (zeroes negatives to create sparsity), and spatial pooling (downsamples H×W while keeping strong features).',
    formula: {
      expression: 'Y = Pool( σ( I ★ K ) )',
      caption: 'A 2×2 MaxPool reduces spatial shape from (H, W) to (H/2, W/2).',
    },
    steps: [
      'Normalize grayscale input into [0, 1] float32.',
      'Convolve with a 3×3 feature filter (e.g., vertical edge, diagonal, Laplacian).',
      'Pass through ReLU, Leaky ReLU, or Sigmoid activation.',
      'Downsample with 2×2 or 4×4 MaxPool / AvgPool to build translation tolerance.',
    ],
    parameters: [
      { name: 'filter', role: '3×3 kernel weights', notes: 'Early CNN layers naturally learn Gabor/Sobel-like edge filters.' },
      { name: 'activation', role: 'Non-linear gate', notes: 'ReLU sets negatives to 0, often achieving 40–70% sparsity.' },
      { name: 'pool / poolSize', role: 'Downsampling operator', notes: 'MaxPool keeps peak responses; AvgPool smooths them.' },
    ],
    code: `import cv2
import numpy as np

gray = cv2.imread("input.png", cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255.0
k = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=np.float32)
act = np.maximum(0.0, cv2.filter2D(gray, cv2.CV_32F, k))
h, w = (act.shape[0] // 2) * 2, (act.shape[1] // 2) * 2
pooled = act[:h, :w].reshape(h // 2, 2, w // 2, 2).max(axis=(1, 3))`,
    outputNote: 'Outputs a half-resolution feature map highlighting vertical edge activations.',
    pros: ['Connects classical image processing directly to modern deep vision architectures.'],
    pitfalls: ['Pooling loses fine pixel coordinates — segmentation networks use skip connections (U-Net) to recover them.'],
    tryInLabLabel: 'Visualise Live CNN Feature Maps',
  },
  {
    slug: 'iou',
    unitId: 'unit5',
    title: 'Intersection over Union (IoU)',
    tagline: 'The universal metric for grading bounding-box overlap.',
    readTime: '3 min',
    level: 'Applied',
    overview:
      'IoU quantifies how accurately a predicted bounding box covers a ground-truth box. It divides their overlapping area by their combined union area. IoU = 1.0 is a perfect fit; IoU = 0.0 means zero overlap.',
    formula: {
      expression: 'IoU(A, B) = Area(A ∩ B) / Area(A ∪ B)',
      caption: 'Area(A ∪ B) = Area(A) + Area(B) − Area(A ∩ B).',
    },
    steps: [
      'Find the intersection corners: x1 = max(ax, bx), y1 = max(ay, by), x2 = min(ax+aw, bx+bw), y2 = min(ay+ah, by+bh).',
      'Compute intersection area = max(0, x2 − x1) × max(0, y2 − y1).',
      'Compute union = aw·ah + bw·bh − intersection.',
      'Return intersection / union (0 if union is 0).',
    ],
    parameters: [
      { name: '0.50', role: 'PASCAL VOC threshold', notes: 'Standard loose threshold for counting a true positive.' },
      { name: '0.50:0.95', role: 'COCO mAP sweep', notes: 'Averages accuracy across strict localisation cutoffs.' },
    ],
    code: `def compute_iou(a, b):
    ax, ay, aw, ah = a
    bx, by, bw, bh = b
    ix = max(0, min(ax + aw, bx + bw) - max(ax, bx))
    iy = max(0, min(ay + ah, by + bh) - max(ay, by))
    inter = ix * iy
    union = aw * ah + bw * bh - inter
    return inter / union if union > 0 else 0.0`,
    outputNote: 'Returns a float from 0.0 (miss) to 1.0 (exact match).',
    pros: ['Scale-invariant — works identically for tiny pedestrians and huge trucks.'],
    pitfalls: ['Small boxes drop IoU much faster for the same 5 px shift than large boxes!'],
    tryInLabLabel: 'Drag Boxes in IoU Calculator',
  },
  {
    slug: 'nms',
    unitId: 'unit5',
    title: 'Object Detection & Non-Maximum Suppression',
    tagline: 'Collapsing duplicate overlapping bounding boxes into one crisp prediction.',
    readTime: '3 min',
    level: 'Applied',
    overview:
      'Modern object detectors predict thousands of candidate boxes, causing clusters of overlapping duplicates around each object. Greedy NMS sorts boxes by confidence, keeps the highest-scoring box, and deletes every lower-scoring box whose IoU with it meets or exceeds threshold τ.',
    formula: {
      expression: 'Suppress B_j  if  score(B_j) < score(B_top)  and  IoU(B_top, B_j) ≥ τ',
      caption: 'Typical NMS IoU thresholds range from 0.40 to 0.60 depending on crowding.',
    },
    steps: [
      'Drop candidate boxes below minScore confidence threshold.',
      'Sort remaining boxes in descending order of confidence score.',
      'Pop the highest-scoring box B_top and add it to kept detections.',
      'Remove any remaining box with IoU(B_top, B_j) ≥ τ, and repeat until empty.',
    ],
    parameters: [
      { name: 'nmsIou (τ)', role: 'Overlap suppression cutoff', notes: 'Lower τ suppresses more aggressively (can delete adjacent objects).' },
      { name: 'minScore', role: 'Confidence floor', notes: 'Removes weak background guesses before NMS runs.' },
    ],
    code: `def nms(boxes, iou_thresh=0.45):
    boxes = sorted(boxes, key=lambda b: b["score"], reverse=True)
    kept = []
    for cand in boxes:
        if all(compute_iou(cand["xywh"], k["xywh"]) < iou_thresh for k in kept):
            kept.append(cand)
    return kept`,
    outputNote: 'Returns one clean highest-confidence box per distinct detected object.',
    pros: ['Simple, fast, universal post-processing step across YOLO, SSD, and Faster R-CNN.'],
    pitfalls: ['In dense crowds, a too-low τ deletes real neighbouring people/cars standing close together.'],
    tryInLabLabel: 'Tune NMS Live in Lab',
  },
];

export function getTopicsForUnit(unitId: UnitId): TopicArticle[] {
  return TOPICS.filter((t) => t.unitId === unitId);
}

export function getTopicBySlug(unitId: UnitId, slug: string): TopicArticle | undefined {
  return TOPICS.find((t) => t.unitId === unitId && t.slug === slug);
}

export const TOPIC_QUIZZES: Record<string, TopicQuizQuestion[]> = {
  channels: [
    {
      question: 'In what channel order does Python’s cv2.imread("input.png") return a colour image?',
      options: ['RGB', 'RGBA', 'BGR', 'HSV'],
      answerIndex: 2,
      explanation: 'OpenCV loads colour images in BGR order, whereas HTML Canvas stores pixels as RGBA.',
    },
    {
      question: 'How do you access the pixel at horizontal x=160 and vertical y=120 in NumPy/OpenCV?',
      options: ['img[160, 120]', 'img[120, 160]', 'img.get(160, 120)', 'img(120, 160)'],
      answerIndex: 1,
      explanation: 'Image arrays have shape (height, width, channels), so row y comes before column x.',
    },
  ],
  grayscale: [
    {
      question: 'Which channel has the largest weight in BT.601 grayscale conversion?',
      options: ['Red (0.299)', 'Green (0.587)', 'Blue (0.114)', 'All equal (0.333)'],
      answerIndex: 1,
      explanation: 'Human eyes are most sensitive to green light, so BT.601 assigns 0.587 to green.',
    },
  ],
  hsv: [
    {
      question: 'What is the valid range of the 8-bit Hue (H) channel in OpenCV HSV?',
      options: ['0 to 360', '0 to 255', '0 to 179', '−180 to 180'],
      answerIndex: 2,
      explanation: 'OpenCV halves the 0–359° hue angle to 0–179 so it fits in a single uint8 byte.',
    },
  ],
  'brightness-contrast': [
    {
      question: 'Why should you use np.clip(alpha * I + beta, 0, 255) instead of cv2.convertScaleAbs?',
      options: [
        'convertScaleAbs is slower on CPU',
        'convertScaleAbs takes absolute values of negative numbers, turning dark pixels bright',
        'convertScaleAbs only works on grayscale images',
        'np.clip converts BGR to RGB automatically',
      ],
      answerIndex: 1,
      explanation: 'For pixel=20, α=1, β=−50: np.clip gives 0 (black), while convertScaleAbs gives |−30| = 30.',
    },
  ],
  histogram: [
    {
      question: 'When equalising a colour image, which channel should you equalise to keep colours natural?',
      options: ['R, G, and B separately', 'Luminance (Y) only in YCrCb', 'Hue (H) in HSV', 'Alpha (A)'],
      answerIndex: 1,
      explanation: 'Equalising Y alone boosts contrast while Cr and Cb preserve the original hues.',
    },
  ],
  thresholding: [
    {
      question: 'Which thresholding method handles a strong diagonal shadow across a scanned document?',
      options: ['Global binary with T=127', 'Otsu thresholding', 'Adaptive thresholding', 'THRESH_TRUNC'],
      answerIndex: 2,
      explanation: 'Adaptive thresholding computes a fresh local cutoff per pixel from its blockSize neighbourhood.',
    },
  ],
  masking: [
    {
      question: 'Which OpenCV bitwise call keeps image pixels only where mask == 255?',
      options: ['cv2.bitwise_or', 'cv2.bitwise_xor', 'cv2.bitwise_and', 'cv2.bitwise_not'],
      answerIndex: 2,
      explanation: 'bitwise_and(img, img, mask=mask) preserves pixels inside the white mask and zeros the rest.',
    },
  ],
  transforms: [
    {
      question: 'Which interpolation mode should you use when resizing a binary or class-label mask?',
      options: ['INTER_NEAREST', 'INTER_LINEAR', 'INTER_CUBIC', 'INTER_LANCZOS4'],
      answerIndex: 0,
      explanation: 'Nearest-neighbour never blends adjacent pixels, preventing invalid intermediate label values.',
    },
  ],
  kernels: [
    {
      question: 'What does cv2.filter2D compute by default?',
      options: [
        'True convolution (kernel flipped 180°)',
        'Cross-correlation (kernel NOT flipped)',
        'Median filtering',
        'Fourier transform multiplication',
      ],
      answerIndex: 1,
      explanation: 'filter2D computes cross-correlation. Flip the kernel 180° first to get true convolution.',
    },
  ],
  median: [
    {
      question: 'Why does a median filter beat Gaussian blur on salt-and-pepper noise?',
      options: [
        'It uses a larger kernel automatically',
        'Extreme 0/255 outliers sit at the ends when sorted and cannot shift the middle value',
        'It increases image contrast',
        'It converts RGB to HSV internally',
      ],
      answerIndex: 1,
      explanation: 'Sorting picks the middle intensity, discarding isolated black/white spikes without blurring edges.',
    },
  ],
  morphology: [
    {
      question: 'Which morphological operation removes small stray bright noise specks outside objects?',
      options: ['Closing (dilate → erode)', 'Opening (erode → dilate)', 'Dilation alone', 'Gradient'],
      answerIndex: 1,
      explanation: 'Erosion erases tiny bright specks first, then dilation restores the main objects back to size.',
    },
  ],
  sobel: [
    {
      question: 'Why should cv2.Sobel use ddepth=cv2.CV_32F instead of uint8?',
      options: [
        'uint8 drops negative bright-to-dark edge derivatives (clipping them to 0)',
        'CV_32F automatically runs Canny hysteresis',
        'Sobel cannot read uint8 inputs',
        'CV_32F makes edges 1 pixel wide',
      ],
      answerIndex: 0,
      explanation: 'Edges going from bright to dark have negative gradients; uint8 would clip half your edges to zero.',
    },
  ],
  canny: [
    {
      question: 'What happens to a weak edge pixel (T_low ≤ G < T_high) during Canny hysteresis?',
      options: [
        'Always discarded',
        'Always kept',
        'Kept only if connected to a strong edge pixel (G ≥ T_high)',
        'Inverted to black',
      ],
      answerIndex: 2,
      explanation: 'Hysteresis preserves faint continuations of true edges while rejecting isolated noise speckles.',
    },
  ],
  contours: [
    {
      question: 'What circularity score (4π · Area / Perimeter²) corresponds to a perfect circle?',
      options: ['0.25', '0.50', '0.785', '1.00'],
      answerIndex: 3,
      explanation: 'A circle encloses the maximum possible area for a given perimeter, achieving circularity = 1.0.',
    },
  ],
  hough: [
    {
      question: 'In HoughCircles, what happens when you lower param2?',
      options: [
        'Fewer, stricter circles are detected',
        'More circles are detected (including more false positives)',
        'The image is blurred more heavily',
        'Circle radii are doubled',
      ],
      answerIndex: 1,
      explanation: 'param2 is the accumulator vote threshold for circle centres; lowering it accepts weaker peaks.',
    },
  ],
  'template-matching': [
    {
      question: 'What is the main limitation of basic cv2.matchTemplate?',
      options: [
        'It only works on PNG images',
        'It is not invariant to rotation or scale changes',
        'It always returns negative scores',
        'It requires a GPU',
      ],
      answerIndex: 1,
      explanation: 'Correlation assumes the target appears at roughly the same scale and orientation as the template.',
    },
  ],
  'cnn-layer': [
    {
      question: 'What spatial output shape does a 2×2 MaxPool produce from a 480×640 feature map?',
      options: ['480×640', '240×320', '120×160', '960×1280'],
      answerIndex: 1,
      explanation: 'A 2×2 pooling window with stride 2 halves both height and width.',
    },
  ],
  iou: [
    {
      question: 'Two 100×100 boxes overlap on a 50×100 strip. What is their IoU?',
      options: ['0.500', '0.333', '0.250', '0.667'],
      answerIndex: 1,
      explanation: 'Intersection = 5,000; Union = 10,000 + 10,000 − 5,000 = 15,000; IoU = 5,000 / 15,000 ≈ 0.333.',
    },
  ],
  nms: [
    {
      question: 'In greedy NMS, what happens if the IoU threshold τ is set very low (e.g., 0.1)?',
      options: [
        'Duplicate boxes are never removed',
        'Aggressive suppression may delete valid neighbouring objects standing close together',
        'Confidence scores are multiplied by 2',
        'Only the lowest-scoring box is kept',
      ],
      answerIndex: 1,
      explanation: 'A very low τ suppresses any overlapping lower-scoring box, even if it belongs to a nearby object.',
    },
  ],
};

export function getQuizForTopic(slug: string): TopicQuizQuestion[] {
  return TOPIC_QUIZZES[slug] ?? [];
}
