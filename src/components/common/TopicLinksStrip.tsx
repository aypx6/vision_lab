import { ArrowRight, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { getTopicsForUnit } from '../../data/topics';
import { useProgress } from '../../hooks/useProgress';
import type { UnitId } from '../../types/vision';

interface TopicLinksStripProps {
  unitId: UnitId;
  onOpenTopic: (topicSlug: string) => void;
}

/** Compact GeeksforGeeks-style topic article directory rendered inside each unit's Learn tab. */
export function TopicLinksStrip({ unitId, onOpenTopic }: TopicLinksStripProps) {
  const topics = getTopicsForUnit(unitId);
  const { isTopicRead } = useProgress();
  const readCount = topics.filter((t) => isTopicRead(unitId, t.slug)).length;

  return (
    <section className="vl-card rounded-xl border border-border bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-ink">Dedicated Topic Tutorials</h2>
          <span className="rounded-full border border-border bg-elevated px-2 py-0.5 font-mono text-[10px] text-ink-secondary">
            {readCount}/{topics.length} read
          </span>
        </div>
        <span className="text-[11px] text-ink-muted">
          Click any topic for a full step-by-step page with parameters & Python code
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {topics.map((t) => {
          const done = isTopicRead(unitId, t.slug);
          return (
            <button
              key={t.slug}
              type="button"
              onClick={() => onOpenTopic(t.slug)}
              className={`group flex flex-col justify-between rounded-lg border p-3 text-left transition-all hover:border-accent/50 hover:bg-elevated ${
                done ? 'border-ok/35 bg-ok/[0.04]' : 'border-border bg-canvas/65'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-ink group-hover:text-indigo-200">
                    {t.title}
                  </span>
                  {done ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-ok" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                  )}
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-ink-muted">
                  {t.tagline}
                </p>
              </div>
              <div className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] text-ink-muted">
                <Clock className="h-2.5 w-2.5" />
                {t.readTime} · {t.level}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
