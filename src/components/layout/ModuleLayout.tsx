import React from 'react';
import { ArrowRight, BookOpen, FlaskConical, Home, Trophy } from 'lucide-react';
import type { TabId } from '../../types/vision';

interface ModuleLayoutProps {
  unitNumber: number;
  title: string;
  description: string;
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onGoHome: () => void;
  children: React.ReactNode;
}

const TABS: {
  id: TabId;
  step: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'learn', step: '1', label: 'Learn', icon: BookOpen },
  { id: 'lab', step: '2', label: 'Lab', icon: FlaskConical },
  { id: 'challenge', step: '3', label: 'Challenge', icon: Trophy },
];

export function ModuleLayout({
  unitNumber,
  title,
  description,
  activeTab,
  onTabChange,
  onGoHome,
  children,
}: ModuleLayoutProps) {
  return (
    <div className="space-y-5">
      {/* Breadcrumb + Module header */}
      <div className="space-y-3 border-b border-border pb-4">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-1.5 text-xs text-ink-muted transition-colors hover:text-ink"
        >
          <Home className="h-3.5 w-3.5" />
          All Modules
          <span>/</span>
          <span className="font-mono text-ink-secondary">Module {unitNumber}</span>
        </button>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">{title}</h1>
            <p className="mt-1 max-w-2xl text-sm text-ink-secondary">{description}</p>
          </div>

          <div
            role="tablist"
            aria-label={`${title} steps`}
            className="inline-flex w-full rounded-lg border border-border bg-surface p-1 sm:w-auto"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onTabChange(tab.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors sm:flex-none ${
                    selected
                      ? 'bg-elevated text-ink shadow-xs ring-1 ring-border-strong'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  <span
                    className={`hidden font-mono text-[10px] sm:inline ${
                      selected ? 'text-accent' : 'text-ink-muted'
                    }`}
                  >
                    {tab.step}.
                  </span>
                  <Icon className={`h-3.5 w-3.5 ${selected ? 'text-accent' : ''}`} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Page content */}
      <div key={activeTab} className="vl-enter">
        {children}
      </div>

      {/* Practical next-step CTA guiding learner Learn -> Lab -> Challenge */}
      {activeTab !== 'challenge' && (
        <div className="vl-card flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/25 bg-accent-soft/25 px-5 py-4">
          <div>
            <div className="text-xs font-semibold text-ink">
              {activeTab === 'learn'
                ? 'Ready to test these formulas on real images?'
                : 'Confident with the controls? Put your skills to the test!'}
            </div>
            <div className="mt-0.5 text-[11px] text-ink-secondary">
              {activeTab === 'learn'
                ? 'Step 2 opens the live FastAPI + OpenCV Lab with runnable Python snippets.'
                : 'Step 3 grades your work automatically with error overlays and hints.'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onTabChange(activeTab === 'learn' ? 'lab' : 'challenge')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            {activeTab === 'learn' ? 'Open Step 2: Lab' : 'Open Step 3: Challenge'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
