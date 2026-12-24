import { useEffect, useMemo, useRef, useState } from 'react';
import { CircleDot, ScanSearch, Shapes } from 'lucide-react';
import type { ImageSourceState } from '../../hooks/useImageSource';
import { useProcessedPreview } from '../../hooks/useApi';
import { drawRgbaToCanvas } from '../../lib/imageUtils';
import { pythonContours, pythonHough, pythonTemplate } from '../../lib/pythonCode';
import type {
  ApiOpPayload,
  ContourRetrieval,
  HoughMode,
  TemplateView,
  Unit4LabTool,
} from '../../types/vision';
import { ImageSourceBar } from '../../components/common/ImageSourceBar';
import { SplitCompare } from '../../components/common/SplitCompare';
import { ControlSlider } from '../../components/common/ControlSlider';
import { CodePanel } from '../../components/common/CodePanel';

interface Unit4LabProps {
  source: ImageSourceState;
}

const TOOLS: { id: Unit4LabTool; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'contours', label: 'Contours', icon: Shapes },
  { id: 'hough', label: 'Hough Lines & Circles', icon: CircleDot },
  { id: 'template', label: 'Template Matching', icon: ScanSearch },
];

interface ContourRow {
  id: number;
  area: number;
  perimeter: number;
  vertices: number;
  shape: string;
}

export function Unit4Lab({ source }: Unit4LabProps) {
  const [tool, setTool] = useState<Unit4LabTool>('contours');

  // Contours state
  const [useOtsu, setUseOtsu] = useState(true);
  const [threshold, setThreshold] = useState(120);
  const [minArea, setMinArea] = useState(250);
  const [epsPct, setEpsPct] = useState(2.0);
  const [retrieval, setRetrieval] = useState<ContourRetrieval>('external');

  // Hough state
  const [houghMode, setHoughMode] = useState<HoughMode>('circles');
  const [lineThreshold, setLineThreshold] = useState(65);
  const [minLineLength, setMinLineLength] = useState(40);
  const [maxLineGap, setMaxLineGap] = useState(10);
  const [dp, setDp] = useState(1.2);
  const [minDist, setMinDist] = useState(45);
  const [param2, setParam2] = useState(30);
  const [minRadius, setMinRadius] = useState(15);
  const [maxRadius, setMaxRadius] = useState(120);

  // Template matching state (defaults centered on first repeating icon in 'pattern' scene)
  const [tplView, setTplView] = useState<TemplateView>('boxes');
  const [tplThreshold, setTplThreshold] = useState(0.78);
  const [tplX, setTplX] = useState(72);
  const [tplY, setTplY] = useState(72);
  const [tplSize, setTplSize] = useState(56);

  const apiPayload = useMemo<ApiOpPayload>(() => {
    if (tool === 'contours') {
      return {
        op: 'unit4_contours',
        useOtsu,
        threshold,
        minArea,
        approxEpsilonPct: epsPct,
        retrieval,
      };
    }
    if (tool === 'hough') {
      return {
        op: 'unit4_hough',
        mode: houghMode,
        lineThreshold,
        minLineLength,
        maxLineGap,
        dp,
        minDist,
        param2,
        minRadius,
        maxRadius,
      };
    }
    return {
      op: 'unit4_template',
      view: tplView,
      threshold: tplThreshold,
      tx: tplX,
      ty: tplY,
      tw: tplSize,
      th: tplSize,
    };
  }, [
    tool, useOtsu, threshold, minArea, epsPct, retrieval,
    houghMode, lineThreshold, minLineLength, maxLineGap, dp, minDist, param2, minRadius, maxRadius,
    tplView, tplThreshold, tplX, tplY, tplSize,
  ]);

  const preview = useProcessedPreview(source.image, apiPayload, JSON.stringify(apiPayload));

  const pythonCode = useMemo(() => {
    if (tool === 'contours') {
      return pythonContours({ useOtsu, threshold, minArea, approxEpsilonPct: epsPct, retrieval });
    }
    if (tool === 'hough') {
      return pythonHough({
        mode: houghMode, lineThreshold, minLineLength, maxLineGap, dp, minDist, param2, minRadius, maxRadius,
      });
    }
    return pythonTemplate({ tx: tplX, ty: tplY, tw: tplSize, th: tplSize, threshold: tplThreshold });
  }, [
    tool, useOtsu, threshold, minArea, epsPct, retrieval,
    houghMode, lineThreshold, minLineLength, maxLineGap, dp, minDist, param2, minRadius, maxRadius,
    tplX, tplY, tplSize, tplThreshold,
  ]);

  const contoursMeta = (preview.meta?.contours as ContourRow[] | undefined) ?? [];

  return (
    <div className="space-y-4">
      <ImageSourceBar source={source} elapsedMs={preview.elapsedMs} processing={preview.processing} />

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Unit 4 lab tools">
        {TOOLS.map((t) => {
          const Icon = t.icon;
          const active = tool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTool(t.id);
                if (t.id === 'template' && source.sourceKind === 'sample' && source.sampleId !== 'pattern') {
                  source.selectSample('pattern');
                }
              }}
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

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-3">
          <SplitCompare
            before={source.image}
            after={preview.output}
            beforeLabel="Input"
            onFileDrop={(f) => void source.uploadFile(f)}
            afterLabel={
              tool === 'contours'
                ? `Contours (${String(preview.meta?.keptCount ?? 0)})`
                : tool === 'hough'
                  ? `Hough ${houghMode} (${String(preview.meta?.detected ?? 0)})`
                  : tplView === 'heatmap'
                    ? 'Correlation map'
                    : `Matches (${String(preview.meta?.matches ?? 0)})`
            }
          />
          {preview.error && (
            <div role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-red-200">
              {preview.error}
            </div>
          )}

          {tool === 'contours' && contoursMeta.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-elevated text-[11px] text-ink-muted">
                  <tr>
                    <th className="px-3 py-2">ID</th>
                    <th className="px-3 py-2">Shape</th>
                    <th className="px-3 py-2">Area (px²)</th>
                    <th className="px-3 py-2">Perimeter</th>
                    <th className="px-3 py-2">Vertices</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono tabular-nums">
                  {contoursMeta.map((row) => (
                    <tr key={row.id} className="text-ink-secondary">
                      <td className="px-3 py-1.5 text-ink">#{row.id}</td>
                      <td className="px-3 py-1.5 font-sans capitalize text-accent">{row.shape}</td>
                      <td className="px-3 py-1.5">{row.area}</td>
                      <td className="px-3 py-1.5">{row.perimeter}</td>
                      <td className="px-3 py-1.5">{row.vertices}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {tool === 'contours' && (
            <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <label className="flex cursor-pointer items-center justify-between text-xs text-ink">
                <span>Use Otsu threshold</span>
                <input
                  type="checkbox"
                  checked={useOtsu}
                  onChange={(e) => setUseOtsu(e.target.checked)}
                  className="h-4 w-4 accent-accent"
                />
              </label>

              {!useOtsu && (
                <ControlSlider label="Threshold" value={threshold} min={10} max={245} onChange={setThreshold} />
              )}
              <ControlSlider label="Min area (px²)" value={minArea} min={0} max={5000} step={50} onChange={setMinArea} />
              <ControlSlider
                label="approxPolyDP ε (%)"
                value={epsPct}
                min={0.5}
                max={10}
                step={0.5}
                formatValue={(v) => `${v.toFixed(1)}%`}
                onChange={setEpsPct}
              />
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-ink">Retrieval mode</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['external', 'list', 'tree'] as ContourRetrieval[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRetrieval(r)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium uppercase ${
                        retrieval === r
                          ? 'border-accent/60 bg-accent-soft text-ink'
                          : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <div className="text-[11px] text-ink-muted">
                Found <strong className="font-mono text-ink">{String(preview.meta?.totalFound ?? 0)}</strong> raw ·
                kept <strong className="font-mono text-accent">{String(preview.meta?.keptCount ?? 0)}</strong> after area filter.
              </div>
            </div>
          )}

          {tool === 'hough' && (
            <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <div className="grid grid-cols-2 gap-1.5">
                {(['lines', 'circles'] as HoughMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setHoughMode(m)}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium capitalize ${
                      houghMode === m
                        ? 'border-accent/60 bg-accent-soft text-ink'
                        : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {houghMode === 'lines' ? (
                <>
                  <ControlSlider label="Vote threshold" value={lineThreshold} min={15} max={180} onChange={setLineThreshold} />
                  <ControlSlider label="Min line length" value={minLineLength} min={10} max={200} step={5} onChange={setMinLineLength} />
                  <ControlSlider label="Max line gap" value={maxLineGap} min={1} max={50} onChange={setMaxLineGap} />
                </>
              ) : (
                <>
                  <ControlSlider
                    label="Accumulator dp"
                    value={dp}
                    min={1.0}
                    max={2.0}
                    step={0.1}
                    formatValue={(v) => v.toFixed(1)}
                    onChange={setDp}
                  />
                  <ControlSlider label="Min center dist" value={minDist} min={15} max={150} onChange={setMinDist} />
                  <ControlSlider label="Vote param2" value={param2} min={12} max={80} onChange={setParam2} />
                  <ControlSlider label="Min radius" value={minRadius} min={5} max={80} onChange={setMinRadius} />
                  <ControlSlider label="Max radius" value={maxRadius} min={25} max={200} onChange={setMaxRadius} />
                </>
              )}
              <div className="text-[11px] text-ink-muted">
                Detected: <strong className="font-mono text-ok">{String(preview.meta?.detected ?? 0)}</strong> {houghMode}
              </div>
            </div>
          )}

          {tool === 'template' && (
            <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-ink">Drag to pick template patch</span>
                  <span className="font-mono text-amber-300">
                    {tplSize}×{tplSize} @ ({tplX}, {tplY})
                  </span>
                </div>
                <TemplateCropPicker
                  image={source.image}
                  tx={tplX}
                  ty={tplY}
                  size={tplSize}
                  onChange={(nx, ny, ns) => {
                    setTplX(nx);
                    setTplY(ny);
                    setTplSize(ns);
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['boxes', 'heatmap'] as TemplateView[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setTplView(v)}
                    className={`rounded-md border px-2 py-1.5 text-xs font-medium capitalize ${
                      tplView === v
                        ? 'border-accent/60 bg-accent-soft text-ink'
                        : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {v === 'boxes' ? 'Detections' : 'Heatmap'}
                  </button>
                ))}
              </div>
              <ControlSlider
                label="Score threshold"
                value={tplThreshold}
                min={0.3}
                max={0.99}
                step={0.01}
                formatValue={(v) => v.toFixed(2)}
                onChange={setTplThreshold}
              />
              <ControlSlider label="Template X" value={tplX} min={0} max={Math.max(10, source.image.width - tplSize)} onChange={setTplX} />
              <ControlSlider label="Template Y" value={tplY} min={0} max={Math.max(10, source.image.height - tplSize)} onChange={setTplY} />
              <ControlSlider label="Patch size" value={tplSize} min={24} max={120} step={4} formatValue={(v) => `${v}×${v}`} onChange={setTplSize} />
              <p className="text-[11px] text-ink-muted">
                Matches: <strong className="font-mono text-ok">{String(preview.meta?.matches ?? 0)}</strong> ·
                Peak: <strong className="font-mono text-ink">{String(preview.meta?.peakScore ?? '—')}</strong> (amber box = source patch)
              </p>
            </div>
          )}
        </div>
      </div>

      <CodePanel code={pythonCode} />
    </div>
  );
}

/** Interactive click-and-drag square patch selector synced with template matching sliders. */
function TemplateCropPicker({
  image,
  tx,
  ty,
  size,
  onChange,
}: {
  image: ImageSourceState['image'];
  tx: number;
  ty: number;
  size: number;
  onChange: (x: number, y: number, size: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (canvasRef.current) drawRgbaToCanvas(canvasRef.current, image);
  }, [image]);

  const toImgCoords = (clientX: number, clientY: number) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(image.width, Math.round(((clientX - rect.left) / rect.width) * image.width))),
      y: Math.max(0, Math.min(image.height, Math.round(((clientY - rect.top) / rect.height) * image.height))),
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toImgCoords(e.clientX, e.clientY);
    dragStartRef.current = pt;
    const clampedX = Math.max(0, Math.min(image.width - size, Math.round(pt.x - size / 2)));
    const clampedY = Math.max(0, Math.min(image.height - size, Math.round(pt.y - size / 2)));
    onChange(clampedX, clampedY, size);
  };

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const pt = toImgCoords(e.clientX, e.clientY);
    const start = dragStartRef.current;
    const side = Math.max(
      24,
      Math.min(120, Math.round(Math.max(Math.abs(pt.x - start.x), Math.abs(pt.y - start.y)))),
    );
    const rawX = pt.x >= start.x ? start.x : start.x - side;
    const rawY = pt.y >= start.y ? start.y : start.y - side;
    const nx = Math.max(0, Math.min(image.width - side, rawX));
    const ny = Math.max(0, Math.min(image.height - side, rawY));
    onChange(nx, ny, side);
  };

  const handleUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore already released
      }
      dragStartRef.current = null;
    }
  };

  return (
    <div
      ref={wrapRef}
      style={{ aspectRatio: `${image.width} / ${image.height}` }}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      className="relative w-full cursor-crosshair touch-none overflow-hidden rounded-lg border border-border bg-canvas select-none"
      title="Click or drag to select a square template patch"
    >
      <canvas ref={canvasRef} className="h-full w-full object-contain" aria-label="Template patch selector" />
      <div
        className="pointer-events-none absolute border-2 border-amber-400 bg-amber-400/15 shadow-[0_0_0_1px_rgba(0,0,0,0.75)]"
        style={{
          left: `${(tx / image.width) * 100}%`,
          top: `${(ty / image.height) * 100}%`,
          width: `${(size / image.width) * 100}%`,
          height: `${(size / image.height) * 100}%`,
        }}
      />
    </div>
  );
}
