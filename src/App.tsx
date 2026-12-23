import { Suspense, lazy } from 'react';
import { Loader2 } from 'lucide-react';
import { useBackendStatus } from './hooks/useBackendStatus';
import { useRouter } from './hooks/useRouter';
import { AppShell } from './components/layout/AppShell';
import { ToastHost } from './components/common/Toast';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const TopicPage = lazy(() =>
  import('./pages/TopicPage').then((m) => ({ default: m.TopicPage })),
);
const Unit1Module = lazy(() =>
  import('./units/unit1/Unit1Module').then((m) => ({ default: m.Unit1Module })),
);
const Unit2Module = lazy(() =>
  import('./units/unit2/Unit2Module').then((m) => ({ default: m.Unit2Module })),
);
const Unit3Module = lazy(() =>
  import('./units/unit3/Unit3Module').then((m) => ({ default: m.Unit3Module })),
);
const Unit4Module = lazy(() =>
  import('./units/unit4/Unit4Module').then((m) => ({ default: m.Unit4Module })),
);
const Unit5Module = lazy(() =>
  import('./units/unit5/Unit5Module').then((m) => ({ default: m.Unit5Module })),
);

function PageFallback() {
  return (
    <div className="flex min-h-[280px] items-center justify-center gap-2 text-xs text-ink-muted">
      <Loader2 className="h-4 w-4 animate-spin text-accent" />
      Loading module…
    </div>
  );
}

export function App() {
  const { status, info, retry } = useBackendStatus();
  const { route, navigate } = useRouter();

  const onTabChange = (tab: 'learn' | 'lab' | 'challenge') => {
    if (route.page === 'unit') {
      navigate({ page: 'unit', unitId: route.unitId, tab });
    }
  };
  const onGoHome = () => navigate({ page: 'home' });
  const onOpenTopic = (unitId: 'unit1' | 'unit2' | 'unit3' | 'unit4' | 'unit5') => (topicSlug: string) =>
    navigate({ page: 'topic', unitId, topicSlug });

  return (
    <>
      <AppShell
        route={route}
        onNavigate={navigate}
        backendStatus={status}
        backendInfo={info}
        onRetryBackend={retry}
      >
        <Suspense fallback={<PageFallback />}>
          {route.page === 'home' && (
            <HomePage backendStatus={status} backendInfo={info} onNavigate={navigate} />
          )}
          {route.page === 'topic' && (
            <TopicPage
              unitId={route.unitId}
              topicSlug={route.topicSlug}
              onNavigate={navigate}
            />
          )}
          {route.page === 'unit' && route.unitId === 'unit1' && (
            <Unit1Module
              activeTab={route.tab}
              onTabChange={onTabChange}
              onGoHome={onGoHome}
              onOpenTopic={onOpenTopic('unit1')}
            />
          )}
          {route.page === 'unit' && route.unitId === 'unit2' && (
            <Unit2Module
              activeTab={route.tab}
              onTabChange={onTabChange}
              onGoHome={onGoHome}
              onOpenTopic={onOpenTopic('unit2')}
            />
          )}
          {route.page === 'unit' && route.unitId === 'unit3' && (
            <Unit3Module
              activeTab={route.tab}
              onTabChange={onTabChange}
              onGoHome={onGoHome}
              onOpenTopic={onOpenTopic('unit3')}
            />
          )}
          {route.page === 'unit' && route.unitId === 'unit4' && (
            <Unit4Module
              activeTab={route.tab}
              onTabChange={onTabChange}
              onGoHome={onGoHome}
              onOpenTopic={onOpenTopic('unit4')}
            />
          )}
          {route.page === 'unit' && route.unitId === 'unit5' && (
            <Unit5Module
              activeTab={route.tab}
              onTabChange={onTabChange}
              onGoHome={onGoHome}
              onOpenTopic={onOpenTopic('unit5')}
            />
          )}
        </Suspense>
      </AppShell>
      <ToastHost />
    </>
  );
}

export default App;
