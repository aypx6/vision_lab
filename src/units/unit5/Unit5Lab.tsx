import { useMemo, useRef, useState } from 'react';
import { Box, BrainCircuit, Scan } from 'lucide-react';
import type { ImageSourceState } from '../../hooks/useImageSource';
import { useProcessedPreview } from '../../hooks/useProcessedPreview';
import { computeIoU } from '../../lib/iou';
import { pythonCNN, pythonIoU } from '../../lib/pythonCode';
import type {
  ApiOpPayload,
  Box2D,
  CnnActivation,
  CnnFilter,
  CnnPool,
  Unit5LabTool,
} from '../../types/vision';
import { ImageSourceBar } from '../../components/common/ImageSourceBar';
import { SplitCompare } from '../../components/common/SplitCompare';
import { ControlSlider } from '../../components/common/ControlSlider';
import { CodePanel } from '../../components/common/CodePanel';

interface Unit5LabProps {
  source: ImageSourceState;
}

const TOOLS: { id: Unit5LabTool; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'cnn', label: 'CNN Feature Map', icon: BrainCircuit },
  { id: 'detect', label: 'Detection & NMS', icon: Scan },
  { id: 'iou', label: 'IoU Calculator', icon: Box },
];

const FILTERS: { id: CnnFilter; label: string }[] = [
  { id: 'edge_v', label: 'Vertical Edge' },
  { id: 'edge_h', label: 'Horizontal Edge' },
  { id: 'edge_diag', label: 'Diagonal Edge' },
  { id: 'sharpen', label: 'Sharpen' },
  { id: 'blur', label: 'Box Blur' },
  { id: 'laplacian', label: 'Laplacian' },
];

export function Unit5Lab({ source }: Unit5LabProps) {
  const [tool, setTool] = useState<Unit5LabTool>('cnn');

  // CNN state
  const [filter, setFilter] = useState<CnnFilter>('edge_v');
  const [activation, setActivation] = useState<CnnActivation>('relu');
  const [pool, setPool] = useState<CnnPool>('max');
  const [poolSize, setPoolSize] = useState<2 | 4>(2);

  // Detection & NMS state
  const [nmsIou, setNmsIou] = useState(0.45);
  const [minScore, setMinScore] = useState(0.35);
  const [showSuppressed, setShowSuppressed] = useState(true);

  // Interactive IoU boxes (400×300 canvas space)
  const [boxA, setBoxA] = useState<Box2D>({ x: 70, y: 60, w: 140, h: 110 });
  const [boxB, setBoxB] = useState<Box2D>({ x: 130, y: 95, w: 150, h: 110 });

  const apiPayload = useMemo<ApiOpPayload | null>(() => {
    if (tool === 'iou') return null;
    if (tool === 'cnn') {
      return { op: 'unit5_cnn', filter, activation, pool, poolSize };
    }
    return { op: 'unit5_detect', nmsIou, minScore, showSuppressed };
  }, [tool, filter, activation, pool, poolSize, nmsIou, minScore, showSuppressed]);

  const preview = useProcessedPreview(source.image, apiPayload, JSON.stringify(apiPayload));
  const iouResult = useMemo(() => computeIoU(boxA, boxB), [boxA, boxB]);

  const pythonCode =
    tool === 'cnn'
      ? pythonCNN({ filter, activation, pool, poolSize })
      : tool === 'iou'
        ? pythonIoU()
        : `# Classical OpenCV contour-blob detection + greedy NMS\n# Keep box if IoU with all higher-score kept boxes < ${nmsIou.toFixed(2)}\n${pythonIoU()}`;

  const outShape = preview.meta?.outputShape as [number, number] | undefined;
  const inShape = preview.meta?.inputShape as [number, number] | undefined;

  return (
    <div className="space-y-4">
      {tool !== 'iou' && (
        <ImageSourceBar source={source} elapsedMs={preview.elapsedMs} processing={preview.processing} />
      )}

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Unit 5 lab tools">
        {TOOLS.map((t) => {
          const Icon = t.icon;
          const active = tool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTool(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-accent/50 bg-accent-soft text-ink'
                  : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tool === 'iou' ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <IoUCanvas boxA={boxA} boxB={boxB} iou={iouResult} onBoxBChange={setBoxB} />

          <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
            <div className="flex items-baseline justify-between">
              <h3 className="text-xs font-semibold text-ink">Intersection over Union</h3>
              <span className="font-mono text-lg font-bold tabular-nums text-accent">
                {iouResult.iou.toFixed(3)}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
              <div className="rounded-lg border border-border bg-elevated p-2">
                <div className="text-[10px] text-ink-muted">Inter (A∩B)</div>
                <div className="mt-0.5 text-ok">{iouResult.intersectionArea}</div>
              </div>
              <div className="rounded-lg border border-border bg-elevated p-2">
                <div className="text-[10px] text-ink-muted">Union (A∪B)</div>
                <div className="mt-0.5 text-ink">{iouResult.unionArea}</div>
              </div>
              <div className="rounded-lg border border-border bg-elevated p-2">
                <div className="text-[10px] text-ink-muted">Match @0.5</div>
                <div className={`mt-0.5 font-semibold ${iouResult.iou >= 0.5 ? 'text-ok' : 'text-danger'}`}>
                  {iouResult.iou >= 0.5 ? 'YES' : 'NO'}
                </div>
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-3">
              <div className="text-[11px] font-semibold text-sky-300">Box A (Ground Truth)</div>
              <ControlSlider label="A: X" value={boxA.x} min={0} max={280} onChange={(v) => setBoxA((b) => ({ ...b, x: v }))} />
              <ControlSlider label="A: Y" value={boxA.y} min={0} max={200} onChange={(v) => setBoxA((b) => ({ ...b, y: v }))} />
            </div>

            <div className="space-y-3 border-t border-border pt-3">
              <div className="text-[11px] font-semibold text-amber-300">Box B (Prediction)</div>
              <ControlSlider label="B: X" value={boxB.x} min={0} max={280} onChange={(v) => setBoxB((b) => ({ ...b, x: v }))} />
              <ControlSlider label="B: Y" value={boxB.y} min={0} max={200} onChange={(v) => setBoxB((b) => ({ ...b, y: v }))} />
              <ControlSlider label="B: Width" value={boxB.w} min={40} max={220} onChange={(v) => setBoxB((b) => ({ ...b, w: v }))} />
              <ControlSlider label="B: Height" value={boxB.h} min={40} max={180} onChange={(v) => setBoxB((b) => ({ ...b, h: v }))} />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-3">
            <SplitCompare
              before={source.image}
              after={preview.output}
              beforeLabel="Input"
              onFileDrop={(f) => void source.uploadFile(f)}
              afterLabel={
                tool === 'cnn'
                  ? `Feature map${outShape ? ` (${outShape[1]}×${outShape[0]})` : ''}`
                  : `Kept: ${String(preview.meta?.keptCount ?? 0)} / ${String(preview.meta?.rawCount ?? 0)}`
              }
            />
            {preview.error && (
              <div role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-red-200">
                {preview.error}
              </div>
            )}
          </div>

          <div className="space-y-4">
            {tool === 'cnn' && (
              <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
                <div>
                  <h3 className="text-xs font-semibold text-ink">1. Convolution Filter (3×3)</h3>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilter(f.id)}
                        className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${
                          filter === f.id
                            ? 'border-accent/60 bg-accent-soft text-ink'
                            : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-ink">2. Activation</h3>
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {(['relu', 'leaky_relu', 'sigmoid', 'none'] as CnnActivation[]).map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setActivation(a)}
                        className={`rounded-md border px-1.5 py-1.5 text-[10px] font-medium uppercase ${
                          activation === a
                            ? 'border-accent/60 bg-accent-soft text-ink'
                            : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {a === 'leaky_relu' ? 'Leaky' : a}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-ink">3. Pooling</h3>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {(['max', 'avg', 'none'] as CnnPool[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPool(p)}
                        className={`rounded-md border px-2 py-1.5 text-xs font-medium uppercase ${
                          pool === p
                            ? 'border-accent/60 bg-accent-soft text-ink'
                            : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  {pool !== 'none' && (
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {([2, 4] as (2 | 4)[]).map((ps) => (
                        <button
                          key={ps}
                          type="button"
                          onClick={() => setPoolSize(ps)}
                          className={`rounded-md border px-2 py-1 font-mono text-xs ${
                            poolSize === ps
                              ? 'border-accent/60 bg-accent-soft text-ink'
                              : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                          }`}
                        >
                          {ps}×{ps}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {inShape && outShape && (
                  <div className="rounded-lg border border-border bg-elevated px-3 py-2 font-mono text-[11px] text-ink-secondary">
                    Shape: {inShape[1]}×{inShape[0]} → {outShape[1]}×{outShape[0]}
                    <br />
                    Sparsity (≤0): {String(preview.meta?.sparsityPct ?? 0)}%
                  </div>
                )}
              </div>
            )}

            {tool === 'detect' && (
              <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
                <div>
                  <h3 className="text-xs font-semibold text-ink">Object Detection + NMS</h3>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Classical contour-blob detector with overlapping candidate boxes. Lower the
                    NMS IoU threshold to suppress more duplicates (shown in red).
                  </p>
                </div>
                <ControlSlider
                  label="NMS IoU threshold"
                  value={nmsIou}
                  min={0.05}
                  max={0.95}
                  step={0.05}
                  formatValue={(v) => v.toFixed(2)}
                  onChange={setNmsIou}
                />
                <ControlSlider
                  label="Min confidence score"
                  value={minScore}
                  min={0.15}
                  max={0.9}
                  step={0.05}
                  formatValue={(v) => v.toFixed(2)}
                  onChange={setMinScore}
                />
                <label className="flex cursor-pointer items-center justify-between text-xs text-ink">
                  <span>Show suppressed boxes (red)</span>
                  <input
                    type="checkbox"
                    checked={showSuppressed}
                    onChange={(e) => setShowSuppressed(e.target.checked)}
                    className="h-4 w-4 accent-accent"
                  />
                </label>
                <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                  <div className="rounded-lg border border-border bg-elevated p-2">
                    <div className="text-[10px] text-ink-muted">Raw</div>
                    <div className="mt-0.5 text-ink">{String(preview.meta?.rawCount ?? 0)}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-elevated p-2">
                    <div className="text-[10px] text-ink-muted">Kept</div>
                    <div className="mt-0.5 text-ok">{String(preview.meta?.keptCount ?? 0)}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-elevated p-2">
                    <div className="text-[10px] text-ink-muted">Suppressed</div>
                    <div className="mt-0.5 text-danger">{String(preview.meta?.suppressedCount ?? 0)}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <CodePanel code={pythonCode} />
    </div>
  );
}

export function IoUCanvas({
  boxA,
  boxB,
  iou,
  onBoxBChange,
}: {
  boxA: Box2D;
  boxB: Box2D;
  iou: ReturnType<typeof computeIoU>;
  onBoxBChange?: (next: Box2D) => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    orig: Box2D;
  } | null>(null);

  const toSvgCoords = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * 400,
      y: ((clientY - rect.top) / rect.height) * 300,
    };
  };

  const beginDrag = (e: React.PointerEvent<SVGElement>, mode: 'move' | 'resize') => {
    if (!onBoxBChange) return;
    e.stopPropagation();
    svgRef.current?.setPointerCapture(e.pointerId);
    const pt = toSvgCoords(e.clientX, e.clientY);
    dragRef.current = { mode, startX: pt.x, startY: pt.y, orig: { ...boxB } };
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current || !onBoxBChange) return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    const dx = pt.x - dragRef.current.startX;
    const dy = pt.y - dragRef.current.startY;
    const o = dragRef.current.orig;
    if (dragRef.current.mode === 'move') {
      const nx = Math.round(Math.max(0, Math.min(400 - o.w, o.x + dx)));
      const ny = Math.round(Math.max(0, Math.min(300 - o.h, o.y + dy)));
      onBoxBChange({ ...o, x: nx, y: ny });
    } else {
      const nw = Math.round(Math.max(30, Math.min(400 - o.x, o.w + dx)));
      const nh = Math.round(Math.max(30, Math.min(300 - o.y, o.h + dy)));
      onBoxBChange({ ...o, w: nw, h: nh });
    }
  };

  const endDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragRef.current) {
      try {
        svgRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore already released
      }
      dragRef.current = null;
    }
  };

  return (
    <div className="bg-checker overflow-hidden rounded-xl border border-border p-3">
      <svg
        ref={svgRef}
        viewBox="0 0 400 300"
        onPointerMove={onMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="w-full touch-none rounded-lg bg-[#0d0e12]"
        role="img"
        aria-label={`Bounding box comparison showing IoU ${iou.iou.toFixed(3)}`}
      >
        <defs>
          <pattern id="iou-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#181a21" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill="url(#iou-grid)" />

        {/* Intersection shaded */}
        {iou.interRect && (
          <rect
            x={iou.interRect.x}
            y={iou.interRect.y}
            width={iou.interRect.w}
            height={iou.interRect.h}
            fill="rgba(34, 197, 94, 0.3)"
            stroke="#22c55e"
            strokeWidth="1.5"
            className="pointer-events-none"
          />
        )}

        {/* Box A (ground truth) */}
        <rect
          x={boxA.x}
          y={boxA.y}
          width={boxA.w}
          height={boxA.h}
          fill="rgba(56, 189, 248, 0.12)"
          stroke="#38bdf8"
          strokeWidth="2"
          className="pointer-events-none"
        />
        <text
          x={boxA.x + 6}
          y={Math.max(14, boxA.y - 6)}
          fill="#7dd3fc"
          fontSize="11"
          fontFamily="monospace"
          className="pointer-events-none"
        >
          Ground Truth (A)
        </text>

        {/* Box B (prediction - draggable!) */}
        <rect
          x={boxB.x}
          y={boxB.y}
          width={boxB.w}
          height={boxB.h}
          fill="rgba(245, 158, 11, 0.14)"
          stroke="#f59e0b"
          strokeWidth="2"
          strokeDasharray="6 3"
          onPointerDown={(e) => beginDrag(e, 'move')}
          className={onBoxBChange ? 'cursor-move' : ''}
        />
        <text
          x={boxB.x + 6}
          y={Math.min(292, boxB.y + boxB.h + 14)}
          fill="#fcd34d"
          fontSize="11"
          fontFamily="monospace"
          className="pointer-events-none"
        >
          Prediction (B){onBoxBChange ? ' · drag to move' : ''}
        </text>

        {/* Bottom-right resize handle */}
        {onBoxBChange && (
          <rect
            x={boxB.x + boxB.w - 7}
            y={boxB.y + boxB.h - 7}
            width="14"
            height="14"
            rx="3"
            fill="#f59e0b"
            stroke="#09090b"
            strokeWidth="2"
            onPointerDown={(e) => beginDrag(e, 'resize')}
            className="cursor-nwse-resize"
          />
        )}
      </svg>
      {onBoxBChange && (
        <div className="mt-2 text-center text-[11px] text-ink-muted">
          Drag the amber box to move it, or drag its corner handle to resize.
        </div>
      )}
    </div>
  );
}
