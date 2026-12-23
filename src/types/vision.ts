export type UnitId = 'unit1' | 'unit2' | 'unit3' | 'unit4' | 'unit5';
export type TabId = 'learn' | 'lab' | 'challenge';

export type ImageSourceKind = 'sample' | 'upload' | 'webcam';

export interface RgbaImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface HsvPixel {
  /** OpenCV 8-bit Hue: 0..179 (half of 0..359°) */
  h: number;
  /** Saturation: 0..255 */
  s: number;
  /** Value: 0..255 */
  v: number;
}

export interface Box2D {
  x: number;
  y: number;
  w: number;
  h: number;
  score?: number;
  label?: string;
}

export type ColorViewMode =
  | 'original'
  | 'grayscale'
  | 'r'
  | 'g'
  | 'b'
  | 'h'
  | 's'
  | 'v'
  | 'hsv_false';

export type Unit1LabTool = 'inspector' | 'colorspace' | 'brightness' | 'histogram';

export type KernelSize = 3 | 5;
export type KernelPreset = 'box' | 'gaussian' | 'sharpen' | 'emboss' | 'identity' | 'custom';
export type FilterMode = 'correlation' | 'convolution';

export type Unit2LabTool = 'threshold' | 'mask' | 'transform';
export type ThresholdMethod = 'global' | 'adaptive' | 'otsu';
export type GlobalThresholdVariant = 'binary' | 'trunc' | 'tozero';
export type AdaptiveMode = 'mean' | 'gaussian';
export type MaskShape = 'circle' | 'rect' | 'ring';
export type BitwiseOp = 'and' | 'or' | 'not' | 'xor';
export type TransformKind = 'resize' | 'rotate' | 'translate' | 'flip' | 'affine' | 'perspective';
export type ResizeInterp = 'nearest' | 'linear' | 'cubic';
export type FlipMode = 'horizontal' | 'vertical' | 'both';

export type Unit3LabTool = 'kernel' | 'median' | 'morphology' | 'edges';
export type EdgeViewMode = 'canny' | 'sobel' | 'compare';
export type MorphOp = 'erode' | 'dilate' | 'open' | 'close' | 'gradient';
export type MorphShape = 'rect' | 'ellipse' | 'cross';

export type Unit4LabTool = 'contours' | 'hough' | 'template';
export type ContourRetrieval = 'external' | 'list' | 'tree';
export type HoughMode = 'lines' | 'circles';
export type TemplateView = 'boxes' | 'heatmap';

export type Unit5LabTool = 'cnn' | 'detect' | 'iou';
export type CnnFilter = 'edge_v' | 'edge_h' | 'edge_diag' | 'sharpen' | 'blur' | 'laplacian' | 'custom';
export type CnnActivation = 'relu' | 'leaky_relu' | 'sigmoid' | 'none';
export type CnnPool = 'max' | 'avg' | 'none';

export interface MedianParams {
  ksize: number; // odd 3..15
}

export interface EdgeParams {
  view: EdgeViewMode;
  lowThreshold: number;
  highThreshold: number;
  preBlur: boolean;
  blurKsize: number; // odd 3..9
  sobelKsize: 3 | 5;
}

export interface HistogramData {
  r: number[];
  g: number[];
  b: number[];
  y: number[];
}

export type ApiOpPayload =
  | {
      op: 'unit1_colorspace';
      mode: ColorViewMode;
    }
  | {
      op: 'unit1_brightness';
      alpha: number;
      beta: number;
    }
  | {
      op: 'unit1_histogram';
      equalize: boolean;
      colorInput: boolean;
    }
  | {
      op: 'unit2_threshold';
      method: ThresholdMethod;
      threshold: number;
      invert: boolean;
      variant: GlobalThresholdVariant;
      adaptiveMode: AdaptiveMode;
      blockSize: number;
      c: number;
    }
  | {
      op: 'unit2_mask';
      maskShape: MaskShape;
      bitwiseOp: BitwiseOp;
      radiusPct: number;
      centerXPct: number;
      centerYPct: number;
      showMaskOnly: boolean;
    }
  | {
      op: 'unit2_transform';
      kind: TransformKind;
      scale?: number;
      interp?: ResizeInterp;
      angle?: number;
      tx?: number;
      ty?: number;
      flipMode?: FlipMode;
      shear?: number;
      perspective?: number;
    }
  | {
      op: 'unit3_kernel';
      size: KernelSize;
      kernel: number[]; // already normalized & flipped if convolution
    }
  | {
      op: 'unit3_median';
      ksize: number;
    }
  | {
      op: 'unit3_morphology';
      morphOp: MorphOp;
      shape: MorphShape;
      ksize: number;
      iterations: number;
      binarize: boolean;
    }
  | {
      op: 'unit3_edges';
      view: EdgeViewMode;
      lowThreshold: number;
      highThreshold: number;
      preBlur: boolean;
      blurKsize: number;
      sobelKsize: 3 | 5;
    }
  | {
      op: 'unit3_canny_raw';
      lowThreshold: number;
      highThreshold: number;
      preBlur: boolean;
      blurKsize: number;
    }
  | {
      op: 'unit4_contours';
      useOtsu: boolean;
      threshold: number;
      minArea: number;
      approxEpsilonPct: number;
      retrieval: ContourRetrieval;
    }
  | {
      op: 'unit4_hough';
      mode: HoughMode;
      lineThreshold: number;
      minLineLength: number;
      maxLineGap: number;
      dp: number;
      minDist: number;
      param2: number;
      minRadius: number;
      maxRadius: number;
    }
  | {
      op: 'unit4_template';
      view: TemplateView;
      threshold: number;
      tx: number;
      ty: number;
      tw: number;
      th: number;
    }
  | {
      op: 'unit5_cnn';
      filter: CnnFilter;
      customKernel?: number[];
      activation: CnnActivation;
      pool: CnnPool;
      poolSize: 2 | 4;
    }
  | {
      op: 'unit5_detect';
      nmsIou: number;
      minScore: number;
      showSuppressed: boolean;
    };

export type BackendStatus = 'loading' | 'ready' | 'error';

export interface BackendHealth {
  status: string;
  backend: string;
  version: string;
}

export interface SampleImageDef {
  id: string;
  label: string;
  description: string;
  width: number;
  height: number;
}
