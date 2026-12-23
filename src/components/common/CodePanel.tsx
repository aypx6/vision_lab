import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Code2, Copy } from 'lucide-react';
import { showToast } from './Toast';

interface CodePanelProps {
  title?: string;
  code: string;
  defaultOpen?: boolean;
}

export function CodePanel({
  title = 'Equivalent Python (OpenCV + NumPy)',
  code,
  defaultOpen = false,
}: CodePanelProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      showToast('Copied Python snippet to clipboard', 'ok');
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback ignored gracefully
    }
  };

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex flex-1 items-center gap-2 text-left text-xs font-medium text-ink-secondary hover:text-ink"
        >
          <Code2 className="h-4 w-4 text-accent" />
          <span>{title}</span>
          <span className="ml-1 hidden rounded border border-border bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-ink-muted sm:inline">
            runs on input.png
          </span>
          {open ? (
            <ChevronUp className="ml-auto h-4 w-4 text-ink-muted" />
          ) : (
            <ChevronDown className="ml-auto h-4 w-4 text-ink-muted" />
          )}
        </button>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-elevated px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-ok" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </button>
      </div>

      {open && (
        <div className="border-t border-border bg-[#0a0b0e] p-3.5">
          <pre className="overflow-x-auto font-mono text-[12px] leading-relaxed text-zinc-200">
            <code>{code}</code>
          </pre>
        </div>
      )}
    </section>
  );
}
