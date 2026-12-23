import type { TabId } from '../../types/vision';
import { useImageSource } from '../../hooks/useImageSource';
import { ModuleLayout } from '../../components/layout/ModuleLayout';
import { Unit2Learn } from './Unit2Learn';
import { Unit2Lab } from './Unit2Lab';
import { Unit2Challenge } from './Unit2Challenge';

interface UnitModuleProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onGoHome: () => void;
  onOpenTopic: (slug: string) => void;
}

export function Unit2Module({ activeTab, onTabChange, onGoHome, onOpenTopic }: UnitModuleProps) {
  const source = useImageSource(activeTab === 'lab', 'studio');

  return (
    <ModuleLayout
      unitNumber={2}
      title="Unit 2 — Thresholding, Masking & Transforms"
      description="Separate foreground from background under even or shadowed lighting, apply binary masks with bitwise operators, and explore resize, rotate, affine, and perspective warps."
      activeTab={activeTab}
      onTabChange={onTabChange}
      onGoHome={onGoHome}
    >
      {activeTab === 'learn' && <Unit2Learn onOpenTopic={onOpenTopic} />}
      {activeTab === 'lab' && <Unit2Lab source={source} />}
      {activeTab === 'challenge' && <Unit2Challenge />}
    </ModuleLayout>
  );
}
