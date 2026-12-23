import type { TabId } from '../../types/vision';
import { useImageSource } from '../../hooks/useImageSource';
import { ModuleLayout } from '../../components/layout/ModuleLayout';
import { Unit3Learn } from './Unit3Learn';
import { Unit3Lab } from './Unit3Lab';
import { Unit3Challenge } from './Unit3Challenge';

interface UnitModuleProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onGoHome: () => void;
  onOpenTopic: (slug: string) => void;
}

export function Unit3Module({ activeTab, onTabChange, onGoHome, onOpenTopic }: UnitModuleProps) {
  const source = useImageSource(activeTab === 'lab', 'architect');

  return (
    <ModuleLayout
      unitNumber={3}
      title="Unit 3 — Filtering, Edges & Morphology"
      description="Edit 3×3 and 5×5 convolution kernels, inspect single-pixel arithmetic, remove impulse noise with median filtering, clean masks with morphology, and tune Canny vs Sobel."
      activeTab={activeTab}
      onTabChange={onTabChange}
      onGoHome={onGoHome}
    >
      {activeTab === 'learn' && <Unit3Learn onOpenTopic={onOpenTopic} />}
      {activeTab === 'lab' && <Unit3Lab source={source} />}
      {activeTab === 'challenge' && <Unit3Challenge />}
    </ModuleLayout>
  );
}
