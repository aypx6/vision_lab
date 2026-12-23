import { Activity, Cpu, Eye, ScanLine, Sliders } from 'lucide-react';
import type { UnitId } from '../types/vision';

export interface CurriculumModule {
  id: UnitId;
  slug: string;
  unitNumber: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  summary: string;
  duration: string;
  level: 'Beginner' | 'Intermediate' | 'Applied';
  outcomes: string[];
  accentText: string;
  accentBadge: string;
  accentBorder: string;
  icon: React.ComponentType<{ className?: string }>;
}

/** Single source of truth for Home page cards, sidebar navigation, URLs, and pagers. */
export const CURRICULUM: CurriculumModule[] = [
  {
    id: 'unit1',
    slug: 'unit-1',
    unitNumber: 1,
    title: 'Image Fundamentals',
    shortTitle: 'Image fundamentals',
    subtitle: 'Pixels, RGB/HSV, contrast, histograms',
    summary:
      'See how computers store photographs as uint8 matrices, inspect individual pixels, convert colour spaces accurately, and rescue poorly exposed images.',
    duration: '20 min',
    level: 'Beginner',
    outcomes: [
      'Inspect RGBA vs BGR channel layouts & HSV values',
      'Fix washed-out, dark & hazy shots with clipped α/β math',
      'Equalise luminance without distorting colours',
    ],
    accentText: 'text-indigo-400',
    accentBadge: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
    accentBorder: 'hover:border-indigo-500/50',
    icon: Eye,
  },
  {
    id: 'unit2',
    slug: 'unit-2',
    unitNumber: 2,
    title: 'Thresholding, Masking & Transforms',
    shortTitle: 'Thresholding & transforms',
    subtitle: 'Otsu, adaptive, masks, warps',
    summary:
      'Turn uneven real-world photos into crisp binary masks, isolate regions of interest with bitwise ops, and rectify geometry with affine & perspective warps.',
    duration: '25 min',
    level: 'Beginner',
    outcomes: [
      'Scan shadowed documents using adaptive thresholding',
      'Isolate target ROIs with circular masks & bitwise ops',
      'Compare nearest, linear & cubic resizing and warps',
    ],
    accentText: 'text-cyan-400',
    accentBadge: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
    accentBorder: 'hover:border-cyan-500/50',
    icon: Sliders,
  },
  {
    id: 'unit3',
    slug: 'unit-3',
    unitNumber: 3,
    title: 'Filtering, Edges & Morphology',
    shortTitle: 'Filtering & morphology',
    subtitle: 'Kernels, median, morph, Canny',
    summary:
      'Edit real convolution kernels pixel by pixel, remove dead-pixel noise without blurring edges, clean masks morphologically, and tune Canny vs Sobel.',
    duration: '30 min',
    level: 'Intermediate',
    outcomes: [
      'Trace correlation vs 180° flipped convolution math',
      'Eliminate 14% salt-and-pepper noise using median blur',
      'Match target edge maps with hysteresis F1 scoring',
    ],
    accentText: 'text-emerald-400',
    accentBadge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    accentBorder: 'hover:border-emerald-500/50',
    icon: ScanLine,
  },
  {
    id: 'unit4',
    slug: 'unit-4',
    unitNumber: 4,
    title: 'Contours, Hough & Template Matching',
    shortTitle: 'Contours & Hough',
    subtitle: 'Shapes, lines, template matching',
    summary:
      'Bridge the gap from pixels to structured geometry: measure contours, detect lines and circles via Hough voting, and locate repeated patches.',
    duration: '25 min',
    level: 'Intermediate',
    outcomes: [
      'Measure contour area, perimeter, vertices & shapes',
      'Detect lines & circles cleanly in Hough parameter space',
      'Count real objects while rejecting noise & debris',
    ],
    accentText: 'text-amber-400',
    accentBadge: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    accentBorder: 'hover:border-amber-500/50',
    icon: Activity,
  },
  {
    id: 'unit5',
    slug: 'unit-5',
    unitNumber: 5,
    title: 'CNNs, Detection & IoU',
    shortTitle: 'CNNs & detection',
    subtitle: 'Feature maps, NMS, IoU',
    summary:
      'Connect classical filters directly to deep learning: inspect live CNN feature maps, watch Non-Maximum Suppression collapse duplicates, and master IoU.',
    duration: '25 min',
    level: 'Applied',
    outcomes: [
      'Visualise Conv 3×3 → Activation → Pooling shapes live',
      'Tune NMS IoU thresholds to deduplicate detections',
      'Localise tight bounding boxes up to IoU ≥ 0.88',
    ],
    accentText: 'text-violet-400',
    accentBadge: 'border-violet-500/40 bg-violet-500/15 text-violet-300',
    accentBorder: 'hover:border-violet-500/50',
    icon: Cpu,
  },
];

export function getModuleById(id: UnitId): CurriculumModule {
  return CURRICULUM.find((m) => m.id === id) ?? CURRICULUM[0]!;
}

export function getModuleBySlug(slug: string): CurriculumModule | undefined {
  return CURRICULUM.find((m) => m.slug === slug);
}
