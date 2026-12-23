import type { TabId } from '../../types/vision';
import { useImageSource } from '../../hooks/useImageSource';
import { ModuleLayout } from '../../components/layout/ModuleLayout';
import { Unit1Learn } from './Unit1Learn';
import { Unit1Lab } from './Unit1Lab';
import { Unit1Challenge } from './Unit1Challenge';

interface UnitModuleProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onGoHome: () => void;
  onOpenTopic: (slug: string) => void;
}

export function Unit1Module({ activeTab, onTabChange, onGoHome, onOpenTopic }: UnitModuleProps) {
  const source = useImageSource(activeTab === 'lab', 'studio');

  return (
    <ModuleLayout
      unitNumber={1}
      title="Unit 1 — Image Fundamentals"
      description="Inspect real pixel values, explore RGB/HSV/grayscale representations, adjust brightness and contrast with proper clipping, and equalise luminance histograms."
      activeTab={activeTab}
      onTabChange={onTabChange}
      onGoHome={onGoHome}
    >
      {activeTab === 'learn' && <Unit1Learn onOpenTopic={onOpenTopic} />}
      {activeTab === 'lab' && <Unit1Lab source={source} />}
      {activeTab === 'challenge' && <Unit1Challenge />}
    </ModuleLayout>
  );
}
