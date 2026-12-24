import { Suspense, lazy } from 'react';
import { Loader2 } from 'lucide-react';
import { useBackendStatus } from './hooks/useApi';
import { useRouter } from './hooks/useRouter';
import { AppShell } from './components/layout/AppShell';
import { ToastHost } from './components/common/Toast';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const TopicPage = lazy(() => import('./pages/TopicPage').then((m) => ({ default: m.TopicPage })));
const UnitPage = lazy(() => import('./pages/UnitPage').then((m) => ({ default: m.UnitPage })));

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
          {route.page === 'unit' && (
            <UnitPage
              unitId={route.unitId}
              activeTab={route.tab}
              onTabChange={onTabChange}
              onGoHome={onGoHome}
              onOpenTopic={(topicSlug) =>
                navigate({ page: 'topic', unitId: route.unitId, topicSlug })
              }
            />
          )}
        </Suspense>
      </AppShell>
      <ToastHost />
    </>
  );
}

export default App;
