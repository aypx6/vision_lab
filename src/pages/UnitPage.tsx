import { Suspense, lazy } from 'react';
import { Loader2 } from 'lucide-react';
import { useImageSource } from '../hooks/useImageSource';
import { ModuleLayout } from '../components/layout/ModuleLayout';
import type { TabId, UnitId } from '../types/vision';

interface UnitConfig {
  unitNumber: number;
  title: string;
  description: string;
  defaultSample: string;
}

const UNIT_CONFIG: Record<UnitId, UnitConfig> = {
  unit1: {
    unitNumber: 1,
    title: 'Unit 1 — Image Fundamentals',
    description:
      'Inspect real pixel values, explore RGB/HSV/grayscale representations, adjust brightness and contrast with proper clipping, and equalise luminance histograms.',
    defaultSample: 'studio',
  },
  unit2: {
    unitNumber: 2,
    title: 'Unit 2 — Thresholding, Masking & Transforms',
    description:
      'Separate foreground from background under even or shadowed lighting, apply binary masks with bitwise operators, and explore resize, rotate, affine, and perspective warps.',
    defaultSample: 'studio',
  },
  unit3: {
    unitNumber: 3,
    title: 'Unit 3 — Filtering, Edges & Morphology',
    description:
      'Edit 3×3 and 5×5 convolution kernels, inspect single-pixel arithmetic, remove impulse noise with median filtering, clean masks with morphology, and tune Canny vs Sobel.',
    defaultSample: 'architect',
  },
  unit4: {
    unitNumber: 4,
    title: 'Unit 4 — Contours, Hough & Template Matching',
    description:
      'Extract object boundaries and shape geometry, detect lines and circles via voting in Hough space, and locate repeated patches using normalised correlation.',
    defaultSample: 'objects',
  },
  unit5: {
    unitNumber: 5,
    title: 'Unit 5 — CNNs, Detection & IoU',
    description:
      'Visualise convolution → activation → pooling feature maps, see Non-Maximum Suppression collapse duplicate detections, and practice tight bounding-box IoU alignment.',
    defaultSample: 'objects',
  },
};

const Unit1Learn = lazy(() =>
  import('../units/unit1/Unit1Learn').then((m) => ({ default: m.Unit1Learn })),
);
const Unit1Lab = lazy(() =>
  import('../units/unit1/Unit1Lab').then((m) => ({ default: m.Unit1Lab })),
);
const Unit1Challenge = lazy(() =>
  import('../units/unit1/Unit1Challenge').then((m) => ({ default: m.Unit1Challenge })),
);

const Unit2Learn = lazy(() =>
  import('../units/unit2/Unit2Learn').then((m) => ({ default: m.Unit2Learn })),
);
const Unit2Lab = lazy(() =>
  import('../units/unit2/Unit2Lab').then((m) => ({ default: m.Unit2Lab })),
);
const Unit2Challenge = lazy(() =>
  import('../units/unit2/Unit2Challenge').then((m) => ({ default: m.Unit2Challenge })),
);

const Unit3Learn = lazy(() =>
  import('../units/unit3/Unit3Learn').then((m) => ({ default: m.Unit3Learn })),
);
const Unit3Lab = lazy(() =>
  import('../units/unit3/Unit3Lab').then((m) => ({ default: m.Unit3Lab })),
);
const Unit3Challenge = lazy(() =>
  import('../units/unit3/Unit3Challenge').then((m) => ({ default: m.Unit3Challenge })),
);

const Unit4Learn = lazy(() =>
  import('../units/unit4/Unit4Learn').then((m) => ({ default: m.Unit4Learn })),
);
const Unit4Lab = lazy(() =>
  import('../units/unit4/Unit4Lab').then((m) => ({ default: m.Unit4Lab })),
);
const Unit4Challenge = lazy(() =>
  import('../units/unit4/Unit4Challenge').then((m) => ({ default: m.Unit4Challenge })),
);

const Unit5Learn = lazy(() =>
  import('../units/unit5/Unit5Learn').then((m) => ({ default: m.Unit5Learn })),
);
const Unit5Lab = lazy(() =>
  import('../units/unit5/Unit5Lab').then((m) => ({ default: m.Unit5Lab })),
);
const Unit5Challenge = lazy(() =>
  import('../units/unit5/Unit5Challenge').then((m) => ({ default: m.Unit5Challenge })),
);

function TabFallback() {
  return (
    <div className="flex min-h-[240px] items-center justify-center gap-2 text-xs text-ink-muted">
      <Loader2 className="h-4 w-4 animate-spin text-accent" />
      Loading view…
    </div>
  );
}

interface UnitPageProps {
  unitId: UnitId;
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onGoHome: () => void;
  onOpenTopic: (slug: string) => void;
}

export function UnitPage({
  unitId,
  activeTab,
  onTabChange,
  onGoHome,
  onOpenTopic,
}: UnitPageProps) {
  const cfg = UNIT_CONFIG[unitId];
  const source = useImageSource(activeTab === 'lab', cfg.defaultSample);

  const renderContent = () => {
    switch (unitId) {
      case 'unit1':
        if (activeTab === 'learn') return <Unit1Learn onOpenTopic={onOpenTopic} />;
        if (activeTab === 'lab') return <Unit1Lab source={source} />;
        return <Unit1Challenge />;
      case 'unit2':
        if (activeTab === 'learn') return <Unit2Learn onOpenTopic={onOpenTopic} />;
        if (activeTab === 'lab') return <Unit2Lab source={source} />;
        return <Unit2Challenge />;
      case 'unit3':
        if (activeTab === 'learn') return <Unit3Learn onOpenTopic={onOpenTopic} />;
        if (activeTab === 'lab') return <Unit3Lab source={source} />;
        return <Unit3Challenge />;
      case 'unit4':
        if (activeTab === 'learn') return <Unit4Learn onOpenTopic={onOpenTopic} />;
        if (activeTab === 'lab') return <Unit4Lab source={source} />;
        return <Unit4Challenge />;
      case 'unit5':
        if (activeTab === 'learn') return <Unit5Learn onOpenTopic={onOpenTopic} />;
        if (activeTab === 'lab') return <Unit5Lab source={source} />;
        return <Unit5Challenge />;
    }
  };

  return (
    <ModuleLayout
      unitNumber={cfg.unitNumber}
      title={cfg.title}
      description={cfg.description}
      activeTab={activeTab}
      onTabChange={onTabChange}
      onGoHome={onGoHome}
    >
      <Suspense fallback={<TabFallback />}>{renderContent()}</Suspense>
    </ModuleLayout>
  );
}
