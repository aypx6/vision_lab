import type { TabId } from '../../types/vision';
import { useImageSource } from '../../hooks/useImageSource';
import { ModuleLayout } from '../../components/layout/ModuleLayout';
import { Unit5Learn } from './Unit5Learn';
import { Unit5Lab } from './Unit5Lab';
import { Unit5Challenge } from './Unit5Challenge';

interface UnitModuleProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onGoHome: () => void;
  onOpenTopic: (slug: string) => void;
}

export function Unit5Module({ activeTab, onTabChange, onGoHome, onOpenTopic }: UnitModuleProps) {
  const source = useImageSource(activeTab === 'lab', 'objects');

  return (
    <ModuleLayout
      unitNumber={5}
      title="Unit 5 — CNNs, Detection & IoU"
      description="Visualise convolution → activation → pooling feature maps, see Non-Maximum Suppression collapse duplicate detections, and practice tight bounding-box IoU alignment."
      activeTab={activeTab}
      onTabChange={onTabChange}
      onGoHome={onGoHome}
    >
      {activeTab === 'learn' && <Unit5Learn onOpenTopic={onOpenTopic} />}
      {activeTab === 'lab' && <Unit5Lab source={source} />}
      {activeTab === 'challenge' && <Unit5Challenge />}
    </ModuleLayout>
  );
}
