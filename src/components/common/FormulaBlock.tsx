import { Sparkles } from 'lucide-react';

interface SymbolDef {
  symbol: string;
  meaning: string;
}

interface FormulaBlockProps {
  title: string;
  tag?: string;
  intuition: string;
  useCase: string;
  formula: string;
  symbols: SymbolDef[];
  note?: string;
  takeaway?: string;
}

export function FormulaBlock({
  title,
  tag,
  intuition,
  useCase,
  formula,
  symbols,
  note,
  takeaway,
}: FormulaBlockProps) {
  return (
    <article className="vl-card flex flex-col rounded-xl border border-border bg-surface p-5 transition-colors hover:border-border-strong">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold tracking-tight text-ink">{title}</h3>
        {tag && (
          <span className="shrink-0 rounded-full border border-border-strong bg-elevated px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-ink-secondary">
            {tag}
          </span>
        )}
      </div>

      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{intuition}</p>

      <div className="mt-3 rounded-lg border border-border bg-canvas/75 px-3.5 py-2.5 text-xs text-ink-secondary">
        <span className="font-semibold text-ink">Real use case:</span> {useCase}
      </div>

      <div className="mt-4 overflow-x-auto rounded-lg border border-accent/25 bg-accent-soft/45 px-4 py-3 font-mono text-sm text-indigo-200">
        {formula}
      </div>

      <dl className="mt-4 grid gap-2 sm:grid-cols-2">
        {symbols.map((s) => (
          <div
            key={s.symbol}
            className="flex items-start gap-2.5 rounded-lg border border-border bg-elevated/60 px-3 py-2"
          >
            <dt className="shrink-0 font-mono text-xs font-semibold text-accent">{s.symbol}</dt>
            <dd className="text-xs leading-snug text-ink-secondary">{s.meaning}</dd>
          </div>
        ))}
      </dl>

      {takeaway && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-ok/25 bg-ok/5 px-3 py-2 text-xs text-emerald-200/90">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />
          <span>{takeaway}</span>
        </div>
      )}

      {note && (
        <p className="mt-3 border-l-2 border-warn/60 pl-3 text-xs leading-relaxed text-amber-200/90">
          {note}
        </p>
      )}
    </article>
  );
}
