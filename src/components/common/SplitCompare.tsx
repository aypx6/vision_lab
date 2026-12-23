import React, { useEffect, useRef, useState } from 'react';
import { Columns2, Download, Maximize2, MoveHorizontal, Upload } from 'lucide-react';
import type { RgbaImage } from '../../types/vision';
import { drawRgbaToCanvas } from '../../lib/imageUtils';
import { showToast } from './Toast';

type CompareMode = 'split' | 'side' | 'after';

interface SplitCompareProps {
  before: RgbaImage;
  after: RgbaImage | null;
  beforeLabel?: string;
  afterLabel?: string;
  /** Optional click/hover callback reporting image pixel coordinates */
  onPixelHover?: (x: number, y: number, lock?: boolean) => void;
  /** Optional callback enabling drag-and-drop image upload right on the preview */
  onFileDrop?: (file: File) => void;
  highlightPixel?: { x: number; y: number } | null;
  className?: string;
}

export function SplitCompare({
  before,
  after,
  beforeLabel = 'Before',
  afterLabel = 'After',
  onPixelHover,
  onFileDrop,
  highlightPixel,
  className = '',
}: SplitCompareProps) {
  const [split, setSplit] = useState(50);
  const [dragging, setDragging] = useState(false);
  const [viewMode, setViewMode] = useState<CompareMode>('split');
  const [fileDragOver, setFileDragOver] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const beforeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const afterCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (beforeCanvasRef.current) {
      drawRgbaToCanvas(beforeCanvasRef.current, before);
    }
  }, [before, viewMode]);

  useEffect(() => {
    if (afterCanvasRef.current && after) {
      drawRgbaToCanvas(afterCanvasRef.current, after);
    }
  }, [after, viewMode]);

  const handleDownload = () => {
    const target = after ?? before;
    const canvas = document.createElement('canvas');
    drawRgbaToCanvas(canvas, target);
    const link = document.createElement('a');
    link.download = 'visionlab-output.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Saved visionlab-output.png', 'ok');
  };

  const updateSplitFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplit(Math.max(0, Math.min(100, pct)));
  };

  const mapPointerToPixel = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.floor(((clientX - rect.left) / rect.width) * before.width);
    const y = Math.floor(((clientY - rect.top) / rect.height) * before.height);
    if (x < 0 || y < 0 || x >= before.width || y >= before.height) return null;
    return { x, y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      updateSplitFromClientX(e.clientX);
      return;
    }
    if (onPixelHover) {
      const pt = mapPointerToPixel(e.clientX, e.clientY);
      if (pt) onPixelHover(pt.x, pt.y, false);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (onPixelHover) {
      const pt = mapPointerToPixel(e.clientX, e.clientY);
      if (pt) onPixelHover(pt.x, pt.y, true);
    }
  };

  const handleDividerPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateSplitFromClientX(e.clientX);
  };

  const handleDividerPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragging) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setDragging(false);
    }
  };

  const handleDividerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSplit((s) => Math.max(0, s - 5));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSplit((s) => Math.min(100, s + 5));
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!onFileDrop || !e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    setFileDragOver(true);
  };

  const handleDragLeave = () => setFileDragOver(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (!onFileDrop) return;
    e.preventDefault();
    setFileDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileDrop(file);
      showToast(`Loaded ${file.name}`, 'info');
    }
  };

  const showControls = Boolean(after);
  const aspectStyle = { aspectRatio: `${before.width} / ${before.height}` };

  return (
    <div className="space-y-2">
      {/* Compact toolbar: view mode switcher + PNG export */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {showControls ? (
          <div
            className="inline-flex rounded-lg border border-border bg-surface p-0.5 text-[11px]"
            role="group"
            aria-label="Comparison view mode"
          >
            {(
              [
                { id: 'split', label: 'Split', icon: MoveHorizontal },
                { id: 'side', label: 'Side-by-side', icon: Columns2 },
                { id: 'after', label: 'Output only', icon: Maximize2 },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = viewMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setViewMode(opt.id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
                    active
                      ? 'bg-elevated text-ink ring-1 ring-border-strong'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="text-[11px] text-ink-muted">
            {onFileDrop ? 'Tip: drop any PNG/JPEG right onto the canvas' : beforeLabel}
          </div>
        )}

        <button
          type="button"
          onClick={handleDownload}
          className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
          title="Download current output as PNG"
        >
          <Download className="h-3 w-3" />
          Export PNG
        </button>
      </div>

      {/* Preview surface (supports drag-and-drop image upload) */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="relative"
      >
        {showControls && viewMode === 'side' ? (
          <div className={`grid gap-2 sm:grid-cols-2 ${className}`}>
            <div style={aspectStyle} className="bg-checker relative overflow-hidden rounded-xl border border-border">
              <canvas ref={beforeCanvasRef} className="h-full w-full object-contain" aria-label={beforeLabel} />
              <div className="pointer-events-none absolute left-2.5 top-2.5 rounded-md border border-white/10 bg-black/65 px-2 py-0.5 text-[11px] font-medium text-ink">
                {beforeLabel}
              </div>
            </div>
            <div style={aspectStyle} className="bg-checker relative overflow-hidden rounded-xl border border-border">
              <canvas ref={afterCanvasRef} className="h-full w-full object-contain" aria-label={afterLabel} />
              <div className="pointer-events-none absolute left-2.5 top-2.5 rounded-md border border-white/10 bg-black/65 px-2 py-0.5 text-[11px] font-medium text-ink">
                {afterLabel}
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={containerRef}
            style={aspectStyle}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            onPointerUp={() => setDragging(false)}
            className={`bg-checker relative w-full overflow-hidden rounded-xl border border-border select-none ${
              onPixelHover ? 'cursor-crosshair' : ''
            } ${className}`}
          >
            {/* After layer */}
            {showControls && (
              <canvas
                ref={afterCanvasRef}
                className="absolute inset-0 h-full w-full object-contain"
                aria-label={afterLabel}
              />
            )}

            {/* Before layer */}
            {(!showControls || viewMode === 'split') && (
              <div
                className="absolute inset-0 overflow-hidden"
                style={showControls ? { clipPath: `inset(0 ${100 - split}% 0 0)` } : undefined}
              >
                <canvas
                  ref={beforeCanvasRef}
                  className="h-full w-full object-contain"
                  aria-label={beforeLabel}
                />
              </div>
            )}

            {/* Crosshair marker */}
            {highlightPixel && (
              <div
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${((highlightPixel.x + 0.5) / before.width) * 100}%`,
                  top: `${((highlightPixel.y + 0.5) / before.height) * 100}%`,
                }}
              >
                <div className="h-4 w-4 rounded-xs border-2 border-accent shadow-[0_0_0_1px_rgba(0,0,0,0.85)]" />
              </div>
            )}

            {/* Labels */}
            {(!showControls || viewMode === 'split') && (
              <div className="pointer-events-none absolute left-2.5 top-2.5 rounded-md border border-white/10 bg-black/65 px-2 py-0.5 text-[11px] font-medium text-ink backdrop-blur-xs">
                {beforeLabel}
              </div>
            )}
            {showControls && (
              <div className="pointer-events-none absolute right-2.5 top-2.5 rounded-md border border-white/10 bg-black/65 px-2 py-0.5 text-[11px] font-medium text-ink backdrop-blur-xs">
                {afterLabel}
              </div>
            )}

            {/* Split divider handle */}
            {showControls && viewMode === 'split' && (
              <div
                className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white/80 shadow-[0_0_8px_rgba(0,0,0,0.75)]"
                style={{ left: `${split}%` }}
              >
                <button
                  type="button"
                  role="slider"
                  aria-label="Before and after split comparison"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(split)}
                  onPointerDown={handleDividerPointerDown}
                  onPointerMove={(e) => {
                    if (dragging) updateSplitFromClientX(e.clientX);
                  }}
                  onPointerUp={handleDividerPointerUp}
                  onKeyDown={handleDividerKeyDown}
                  className="pointer-events-auto absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border border-border-strong bg-elevated/95 text-ink shadow-md transition-transform hover:scale-105"
                >
                  <MoveHorizontal className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Drag-and-drop overlay */}
        {fileDragOver && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl border-2 border-dashed border-accent bg-accent-soft/80 backdrop-blur-xs">
            <div className="flex flex-col items-center gap-1.5 text-sm font-semibold text-ink">
              <Upload className="h-6 w-6 text-accent" />
              Drop image to load in Lab
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
