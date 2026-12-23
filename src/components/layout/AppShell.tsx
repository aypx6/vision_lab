import React, { useEffect, useState } from 'react';
import {
  Award,
  BookmarkCheck,
  CheckCircle2,
  ChevronRight,
  Home,
  Keyboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Server,
  X,
} from 'lucide-react';
import { CURRICULUM } from '../../data/curriculum';
import { useProgress } from '../../hooks/useProgress';
import type { RouteState } from '../../hooks/useRouter';
import type { BackendStatus } from '../../types/vision';

interface AppShellProps {
  route: RouteState;
  onNavigate: (route: RouteState) => void;
  backendStatus: BackendStatus;
  backendInfo: string;
  onRetryBackend: () => void;
  children: React.ReactNode;
}

export function AppShell({
  route,
  onNavigate,
  backendStatus,
  backendInfo,
  onRetryBackend,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const {
    completed,
    total,
    completedTopics,
    totalTopics,
    completedCheckpoints,
    totalCheckpoints,
    percent,
    lastCheckpoint,
    getUnitStats,
    resetAll,
  } = useProgress();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (typing) return;
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      } else if (e.key === 'Escape' && shortcutsOpen) {
        setShortcutsOpen(false);
      } else if (e.key === '0' && !e.metaKey && !e.ctrlKey) {
        onNavigate({ page: 'home' });
      } else if (['1', '2', '3', '4', '5'].includes(e.key) && !e.metaKey && !e.ctrlKey) {
        const mod = CURRICULUM[Number(e.key) - 1];
        if (mod) onNavigate({ page: 'unit', unitId: mod.id, tab: 'learn' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onNavigate, shortcutsOpen]);

  const activeUnitId = route.page === 'home' ? null : route.unitId;
  const activeIndex = activeUnitId ? CURRICULUM.findIndex((i) => i.id === activeUnitId) : -1;
  const activeMeta = activeIndex >= 0 ? CURRICULUM[activeIndex] : null;
  const prevUnit = activeIndex > 0 ? CURRICULUM[activeIndex - 1] : null;
  const nextUnit =
    activeIndex >= 0 && activeIndex < CURRICULUM.length - 1 ? CURRICULUM[activeIndex + 1] : null;

  const statusPill = (
    <div
      className="flex items-center gap-2 rounded-full border border-border bg-elevated px-2.5 py-1 text-[11px] font-medium"
      title={
        backendStatus === 'ready'
          ? `FastAPI backend connected (OpenCV ${backendInfo})`
          : backendStatus === 'loading'
            ? 'Connecting to FastAPI backend…'
            : backendInfo || 'FastAPI backend offline'
      }
      role="status"
      aria-live="polite"
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          backendStatus === 'ready'
            ? 'bg-ok shadow-[0_0_8px_rgba(34,197,94,0.85)]'
            : backendStatus === 'loading'
              ? 'animate-pulse bg-warn'
              : 'bg-danger'
        }`}
      />
      <span className="text-ink-secondary">
        {backendStatus === 'ready'
          ? `FastAPI · CV ${backendInfo}`
          : backendStatus === 'loading'
            ? 'Connecting…'
            : 'API offline'}
      </span>
    </div>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand (clickable -> Home) */}
      <div className="flex h-14 items-center justify-between border-b border-border px-4">
        <button
          type="button"
          onClick={() => {
            onNavigate({ page: 'home' });
            setMobileOpen(false);
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent/40 bg-gradient-to-br from-indigo-500/25 to-violet-500/15 text-indigo-300 shadow-[0_0_16px_-4px_rgba(99,102,241,0.55)]">
            <ScanLine className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-ink">VisionLab</div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-ink-muted">
              CV Learning Studio
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1 text-ink-muted hover:bg-elevated hover:text-ink lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Mastery Progress Card */}
      <div className="border-b border-border px-3 py-3">
        <div className="rounded-lg border border-border bg-canvas/60 p-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-ink">
              <Award className="h-3.5 w-3.5 text-amber-400" />
              Course Mastery
            </span>
            <span className="font-mono tabular-nums text-ink-secondary">
              {completedCheckpoints}/{totalCheckpoints}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-elevated">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${Math.max(percent, 2)}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] text-ink-muted">
            <span>
              {completedTopics}/{totalTopics} topics · {completed}/{total} ch.
            </span>
            {completedCheckpoints > 0 && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-0.5 text-ink-muted hover:text-ink"
                title="Reset saved checkpoint progress"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                Reset
              </button>
            )}
          </div>
          {lastCheckpoint && (
            <button
              type="button"
              onClick={() => {
                onNavigate(lastCheckpoint.route);
                setMobileOpen(false);
              }}
              className="mt-2 flex w-full items-center justify-between gap-1.5 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-1 text-left text-[10px] font-medium text-indigo-200 hover:bg-indigo-500/20"
              title={`Resume: ${lastCheckpoint.label}`}
            >
              <span className="inline-flex min-w-0 items-center gap-1">
                <BookmarkCheck className="h-3 w-3 shrink-0" />
                <span className="truncate">{lastCheckpoint.label}</span>
              </span>
              <span className="shrink-0">→</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3" aria-label="Course navigation">
        <button
          type="button"
          onClick={() => {
            onNavigate({ page: 'home' });
            setMobileOpen(false);
          }}
          aria-current={route.page === 'home' ? 'page' : undefined}
          className={`mb-3 flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left text-[13px] font-medium transition-colors ${
            route.page === 'home'
              ? 'border-border-strong bg-elevated text-ink'
              : 'border-transparent text-ink-secondary hover:bg-canvas/50 hover:text-ink'
          }`}
        >
          <Home className={`h-4 w-4 ${route.page === 'home' ? 'text-accent' : 'text-ink-muted'}`} />
          Course Home
        </button>

        <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
          Modules
        </div>
        <ul className="space-y-1">
          {CURRICULUM.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeUnitId;
            const stats = getUnitStats(item.id);
            const allDone = stats.allDone;

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ page: 'unit', unitId: item.id, tab: 'learn' });
                    setMobileOpen(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group flex w-full items-start gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-all ${
                    isActive
                      ? 'border-border-strong bg-elevated text-ink shadow-xs'
                      : 'border-transparent text-ink-secondary hover:bg-canvas/50 hover:text-ink'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      isActive
                        ? item.accentBadge
                        : 'border-border bg-surface text-ink-muted group-hover:text-ink-secondary'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-[13px] font-medium">
                        {item.unitNumber}. {item.shortTitle}
                      </span>
                      {allDone ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-ok" />
                      ) : isActive ? (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-accent" />
                      ) : null}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p className="truncate text-[11px] text-ink-muted">{item.subtitle}</p>
                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-ink-muted">
                        {stats.done + stats.topicsDone}/{stats.total + stats.topicsTotal}
                      </span>
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Backend note */}
      <div className="border-t border-border p-3">
        <div className="flex items-start gap-2 rounded-lg border border-border bg-canvas/60 p-2.5">
          <Server className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <p className="text-[11px] leading-relaxed text-ink-secondary">
            <span className="font-medium text-ink">FastAPI + OpenCV.</span> Lab frames process on
            your local <code className="font-mono text-zinc-300">/api</code> server (never stored).
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="vl-backdrop flex min-h-screen bg-canvas text-ink">
      <aside
        className={`hidden shrink-0 border-r border-border bg-surface/95 backdrop-blur-sm transition-all duration-200 lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:flex-col ${
          sidebarCollapsed ? 'lg:w-0 lg:overflow-hidden lg:border-r-0' : 'lg:w-64'
        }`}
        aria-hidden={sidebarCollapsed}
      >
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div
        className={`flex min-w-0 flex-1 flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pl-0' : 'lg:pl-64'
        }`}
      >
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-canvas/80 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md border border-border bg-elevated p-1.5 text-ink-secondary hover:text-ink lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              className="hidden rounded-md border border-border bg-elevated p-1.5 text-ink-secondary transition-colors hover:border-border-strong hover:text-ink lg:inline-flex"
              aria-label={sidebarCollapsed ? 'Show sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Show sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
            <div className="min-w-0">
              {route.page === 'home' ? (
                <div className="text-xs font-medium text-ink">Course Home</div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-ink-muted">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'home' })}
                    className="hover:text-ink"
                  >
                    Home
                  </button>
                  <span>/</span>
                  <button
                    type="button"
                    onClick={() =>
                      activeMeta && onNavigate({ page: 'unit', unitId: activeMeta.id, tab: 'learn' })
                    }
                    className="font-mono hover:text-ink"
                  >
                    Unit {activeMeta?.unitNumber}
                  </button>
                  <span>/</span>
                  <span className="truncate font-medium text-ink">
                    {route.page === 'topic' ? route.topicSlug.replace(/-/g, ' ') : activeMeta?.shortTitle}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              className="hidden items-center gap-1.5 rounded-full border border-border bg-elevated px-2.5 py-1 text-[11px] text-ink-secondary transition-colors hover:border-border-strong hover:text-ink sm:inline-flex"
              title="Keyboard shortcuts (?)"
            >
              <Keyboard className="h-3.5 w-3.5" />
              <span className="vl-kbd">?</span>
            </button>
            {statusPill}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 sm:py-6">
          {backendStatus === 'error' && (
            <div
              role="alert"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-red-200"
            >
              <span>
                <span className="font-semibold">FastAPI backend offline:</span> Start it with{' '}
                <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-xs">
                  npm start
                </code>{' '}
                ({backendInfo}).
              </span>
              <button
                type="button"
                onClick={onRetryBackend}
                className="inline-flex items-center gap-1.5 rounded-md border border-danger/40 bg-danger/20 px-2.5 py-1 text-xs font-medium text-red-100 hover:bg-danger/30"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          )}

          <div key={route.page === 'home' ? 'home' : route.unitId} className="vl-enter">
            {children}
          </div>

          {route.page === 'unit' && (
            <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
              {prevUnit ? (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'unit', unitId: prevUnit.id, tab: 'learn' })}
                  className="rounded-lg border border-border bg-surface px-3.5 py-2 text-left text-xs transition-colors hover:border-border-strong hover:bg-elevated"
                >
                  <div className="text-[10px] uppercase tracking-wider text-ink-muted">Previous Module</div>
                  <div className="font-medium text-ink">
                    ← Unit {prevUnit.unitNumber}: {prevUnit.shortTitle}
                  </div>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'home' })}
                  className="rounded-lg border border-border bg-surface px-3.5 py-2 text-left text-xs transition-colors hover:border-border-strong hover:bg-elevated"
                >
                  <div className="text-[10px] uppercase tracking-wider text-ink-muted">Overview</div>
                  <div className="font-medium text-ink">← Back to Course Home</div>
                </button>
              )}
              {nextUnit ? (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'unit', unitId: nextUnit.id, tab: 'learn' })}
                  className="rounded-lg border border-border bg-surface px-3.5 py-2 text-right text-xs transition-colors hover:border-border-strong hover:bg-elevated"
                >
                  <div className="text-[10px] uppercase tracking-wider text-ink-muted">Next Module</div>
                  <div className="font-medium text-ink">
                    Unit {nextUnit.unitNumber}: {nextUnit.shortTitle} →
                  </div>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'home' })}
                  className="rounded-lg border border-ok/40 bg-ok/10 px-3.5 py-2 text-right text-xs transition-colors hover:bg-ok/15"
                >
                  <div className="text-[10px] uppercase tracking-wider text-emerald-300">Finished!</div>
                  <div className="font-medium text-ink">View Course Mastery →</div>
                </button>
              )}
            </footer>
          )}
        </main>
      </div>

      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            onClick={(e) => e.stopPropagation()}
            className="vl-enter w-full max-w-sm rounded-xl border border-border-strong bg-surface p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Keyboard Shortcuts</h2>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="rounded p-1 text-ink-muted hover:bg-elevated hover:text-ink"
                aria-label="Close shortcuts"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="mt-4 space-y-2.5 text-xs text-ink-secondary">
              <li className="flex items-center justify-between">
                <span>Go to Course Home</span>
                <kbd className="vl-kbd">0</kbd>
              </li>
              <li className="flex items-center justify-between">
                <span>Jump to Module 1 – 5</span>
                <span className="flex gap-1">
                  <kbd className="vl-kbd">1</kbd>
                  <span className="text-ink-muted">–</span>
                  <kbd className="vl-kbd">5</kbd>
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span>Move split slider</span>
                <span className="flex gap-1">
                  <kbd className="vl-kbd">←</kbd>
                  <kbd className="vl-kbd">→</kbd>
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span>Nudge pixel inspector (±10 px)</span>
                <span className="flex gap-1">
                  <kbd className="vl-kbd">Shift</kbd>
                  <kbd className="vl-kbd">↑↓←→</kbd>
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span>Toggle this guide</span>
                <kbd className="vl-kbd">?</kbd>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
