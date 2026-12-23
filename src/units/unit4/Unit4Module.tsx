import type { TabId } from '../../types/vision';
import { useImageSource } from '../../hooks/useImageSource';
import { ModuleLayout } from '../../components/layout/ModuleLayout';
import { Unit4Learn } from './Unit4Learn';
import { Unit4Lab } from './Unit4Lab';
import { Unit4Challenge } from './Unit4Challenge';

interface UnitModuleProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onGoHome: () => void;
  onOpenTopic: (slug: string) => void;
}

export function Unit4Module({ activeTab, onTabChange, onGoHome, onOpenTopic }: UnitModuleProps) {
  const source = useImageSource(activeTab === 'lab', 'objects');

  return (
    <ModuleLayout
      unitNumber={4}
      title="Unit 4 — Contours, Hough & Template Matching"
      description="Extract object boundaries and shape geometry, detect lines and circles via voting in Hough space, and locate repeated patches using normalised correlation."
      activeTab={activeTab}
      onTabChange={onTabChange}
      onGoHome={onGoHome}
    >
      {activeTab === 'learn' && <Unit4Learn onOpenTopic={onOpenTopic} />}
      {activeTab === 'lab' && <Unit4Lab source={source} />}
      {activeTab === 'challenge' && <Unit4Challenge />}
    </ModuleLayout>
  );
}
