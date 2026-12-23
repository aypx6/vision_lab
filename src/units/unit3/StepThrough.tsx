import { useMemo } from 'react';
import type { FilterMode, KernelSize, RgbaImage } from '../../types/vision';
import { computePixelStepThrough } from '../../lib/kernel';

interface StepThroughProps {
  image: RgbaImage;
  x: number;
  y: number;
  size: KernelSize;
  values: number[];
  normalize: boolean;
  mode: FilterMode;
  onMove: (nx: number, ny: number) => void;
}

export function StepThrough({
  image,
  x,
  y,
  size,
  values,
  normalize,
  mode,
  onMove,
}: StepThroughProps) {
  const result = useMemo(
    () => computePixelStepThrough(image, x, y, size, values, normalize, mode),
    [image, x, y, size, values, normalize, mode],
  );

  const nudge = (dx: number, dy: number) => {
    onMove(
      Math.max(0, Math.min(image.width - 1, x + dx)),
      Math.max(0, Math.min(image.height - 1, y + dy)),
    );
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-ink">
            Single-pixel arithmetic at{' '}
            <code className="font-mono text-accent">
              ({result.centerX}, {result.centerY})
            </code>
          </h3>
          <p className="text-[11px] text-ink-muted">
            Click anywhere on the image (or nudge below) to trace{' '}
            {mode === 'convolution' ? 'true convolution (flipped 180°)' : 'correlation (filter2D)'}{' '}
            on grayscale intensity Y with <code className="font-mono">BORDER_REFLECT_101</code>.
          </p>
        </div>

        <div className="flex items-center gap-1 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => nudge(-1, 0)}
            className="rounded border border-border bg-elevated px-2 py-1 text-ink-secondary hover:text-ink"
            aria-label="Move step-through pixel left"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => nudge(0, -1)}
            className="rounded border border-border bg-elevated px-2 py-1 text-ink-secondary hover:text-ink"
            aria-label="Move step-through pixel up"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => nudge(0, 1)}
            className="rounded border border-border bg-elevated px-2 py-1 text-ink-secondary hover:text-ink"
            aria-label="Move step-through pixel down"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={() => nudge(1, 0)}
            className="rounded border border-border bg-elevated px-2 py-1 text-ink-secondary hover:text-ink"
            aria-label="Move step-through pixel right"
          >
            →
          </button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {result.cells.map((cell, idx) => (
            <div
              key={idx}
              className={`rounded-md border px-2 py-1.5 font-mono text-[10px] leading-snug ${
                cell.wasBorderReflected
                  ? 'border-warn/40 bg-warn/10'
                  : 'border-border bg-elevated'
              }`}
              title={
                cell.wasBorderReflected
                  ? `Border reflected to (${cell.imgX}, ${cell.imgY})`
                  : `Source pixel (${cell.imgX}, ${cell.imgY})`
              }
            >
              <div className="flex items-center justify-between text-ink-muted">
                <span>Y={cell.pixelValue}</span>
                {cell.wasBorderReflected && <span className="text-[9px] text-amber-300">refl</span>}
              </div>
              <div className="text-indigo-300">× {Number(cell.weight.toFixed(3))}</div>
              <div className="font-semibold text-ink">= {Number(cell.product.toFixed(2))}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-col justify-center gap-2 rounded-lg border border-accent/30 bg-accent-soft/40 px-4 py-3 font-mono text-xs md:w-44">
          <div>
            <div className="text-[10px] text-ink-muted">Weighted sum</div>
            <div className="text-base font-semibold tabular-nums text-indigo-200">
              {result.sum.toFixed(2)}
            </div>
          </div>
          <div className="h-px bg-border" />
          <div>
            <div className="text-[10px] text-ink-muted">clip(sum, 0, 255)</div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tabular-nums text-ink">{result.clampedOutput}</span>
              <span
                className="inline-block h-5 w-5 rounded border border-border-strong"
                style={{
                  backgroundColor: `rgb(${result.clampedOutput}, ${result.clampedOutput}, ${result.clampedOutput})`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
