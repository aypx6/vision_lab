import {
  ArrowRight,
  Award,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  FlaskConical,
  Play,
  ScanLine,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { CURRICULUM } from '../data/curriculum';
import { useProgress } from '../hooks/useProgress';
import type { RouteState } from '../hooks/useRouter';
import type { BackendStatus } from '../types/vision';

interface HomePageProps {
  backendStatus: BackendStatus;
  backendInfo: string;
  onNavigate: (route: RouteState) => void;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function HomePage({ backendStatus, backendInfo, onNavigate }: HomePageProps) {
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
  } = useProgress();

  // Suggest the first module that still has unsolved challenges
  const nextModule =
    CURRICULUM.find((m) => {
      const s = getUnitStats(m.id);
      return s.done < s.total;
    }) ?? CURRICULUM[0]!;

  return (
    <div className="space-y-10 pb-8">
      {/* Hero section */}
      <section className="vl-card relative overflow-hidden rounded-2xl border border-border-strong bg-gradient-to-br from-indigo-500/[0.12] via-surface to-cyan-500/[0.06] p-6 sm:p-10">
        <div className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/35 bg-indigo-500/15 px-3 py-1 text-[11px] font-medium text-indigo-200">
            <Sparkles className="h-3.5 w-3.5" />
            Practical Computer Vision Curriculum · OpenCV + Python
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
            Learn computer vision by <span className="text-indigo-300">seeing the math</span> and
            solving real challenges.
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary sm:text-base">
            VisionLab is a hands-on educational package organised into five self-contained modules.
            Each unit guides you from intuition and exact formulas, to live OpenCV experiments on
            your own images or webcam, to graded practical challenges with instant feedback.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() =>
                lastCheckpoint
                  ? onNavigate(lastCheckpoint.route)
                  : onNavigate({ page: 'unit', unitId: nextModule.id, tab: 'learn' })
              }
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_-6px_rgba(99,102,241,0.7)] transition-colors hover:bg-accent-hover"
            >
              <Play className="h-4 w-4 fill-current" />
              {lastCheckpoint
                ? 'Resume from Checkpoint'
                : completedCheckpoints === 0
                  ? 'Start Module 1'
                  : percent === 100
                    ? 'Review Modules'
                    : `Continue Unit ${nextModule.unitNumber}`}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'unit', unitId: nextModule.id, tab: 'lab' })}
              className="inline-flex items-center gap-2 rounded-lg border border-border-strong bg-elevated px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface"
            >
              <FlaskConical className="h-4 w-4 text-accent" />
              Jump straight to Lab
            </button>
          </div>
        </div>

        {/* Last Checkpoint Resume Banner */}
        {lastCheckpoint && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/35 bg-canvas/70 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-indigo-500/40 bg-indigo-500/15 text-indigo-300">
                <BookmarkCheck className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                  Saved Checkpoint · {formatRelativeTime(lastCheckpoint.updatedAt)}
                </div>
                <div className="text-xs font-medium text-ink">{lastCheckpoint.label}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(lastCheckpoint.route)}
              className="inline-flex items-center gap-1 rounded-md border border-accent/50 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-ink hover:bg-accent hover:text-white"
            >
              Continue
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Summary stats row */}
        <div className="mt-6 grid gap-3 border-t border-border/80 pt-6 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-canvas/55 px-3.5 py-2.5">
            <div className="text-[11px] text-ink-muted">Overall Checkpoints</div>
            <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-ink">
              {completedCheckpoints} / {totalCheckpoints}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-canvas/55 px-3.5 py-2.5">
            <div className="text-[11px] text-ink-muted">Topics Read</div>
            <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-ink">
              {completedTopics} / {totalTopics}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-canvas/55 px-3.5 py-2.5">
            <div className="text-[11px] text-ink-muted">Challenges Solved</div>
            <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-ink">
              {completed} / {total}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-canvas/55 px-3.5 py-2.5">
            <div className="text-[11px] text-ink-muted">Processing Engine</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-ink">
              {backendStatus === 'ready' ? (
                <span className="text-ok">OpenCV {backendInfo}</span>
              ) : (
                <span className="text-warn">FastAPI offline</span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* How each module works */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight text-ink">
            How the Learning Loop Works
          </h2>
          <span className="text-xs text-ink-muted">Repeated inside every unit</span>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Learn the Intuition',
              desc: 'Short, visual explanations with exact equations, real-world use cases, and common pitfalls (like BGR vs RGB and correlation vs convolution).',
              icon: BookOpen,
              color: 'text-indigo-400',
            },
            {
              step: '02',
              title: 'Experiment in the Lab',
              desc: 'Adjust live sliders against real Python OpenCV outputs on sample scenes, uploads, or your webcam — with copy-pasteable code updated live.',
              icon: FlaskConical,
              color: 'text-cyan-400',
            },
            {
              step: '03',
              title: 'Apply in Challenges',
              desc: 'Prove mastery on graded tasks scored with PSNR, edge F1, exact object counts, or IoU — complete with error overlays and hints.',
              icon: Trophy,
              color: 'text-amber-400',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="vl-card rounded-xl border border-border bg-surface p-5"
              >
                <div className="flex items-center justify-between">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-elevated ${item.color}`}>
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <span className="font-mono text-xs text-ink-muted">STEP {item.step}</span>
                </div>
                <h3 className="mt-4 text-sm font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Module cards grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-ink">Course Modules</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Every module opens as its own dedicated page with direct URLs for Learn, Lab, and Challenge.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs">
            <Award className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-mono tabular-nums text-ink">{percent}%</span>
            <span className="text-ink-muted">course mastery</span>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {CURRICULUM.map((mod) => {
            const Icon = mod.icon;
            const stats = getUnitStats(mod.id);
            const allDone = stats.allDone;
            const modDone = stats.done + stats.topicsDone;
            const modTotal = stats.total + stats.topicsTotal;
            const pct = Math.round((modDone / modTotal) * 100);

            return (
              <article
                key={mod.id}
                className={`vl-card flex flex-col rounded-xl border border-border bg-surface p-5 transition-all ${mod.accentBorder}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${mod.accentBadge}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          Module {mod.unitNumber}
                        </span>
                        <span className="rounded-full border border-border bg-elevated px-2 py-0.5 text-[10px] font-medium text-ink-secondary">
                          {mod.level}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                          <Clock className="h-3 w-3" />
                          {mod.duration}
                        </span>
                      </div>
                      <h3 className="mt-1 text-base font-semibold tracking-tight text-ink">
                        {mod.title}
                      </h3>
                    </div>
                  </div>
                  {allDone && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ok/40 bg-ok/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      Done
                    </span>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-ink-secondary">{mod.summary}</p>

                <ul className="mt-3 space-y-1.5">
                  {mod.outcomes.map((o) => (
                    <li key={o} className="flex items-start gap-2 text-xs text-ink-secondary">
                      <ScanLine className={`mt-0.5 h-3 w-3 shrink-0 ${mod.accentText}`} />
                      <span>{o}</span>
                    </li>
                  ))}
                </ul>

                {/* Progress + quick action buttons */}
                <div className="mt-auto pt-4">
                  <div className="mb-2 flex items-center justify-between text-[11px] text-ink-muted">
                    <span>
                      {stats.topicsDone}/{stats.topicsTotal} topics · {stats.done}/{stats.total} challenges
                    </span>
                    <span className="font-mono tabular-nums text-ink-secondary">{pct}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-elevated">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        allDone ? 'bg-ok' : 'bg-accent'
                      }`}
                      style={{ width: `${Math.max(pct, 2)}%` }}
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'unit', unitId: mod.id, tab: 'learn' })}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-elevated px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-accent/60 hover:bg-accent-soft"
                    >
                      Open Module
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'unit', unitId: mod.id, tab: 'lab' })}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-canvas/70 px-3 py-2 text-xs font-medium text-ink-secondary hover:text-ink"
                    >
                      <FlaskConical className="h-3.5 w-3.5" />
                      Lab
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'unit', unitId: mod.id, tab: 'challenge' })}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-canvas/70 px-3 py-2 text-xs font-medium text-ink-secondary hover:text-ink"
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      Challenge
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
