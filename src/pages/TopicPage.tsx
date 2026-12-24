import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FlaskConical,
  HelpCircle,
  Home,
  ListOrdered,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getModuleById } from '../data/curriculum';
import { TOPICS, getQuizForTopic, getTopicBySlug, getTopicsForUnit } from '../data/topics';
import type { RouteState } from '../hooks/useRouter';
import type { UnitId } from '../types/vision';
import { showToast } from '../components/common/Toast';
import { useProgress } from '../hooks/useProgress';

interface TopicPageProps {
  unitId: UnitId;
  topicSlug: string;
  onNavigate: (route: RouteState) => void;
}

export function TopicPage({ unitId, topicSlug, onNavigate }: TopicPageProps) {
  const [copied, setCopied] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const { isTopicRead, toggleTopicRead } = useProgress();
  const mod = getModuleById(unitId);
  const unitTopics = getTopicsForUnit(unitId);
  const topic = getTopicBySlug(unitId, topicSlug) ?? unitTopics[0]!;
  const quiz = getQuizForTopic(topic.slug);
  const isCompleted = isTopicRead(topic.unitId, topic.slug);

  useEffect(() => {
    setAnswers({});
  }, [unitId, topicSlug]);

  const quizAllCorrect =
    quiz.length > 0 && quiz.every((q, i) => answers[i] === q.answerIndex);

  const handleToggleRead = () => {
    const next = toggleTopicRead(topic.unitId, topic.slug);
    showToast(next ? `Checkpoint saved: ${topic.title}` : 'Marked topic as unread', next ? 'ok' : 'info');
  };

  const globalIdx = TOPICS.findIndex((t) => t.unitId === topic.unitId && t.slug === topic.slug);
  const prevTopic = globalIdx > 0 ? TOPICS[globalIdx - 1] : null;
  const nextTopic = globalIdx >= 0 && globalIdx < TOPICS.length - 1 ? TOPICS[globalIdx + 1] : null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(topic.code);
      setCopied(true);
      showToast('Copied topic Python code', 'ok');
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_240px]">
      {/* Main GeeksforGeeks-style tutorial article */}
      <article className="space-y-6">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted" aria-label="Breadcrumb">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="inline-flex items-center gap-1 hover:text-ink"
          >
            <Home className="h-3.5 w-3.5" />
            Home
          </button>
          <span>/</span>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'unit', unitId: mod.id, tab: 'learn' })}
            className="hover:text-ink"
          >
            Unit {mod.unitNumber}: {mod.shortTitle}
          </button>
          <span>/</span>
          <span className="text-ink">{topic.title}</span>
        </nav>

        {/* Article Header */}
        <header className="vl-card rounded-2xl border border-border bg-gradient-to-br from-surface via-surface to-elevated p-6">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className={`rounded-full border px-2.5 py-0.5 font-medium ${mod.accentBadge}`}>
              Unit {mod.unitNumber} · Tutorial
            </span>
            <span className="rounded-full border border-border bg-canvas px-2.5 py-0.5 text-ink-secondary">
              {topic.level}
            </span>
            <span className="inline-flex items-center gap-1 text-ink-muted">
              <Clock className="h-3 w-3" />
              {topic.readTime} read
            </span>
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {topic.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{topic.tagline}</p>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleToggleRead}
              aria-pressed={isCompleted}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
                isCompleted
                  ? 'border-ok/50 bg-ok/15 text-emerald-200 hover:bg-ok/20'
                  : 'border-border-strong bg-elevated text-ink hover:border-ok/40 hover:text-emerald-200'
              }`}
            >
              <CheckCircle2 className={`h-3.5 w-3.5 ${isCompleted ? 'text-ok' : 'text-ink-muted'}`} />
              {isCompleted ? 'Completed' : 'Mark as Read'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'unit', unitId: mod.id, tab: 'lab' })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              {topic.tryInLabLabel}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'unit', unitId: mod.id, tab: 'learn' })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-elevated px-3.5 py-2 text-xs font-medium text-ink-secondary hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Unit {mod.unitNumber}
            </button>
          </div>
        </header>

        {/* Overview */}
        <section id="overview" className="space-y-2.5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <BookOpen className="h-4 w-4 text-accent" />
            Overview
          </h2>
          <p className="text-sm leading-7 text-ink-secondary">{topic.overview}</p>
        </section>

        {/* Formula */}
        {topic.formula && (
          <section id="formula" className="space-y-2.5">
            <h2 className="text-base font-semibold text-ink">Mathematical Formula</h2>
            <div className="rounded-xl border border-accent/30 bg-accent-soft/40 p-4">
              <div className="overflow-x-auto font-mono text-sm text-indigo-200 sm:text-base">
                {topic.formula.expression}
              </div>
              <p className="mt-2 text-xs text-ink-secondary">{topic.formula.caption}</p>
            </div>
          </section>
        )}

        {/* Step-by-step */}
        <section id="how-it-works" className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <ListOrdered className="h-4 w-4 text-accent" />
            How It Works (Step-by-Step)
          </h2>
          <ol className="space-y-2">
            {topic.steps.map((step, i) => (
              <li
                key={step}
                className="flex items-start gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-ink-secondary"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-[11px] font-semibold text-accent">
                  {i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Components & Parameters table */}
        <section id="parameters" className="space-y-3">
          <h2 className="text-base font-semibold text-ink">Key Components & Parameters</h2>
          <div className="vl-card overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-elevated text-[11px] text-ink-muted">
                <tr>
                  <th className="px-4 py-2.5">Component / Parameter</th>
                  <th className="px-4 py-2.5">Purpose</th>
                  <th className="px-4 py-2.5">Practical Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-ink-secondary">
                {topic.parameters.map((row) => (
                  <tr key={row.name}>
                    <td className="px-4 py-2.5 font-mono font-medium text-accent">{row.name}</td>
                    <td className="px-4 py-2.5 text-ink">{row.role}</td>
                    <td className="px-4 py-2.5">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Code example */}
        <section id="code" className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-ink">Python Example (OpenCV)</h2>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-elevated px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:text-ink"
            >
              {copied ? <Check className="h-3 w-3 text-ok" /> : <Copy className="h-3 w-3" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="overflow-hidden rounded-xl border border-border bg-[#0a0b0e]">
            <pre className="overflow-x-auto p-4 font-mono text-[12.5px] leading-relaxed text-zinc-200">
              <code>{topic.code}</code>
            </pre>
            <div className="border-t border-border bg-surface px-4 py-2.5 text-xs text-ink-secondary">
              <strong className="text-ink">Output:</strong> {topic.outputNote}
            </div>
          </div>
        </section>

        {/* Pros & Pitfalls */}
        <section id="takeaways" className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-ok/30 bg-ok/[0.04] p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Advantages
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-ink-secondary">
              {topic.pros.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-ok" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-warn/30 bg-warn/[0.05] p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Common Pitfalls
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-ink-secondary">
              {topic.pitfalls.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Interactive Quick-Check Quiz */}
        {quiz.length > 0 && (
          <section id="quiz" className="vl-card space-y-4 rounded-xl border border-indigo-500/30 bg-indigo-500/[0.04] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
                <HelpCircle className="h-4 w-4 text-indigo-300" />
                Quick Check
              </h2>
              {quizAllCorrect && (
                <span className="inline-flex items-center gap-1 rounded-full border border-ok/40 bg-ok/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  All correct!
                </span>
              )}
            </div>

            <div className="space-y-4">
              {quiz.map((q, qIdx) => {
                const picked = answers[qIdx];
                const isRight = picked === q.answerIndex;
                return (
                  <div key={q.question} className="space-y-2.5 rounded-lg border border-border bg-canvas/70 p-4">
                    <div className="text-sm font-medium text-ink">
                      <span className="mr-1.5 font-mono text-xs text-accent">Q{qIdx + 1}.</span>
                      {q.question}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {q.options.map((opt, oIdx) => {
                        const chosen = picked === oIdx;
                        const correctOpt = oIdx === q.answerIndex;
                        let cls =
                          'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink';
                        if (picked !== undefined) {
                          if (correctOpt) {
                            cls = 'border-ok/60 bg-ok/15 text-emerald-200';
                          } else if (chosen && !correctOpt) {
                            cls = 'border-danger/60 bg-danger/15 text-red-200';
                          } else {
                            cls = 'border-border bg-surface/50 text-ink-muted';
                          }
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                            className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {picked !== undefined && (
                      <p
                        className={`text-xs leading-relaxed ${
                          isRight ? 'text-emerald-300' : 'text-amber-200'
                        }`}
                      >
                        <strong>{isRight ? 'Correct! ' : 'Not quite — '}</strong>
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Checkpoint action bar */}
        <section className="vl-card flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-5 py-4">
          <div>
            <div className="text-xs font-semibold text-ink">
              {isCompleted ? 'Topic checkpoint completed!' : 'Finished reading this topic?'}
            </div>
            <div className="mt-0.5 text-[11px] text-ink-secondary">
              Save your checkpoint so it shows up in Course Mastery and you can pick up right where you left off.
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleToggleRead}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                isCompleted
                  ? 'border-ok/50 bg-ok/15 text-emerald-200'
                  : 'border-accent/50 bg-accent-soft text-ink hover:bg-accent hover:text-white'
              }`}
            >
              <CheckCircle2 className={`h-3.5 w-3.5 ${isCompleted ? 'text-ok' : ''}`} />
              {isCompleted ? 'Completed ✓' : 'Mark Checkpoint Complete'}
            </button>
          </div>
        </section>

        {/* Prev / Next Topic pager */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          {prevTopic ? (
            <button
              type="button"
              onClick={() =>
                onNavigate({ page: 'topic', unitId: prevTopic.unitId, topicSlug: prevTopic.slug })
              }
              className="rounded-lg border border-border bg-surface px-3.5 py-2 text-left text-xs hover:border-border-strong hover:bg-elevated"
            >
              <div className="text-[10px] uppercase tracking-wider text-ink-muted">Previous Topic</div>
              <div className="font-medium text-ink">← {prevTopic.title}</div>
            </button>
          ) : (
            <div />
          )}
          {nextTopic && (
            <button
              type="button"
              onClick={() =>
                onNavigate({ page: 'topic', unitId: nextTopic.unitId, topicSlug: nextTopic.slug })
              }
              className="rounded-lg border border-border bg-surface px-3.5 py-2 text-right text-xs hover:border-border-strong hover:bg-elevated"
            >
              <div className="text-[10px] uppercase tracking-wider text-ink-muted">Next Topic</div>
              <div className="inline-flex items-center gap-1 font-medium text-ink">
                {nextTopic.title}
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>
          )}
        </footer>
      </article>

      {/* Right sticky sidebar: Unit topics list + TOC */}
      <aside className="hidden space-y-4 xl:block">
        <div className="sticky top-20 space-y-4">
          <div className="rounded-xl border border-border bg-surface p-3.5">
            <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              On This Page
            </div>
            <ul className="space-y-1.5 text-xs text-ink-secondary">
              <li><a href="#overview" className="hover:text-ink">Overview</a></li>
              {topic.formula && <li><a href="#formula" className="hover:text-ink">Mathematical Formula</a></li>}
              <li><a href="#how-it-works" className="hover:text-ink">How It Works</a></li>
              <li><a href="#parameters" className="hover:text-ink">Parameters Table</a></li>
              <li><a href="#code" className="hover:text-ink">Python Example</a></li>
              <li><a href="#takeaways" className="hover:text-ink">Pros & Pitfalls</a></li>
              {quiz.length > 0 && <li><a href="#quiz" className="hover:text-ink">Quick Check Quiz</a></li>}
            </ul>
          </div>

          <div className="rounded-xl border border-border bg-surface p-3.5">
            <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Unit {mod.unitNumber} Topics
            </div>
            <ul className="space-y-1">
              {unitTopics.map((t) => {
                const active = t.slug === topic.slug;
                const read = isTopicRead(unitId, t.slug);
                return (
                  <li key={t.slug}>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({ page: 'topic', unitId: unitId, topicSlug: t.slug })
                      }
                      className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                        active
                          ? 'bg-accent-soft font-medium text-ink'
                          : 'text-ink-secondary hover:bg-elevated hover:text-ink'
                      }`}
                    >
                      <span className="truncate">{t.title}</span>
                      {read && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-ok" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </aside>
    </div>
  );
}
