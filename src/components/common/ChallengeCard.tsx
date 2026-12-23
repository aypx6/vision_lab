import { useEffect, useState } from 'react';
import { CheckCircle2, Eye, Lightbulb, RotateCcw, Sparkles, Target } from 'lucide-react';
import { type ChallengeKey, recordChallengePass, useProgress } from '../../hooks/useProgress';
import { showToast } from './Toast';

interface ChallengeCardProps {
  /** Optional persistence key so passing this challenge records progress in sidebar */
  challengeKey?: ChallengeKey;
  title: string;
  goal: string;
  metricLabel: string;
  metricValue: string;
  passMarkLabel: string;
  baselineLabel?: string;
  passed: boolean;
  progressPct: number; // 0..100
  hint: string;
  showDiff: boolean;
  onToggleDiff: () => void;
  onReset: () => void;
}

export function ChallengeCard({
  challengeKey,
  title,
  goal,
  metricLabel,
  metricValue,
  passMarkLabel,
  baselineLabel,
  passed,
  progressPct,
  hint,
  showDiff,
  onToggleDiff,
  onReset,
}: ChallengeCardProps) {
  const [hintOpen, setHintOpen] = useState(false);
  const { map } = useProgress();
  const saved = challengeKey ? map[challengeKey] : undefined;

  useEffect(() => {
    if (passed && challengeKey) {
      const wasSolved = Boolean(map[challengeKey]?.passed);
      recordChallengePass(challengeKey, metricValue);
      if (!wasSolved) {
        showToast(`Challenge solved: ${title}!`, 'ok');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passed, challengeKey, metricValue]);

  return (
    <div
      className={`vl-card rounded-xl border p-4 transition-all ${
        passed
          ? 'vl-pass-pop border-ok/50 bg-ok/[0.06] shadow-[0_0_28px_-12px_rgba(34,197,94,0.45)]'
          : 'border-border bg-surface'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {passed ? (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ok/40 bg-ok/15 text-ok">
              <CheckCircle2 className="h-4.5 w-4.5" />
            </div>
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent/35 bg-accent-soft text-accent">
              <Target className="h-4.5 w-4.5" />
            </div>
          )}
          <div>
            <h3 className="text-sm font-semibold text-ink">{title}</h3>
            <p className="text-xs text-ink-secondary">{goal}</p>
          </div>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
            passed
              ? 'border-ok/40 bg-ok/15 text-emerald-300'
              : 'border-border-strong bg-elevated text-ink-secondary'
          }`}
        >
          {passed && <Sparkles className="h-3 w-3" />}
          {passed ? 'Solved' : 'In progress'}
        </span>
      </div>

      {/* Score & progress bar */}
      <div className="mt-4 space-y-2">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="text-ink-muted">{metricLabel}</span>
          <span
            className={`font-mono text-sm font-semibold tabular-nums ${
              passed ? 'text-ok' : 'text-ink'
            }`}
          >
            {metricValue}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-elevated">
          <div
            className={`h-full rounded-full transition-all duration-200 ${
              passed
                ? 'bg-gradient-to-r from-emerald-500 to-green-400'
                : 'bg-gradient-to-r from-indigo-500 to-violet-400'
            }`}
            style={{ width: `${Math.max(2, Math.min(100, progressPct))}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span>
            Pass mark: <strong className="font-mono text-ink-secondary">{passMarkLabel}</strong>
          </span>
          {baselineLabel && (
            <span>
              Baseline: <span className="font-mono">{baselineLabel}</span>
            </span>
          )}
          {saved?.bestLabel && (
            <span className="text-emerald-300/90">
              Saved best: <strong className="font-mono">{saved.bestLabel}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onToggleDiff}
          aria-pressed={showDiff}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            showDiff
              ? 'border-accent/60 bg-accent-soft text-ink'
              : 'border-border bg-elevated text-ink-secondary hover:text-ink'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          {showDiff ? 'Hide overlay' : 'Show overlay'}
        </button>

        <button
          type="button"
          onClick={() => setHintOpen((v) => !v)}
          aria-expanded={hintOpen}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-elevated px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
        >
          <Lightbulb className="h-3.5 w-3.5 text-warn" />
          {hintOpen ? 'Hide hint' : 'Hint'}
        </button>

        <button
          type="button"
          onClick={onReset}
          className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-border bg-elevated px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {hintOpen && (
        <div className="vl-enter mt-3 rounded-lg border border-warn/30 bg-warn/10 px-3 py-2 text-xs leading-relaxed text-amber-100">
          {hint}
        </div>
      )}
    </div>
  );
}
