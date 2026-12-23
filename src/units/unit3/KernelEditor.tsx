import { ArrowLeftRight, RotateCcw, RotateCw } from 'lucide-react';
import {
  KERNEL_PRESETS,
  flipKernel180,
  kernelSum,
  normalizeKernel,
} from '../../lib/kernel';
import type { FilterMode, KernelPreset, KernelSize } from '../../types/vision';

interface KernelEditorProps {
  size: KernelSize;
  preset: KernelPreset;
  values: number[];
  normalize: boolean;
  mode: FilterMode;
  onSizeChange: (size: KernelSize) => void;
  onPresetSelect: (preset: Exclude<KernelPreset, 'custom'>) => void;
  onValueChange: (index: number, value: number) => void;
  onNormalizeChange: (norm: boolean) => void;
  onModeChange: (mode: FilterMode) => void;
}

export function KernelEditor({
  size,
  preset,
  values,
  normalize,
  mode,
  onSizeChange,
  onPresetSelect,
  onValueChange,
  onNormalizeChange,
  onModeChange,
}: KernelEditorProps) {
  const sum = kernelSum(values);
  const normalized = normalizeKernel(values, normalize);
  const isSymmetric = values.every((v, i) => v === values[values.length - 1 - i]);
  const flipped = flipKernel180(normalized);

  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-ink">Kernel Matrix</h3>
        <div className="flex items-center gap-1.5">
          {preset !== 'custom' && (
            <button
              type="button"
              onClick={() => onPresetSelect(preset)}
              className="inline-flex items-center gap-1 rounded border border-border bg-elevated px-2 py-0.5 text-[10px] text-ink-muted hover:text-ink"
              title="Reset preset values"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Reset
            </button>
          )}
          <div className="inline-flex rounded-md border border-border bg-canvas p-0.5">
            {([3, 5] as KernelSize[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSizeChange(s)}
                className={`rounded px-2 py-0.5 font-mono text-[11px] font-medium ${
                  size === s
                    ? 'bg-elevated text-ink ring-1 ring-border-strong'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {s}×{s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-1.5">
        {KERNEL_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPresetSelect(p.id)}
            title={p.description}
            className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
              preset === p.id
                ? 'border-accent/60 bg-accent-soft text-ink'
                : 'border-border bg-elevated text-ink-secondary hover:text-ink'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Editable heat-tinted grid */}
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {values.map((val, idx) => {
          const isCenter = idx === Math.floor(values.length / 2);
          const maxAbs = Math.max(1, ...values.map((v) => Math.abs(v)));
          const alpha = Math.min(0.32, (Math.abs(val) / maxAbs) * 0.32);
          const tint =
            val > 0
              ? `rgba(34, 197, 94, ${alpha.toFixed(2)})`
              : val < 0
                ? `rgba(244, 63, 94, ${alpha.toFixed(2)})`
                : undefined;
          return (
            <input
              key={idx}
              type="number"
              step="any"
              aria-label={`Kernel row ${Math.floor(idx / size) + 1} column ${(idx % size) + 1}`}
              value={val}
              style={tint ? { backgroundColor: tint } : undefined}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                onValueChange(idx, Number.isFinite(parsed) ? parsed : 0);
              }}
              className={`h-9 w-full rounded-md border bg-elevated px-1 text-center font-mono text-xs tabular-nums text-ink transition-colors focus:border-accent ${
                isCenter ? 'border-accent/60 ring-1 ring-accent/30' : 'border-border'
              }`}
            />
          );
        })}
      </div>
      <div className="flex items-center justify-end gap-3 text-[10px] text-ink-muted">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-xs bg-emerald-500/45" />
          positive weight
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-xs bg-rose-500/45" />
          negative weight
        </span>
      </div>

      {/* Normalization & Sum */}
      <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-elevated/70 px-3 py-2">
        <div>
          <div className="text-xs font-medium text-ink">Normalise by sum</div>
          <div className="font-mono text-[11px] text-ink-muted">
            sum = {Number(sum.toFixed(3))}
            {normalize && Math.abs(sum) < 1e-9 && ' (skipped: sum is 0)'}
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={normalize}
          onClick={() => onNormalizeChange(!normalize)}
          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
            normalize ? 'border-accent bg-accent' : 'border-border-strong bg-canvas'
          }`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
              normalize ? 'translate-x-4' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Correlation vs Convolution */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-ink">Operator mode</span>
          {!isSymmetric && (
            <span className="inline-flex items-center gap-1 rounded bg-warn/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
              <RotateCw className="h-2.5 w-2.5" />
              Asymmetric
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onModeChange('correlation')}
            className={`rounded-md border px-2.5 py-1.5 text-left text-[11px] font-medium ${
              mode === 'correlation'
                ? 'border-accent/60 bg-accent-soft text-ink'
                : 'border-border bg-elevated text-ink-secondary hover:text-ink'
            }`}
          >
            <div>Correlation</div>
            <div className="text-[10px] text-ink-muted">cv2.filter2D default</div>
          </button>
          <button
            type="button"
            onClick={() => onModeChange('convolution')}
            className={`rounded-md border px-2.5 py-1.5 text-left text-[11px] font-medium ${
              mode === 'convolution'
                ? 'border-accent/60 bg-accent-soft text-ink'
                : 'border-border bg-elevated text-ink-secondary hover:text-ink'
            }`}
          >
            <div>Convolution</div>
            <div className="text-[10px] text-ink-muted">Kernel flipped 180°</div>
          </button>
        </div>
        <p className="flex items-start gap-1.5 text-[11px] leading-snug text-ink-muted">
          <ArrowLeftRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
          <span>
            {isSymmetric
              ? 'This kernel is 180° symmetric, so correlation and convolution give the exact same output. Try Emboss to see them diverge.'
              : mode === 'convolution'
                ? `Flipped 180° before filter2D: top-left weight becomes ${Number((flipped[0] ?? 0).toFixed(3))}.`
                : 'Using unflipped weights (cross-correlation), exactly as cv2.filter2D computes.'}
          </span>
        </p>
      </div>
    </div>
  );
}
