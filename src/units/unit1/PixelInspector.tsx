import React, { useMemo } from 'react';
import { Lock, Unlock } from 'lucide-react';
import type { RgbaImage } from '../../types/vision';
import { rgbToGray, rgbToHsvOpenCV } from '../../lib/color';

interface PixelInspectorProps {
  image: RgbaImage;
  x: number;
  y: number;
  locked: boolean;
  onToggleLock: () => void;
  onMove: (nx: number, ny: number) => void;
}

const MATRIX_RADIUS = 3; // 7x7 zoomed neighborhood

export function PixelInspector({
  image,
  x,
  y,
  locked,
  onToggleLock,
  onMove,
}: PixelInspectorProps) {
  const cx = Math.max(0, Math.min(image.width - 1, x));
  const cy = Math.max(0, Math.min(image.height - 1, y));

  const centerInfo = useMemo(() => {
    const idx = (cy * image.width + cx) * 4;
    const r = image.data[idx] ?? 0;
    const g = image.data[idx + 1] ?? 0;
    const b = image.data[idx + 2] ?? 0;
    const hsv = rgbToHsvOpenCV(r, g, b);
    const gray = rgbToGray(r, g, b);
    return { r, g, b, hsv, gray };
  }, [image, cx, cy]);

  const neighborhood = useMemo(() => {
    const rows: {
      px: number;
      py: number;
      inBounds: boolean;
      r: number;
      g: number;
      b: number;
      gray: number;
    }[][] = [];
    for (let dy = -MATRIX_RADIUS; dy <= MATRIX_RADIUS; dy++) {
      const row: {
        px: number;
        py: number;
        inBounds: boolean;
        r: number;
        g: number;
        b: number;
        gray: number;
      }[] = [];
      for (let dx = -MATRIX_RADIUS; dx <= MATRIX_RADIUS; dx++) {
        const px = cx + dx;
        const py = cy + dy;
        const inBounds = px >= 0 && py >= 0 && px < image.width && py < image.height;
        if (!inBounds) {
          row.push({ px, py, inBounds: false, r: 0, g: 0, b: 0, gray: 0 });
        } else {
          const i = (py * image.width + px) * 4;
          const r = image.data[i] ?? 0;
          const g = image.data[i + 1] ?? 0;
          const b = image.data[i + 2] ?? 0;
          row.push({ px, py, inBounds: true, r, g, b, gray: rgbToGray(r, g, b) });
        }
      }
      rows.push(row);
    }
    return rows;
  }, [image, cx, cy]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onMove(Math.max(0, cx - step), cy);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onMove(Math.min(image.width - 1, cx + step), cy);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      onMove(cx, Math.max(0, cy - step));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onMove(cx, Math.min(image.height - 1, cy + step));
    }
  };

  return (
    <div
      className="space-y-3 rounded-xl border border-border bg-surface p-3.5"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Pixel inspector. Use arrow keys to move one pixel, or Shift with arrow keys to move ten pixels."
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className="h-8 w-8 rounded-md border border-border-strong shadow-inner"
            style={{ backgroundColor: `rgb(${centerInfo.r}, ${centerInfo.g}, ${centerInfo.b})` }}
            aria-label="Selected pixel swatch"
          />
          <div>
            <div className="font-mono text-xs font-semibold tabular-nums text-ink">
              (x={cx}, y={cy})
            </div>
            <div className="text-[11px] text-ink-muted">
              {locked ? 'Locked — click image or press unlock' : 'Hover, tap or use arrow keys'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleLock}
          aria-pressed={locked}
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium ${
            locked
              ? 'border-accent/50 bg-accent-soft text-ink'
              : 'border-border bg-elevated text-ink-secondary hover:text-ink'
          }`}
        >
          {locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
          {locked ? 'Locked' : 'Lock'}
        </button>
      </div>

      {/* Numeric readouts */}
      <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
        <div className="rounded-lg border border-border bg-elevated px-2.5 py-2">
          <div className="text-[10px] text-ink-muted">RGB</div>
          <div className="mt-0.5 tabular-nums text-ink">
            {centerInfo.r}, {centerInfo.g}, {centerInfo.b}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-elevated px-2.5 py-2">
          <div className="text-[10px] text-ink-muted">HSV (H:0–179)</div>
          <div className="mt-0.5 tabular-nums text-indigo-300">
            {centerInfo.hsv.h}, {centerInfo.hsv.s}, {centerInfo.hsv.v}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-elevated px-2.5 py-2">
          <div className="text-[10px] text-ink-muted">Gray Y</div>
          <div className="mt-0.5 tabular-nums text-ink">{centerInfo.gray}</div>
        </div>
      </div>

      {/* 7x7 Zoomed neighbourhood matrix */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-ink-muted">
          <span>7×7 neighbourhood (intensity Y)</span>
          <span className="font-mono">
            Shift+Arrows = ±10 px
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {neighborhood.flat().map((cell, idx) => {
            const isCenter = cell.px === cx && cell.py === cy;
            const textLight = cell.gray < 128;
            return (
              <button
                key={idx}
                type="button"
                disabled={!cell.inBounds}
                onClick={() => cell.inBounds && onMove(cell.px, cell.py)}
                style={
                  cell.inBounds
                    ? { backgroundColor: `rgb(${cell.r}, ${cell.g}, ${cell.b})` }
                    : undefined
                }
                title={
                  cell.inBounds
                    ? `(${cell.px}, ${cell.py}) RGB(${cell.r},${cell.g},${cell.b}) Y=${cell.gray}`
                    : 'Out of bounds'
                }
                className={`flex aspect-square items-center justify-center rounded-sm font-mono text-[10px] tabular-nums transition-transform ${
                  !cell.inBounds
                    ? 'cursor-default border border-dashed border-border bg-canvas text-ink-muted/40'
                    : isCenter
                      ? 'z-10 scale-105 ring-2 ring-accent ring-offset-1 ring-offset-surface'
                      : 'border border-black/30 hover:scale-105'
                } ${textLight ? 'text-white/95 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]' : 'text-zinc-950'}`}
              >
                {cell.inBounds ? cell.gray : '—'}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
