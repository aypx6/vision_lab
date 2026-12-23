import { useMemo, useState } from 'react';
import { Filter, Grid3X3, Hexagon, Sparkles } from 'lucide-react';
import type { ImageSourceState } from '../../hooks/useImageSource';
import { useProcessedPreview } from '../../hooks/useProcessedPreview';
import {
  KERNEL_PRESETS,
  getKernelPreset,
  prepareKernelForFilter2D,
} from '../../lib/kernel';
import { pythonEdges, pythonKernel, pythonMedian, pythonMorphology } from '../../lib/pythonCode';
import type {
  ApiOpPayload,
  EdgeParams,
  EdgeViewMode,
  FilterMode,
  KernelPreset,
  KernelSize,
  MorphOp,
  MorphShape,
  Unit3LabTool,
} from '../../types/vision';
import { ImageSourceBar } from '../../components/common/ImageSourceBar';
import { SplitCompare } from '../../components/common/SplitCompare';
import { ControlSlider } from '../../components/common/ControlSlider';
import { CodePanel } from '../../components/common/CodePanel';
import { KernelEditor } from './KernelEditor';
import { StepThrough } from './StepThrough';

interface Unit3LabProps {
  source: ImageSourceState;
}

const TOOLS: {
  id: Unit3LabTool;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'kernel', label: 'Kernel Editor', icon: Grid3X3 },
  { id: 'median', label: 'Median Filter', icon: Filter },
  { id: 'morphology', label: 'Morphology', icon: Hexagon },
  { id: 'edges', label: 'Canny & Sobel', icon: Sparkles },
];

export function Unit3Lab({ source }: Unit3LabProps) {
  const [tool, setTool] = useState<Unit3LabTool>('kernel');

  // Kernel editor state
  const [kSize, setKSize] = useState<KernelSize>(3);
  const [preset, setPreset] = useState<KernelPreset>('emboss');
  const [kValues, setKValues] = useState<number[]>(() => getKernelPreset('emboss', 3));
  const [normalize, setNormalize] = useState(false);
  const [filterMode, setFilterMode] = useState<FilterMode>('correlation');
  const [stepPx, setStepPx] = useState({ x: 160, y: 120 });

  // Median state
  const [medianKsize, setMedianKsize] = useState(5);

  // Morphology state
  const [morphOp, setMorphOp] = useState<MorphOp>('open');
  const [morphShape, setMorphShape] = useState<MorphShape>('ellipse');
  const [morphKsize, setMorphKsize] = useState(5);
  const [morphIter, setMorphIter] = useState(1);
  const [morphBinarize, setMorphBinarize] = useState(true);

  // Edge detection state
  const [edgeParams, setEdgeParams] = useState<EdgeParams>({
    view: 'canny',
    lowThreshold: 60,
    highThreshold: 150,
    preBlur: true,
    blurKsize: 5,
    sobelKsize: 3,
  });

  const handleSizeChange = (nextSize: KernelSize) => {
    setKSize(nextSize);
    const p = preset === 'custom' ? 'gaussian' : preset;
    setPreset(p);
    setKValues(getKernelPreset(p, nextSize));
  };

  const handlePresetSelect = (p: Exclude<KernelPreset, 'custom'>) => {
    setPreset(p);
    setKValues(getKernelPreset(p, kSize));
    const meta = KERNEL_PRESETS.find((m) => m.id === p);
    if (meta) setNormalize(meta.defaultNormalize);
  };

  const handleValueChange = (idx: number, val: number) => {
    setPreset('custom');
    setKValues((prev) => prev.map((v, i) => (i === idx ? val : v)));
  };

  const effectiveKernel = useMemo(
    () => prepareKernelForFilter2D(kValues, normalize, filterMode),
    [kValues, normalize, filterMode],
  );

  const apiPayload = useMemo<ApiOpPayload>(() => {
    if (tool === 'kernel') {
      return { op: 'unit3_kernel', size: kSize, kernel: effectiveKernel };
    }
    if (tool === 'median') {
      return { op: 'unit3_median', ksize: medianKsize };
    }
    if (tool === 'morphology') {
      return {
        op: 'unit3_morphology',
        morphOp,
        shape: morphShape,
        ksize: morphKsize,
        iterations: morphIter,
        binarize: morphBinarize,
      };
    }
    return {
      op: 'unit3_edges',
      ...edgeParams,
    };
  }, [tool, kSize, effectiveKernel, medianKsize, morphOp, morphShape, morphKsize, morphIter, morphBinarize, edgeParams]);

  const depsKey = useMemo(
    () =>
      JSON.stringify({
        tool,
        kSize,
        effectiveKernel,
        medianKsize,
        morphOp,
        morphShape,
        morphKsize,
        morphIter,
        morphBinarize,
        edgeParams,
      }),
    [tool, kSize, effectiveKernel, medianKsize, morphOp, morphShape, morphKsize, morphIter, morphBinarize, edgeParams],
  );
  const preview = useProcessedPreview(source.image, apiPayload, depsKey);

  const pythonCode = useMemo(() => {
    if (tool === 'kernel') return pythonKernel(kSize, kValues, normalize, filterMode);
    if (tool === 'median') return pythonMedian({ ksize: medianKsize });
    if (tool === 'morphology') {
      return pythonMorphology({
        morphOp,
        shape: morphShape,
        ksize: morphKsize,
        iterations: morphIter,
        binarize: morphBinarize,
      });
    }
    return pythonEdges(edgeParams);
  }, [tool, kSize, kValues, normalize, filterMode, medianKsize, morphOp, morphShape, morphKsize, morphIter, morphBinarize, edgeParams]);

  const afterLabel =
    tool === 'kernel'
      ? `${kSize}×${kSize} ${filterMode === 'convolution' ? 'conv' : 'corr'}`
      : tool === 'median'
        ? `Median (${medianKsize}×${medianKsize})`
        : tool === 'morphology'
          ? `${morphOp} (${morphShape} ${morphKsize}×${morphKsize})`
          : edgeParams.view === 'canny'
          ? `Canny (${edgeParams.lowThreshold}/${edgeParams.highThreshold})`
          : edgeParams.view === 'sobel'
            ? `Sobel (${edgeParams.sobelKsize}×${edgeParams.sobelKsize})`
            : 'Sobel + Canny (cyan)';

  return (
    <div className="space-y-4">
      <ImageSourceBar source={source} elapsedMs={preview.elapsedMs} processing={preview.processing} />

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Unit 3 lab tools">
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

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <SplitCompare
            before={source.image}
            after={preview.output}
            beforeLabel="Input"
            afterLabel={afterLabel}
            onFileDrop={(f) => void source.uploadFile(f)}
            highlightPixel={tool === 'kernel' ? stepPx : null}
            onPixelHover={
              tool === 'kernel'
                ? (nx, ny, isClick) => {
                    if (isClick) setStepPx({ x: nx, y: ny });
                  }
                : undefined
            }
          />
          {preview.error && (
            <div role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-red-200">
              {preview.error}
            </div>
          )}

          {tool === 'kernel' && (
            <StepThrough
              image={source.image}
              x={Math.min(stepPx.x, source.image.width - 1)}
              y={Math.min(stepPx.y, source.image.height - 1)}
              size={kSize}
              values={kValues}
              normalize={normalize}
              mode={filterMode}
              onMove={(nx, ny) => setStepPx({ x: nx, y: ny })}
            />
          )}
        </div>

        <div className="space-y-4">
          {tool === 'kernel' && (
            <KernelEditor
              size={kSize}
              preset={preset}
              values={kValues}
              normalize={normalize}
              mode={filterMode}
              onSizeChange={handleSizeChange}
              onPresetSelect={handlePresetSelect}
              onValueChange={handleValueChange}
              onNormalizeChange={setNormalize}
              onModeChange={setFilterMode}
            />
          )}

          {tool === 'median' && (
            <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <div>
                <h3 className="text-xs font-semibold text-ink">Median Blur</h3>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary">
                  Replaces each pixel with the median of its neighbourhood. Ideal for impulse
                  (salt-and-pepper) noise because extreme outliers cannot pull the middle value.
                </p>
              </div>
              <ControlSlider
                label="Kernel size (odd)"
                value={medianKsize}
                min={3}
                max={15}
                step={2}
                formatValue={(v) => `${v}×${v}`}
                onChange={setMedianKsize}
              />
            </div>
          )}

          {tool === 'morphology' && (
            <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <div>
                <h3 className="text-xs font-semibold text-ink">Morphological Operation</h3>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(['erode', 'dilate', 'open', 'close', 'gradient'] as MorphOp[]).map((op) => (
                    <button
                      key={op}
                      type="button"
                      onClick={() => setMorphOp(op)}
                      className={`rounded-md border px-2 py-1.5 text-xs font-medium capitalize ${
                        morphOp === op
                          ? 'border-accent/60 bg-accent-soft text-ink'
                          : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {op}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-ink">Structuring element</div>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(['rect', 'ellipse', 'cross'] as MorphShape[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setMorphShape(s)}
                      className={`rounded-md border px-2 py-1 text-xs font-medium capitalize ${
                        morphShape === s
                          ? 'border-accent/60 bg-accent-soft text-ink'
                          : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <ControlSlider
                label="Kernel size (odd)"
                value={morphKsize}
                min={3}
                max={15}
                step={2}
                formatValue={(v) => `${v}×${v}`}
                onChange={setMorphKsize}
              />
              <ControlSlider label="Iterations" value={morphIter} min={1} max={5} onChange={setMorphIter} />

              <label className="flex cursor-pointer items-center justify-between text-xs text-ink">
                <span>Otsu binarise first</span>
                <input
                  type="checkbox"
                  checked={morphBinarize}
                  onChange={(e) => setMorphBinarize(e.target.checked)}
                  className="h-4 w-4 accent-accent"
                />
              </label>
            </div>
          )}

          {tool === 'edges' && (
            <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <div>
                <h3 className="text-xs font-semibold text-ink">Edge View</h3>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'canny', label: 'Canny' },
                      { id: 'sobel', label: 'Sobel' },
                      { id: 'compare', label: 'Compare' },
                    ] as { id: EdgeViewMode; label: string }[]
                  ).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setEdgeParams((p) => ({ ...p, view: v.id }))}
                      className={`rounded-md border px-2 py-1.5 text-xs font-medium ${
                        edgeParams.view === v.id
                          ? 'border-accent/60 bg-accent-soft text-ink'
                          : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border bg-elevated/70 px-3 py-2">
                <div>
                  <div className="text-xs font-medium text-ink">Gaussian pre-blur</div>
                  <div className="text-[10px] text-ink-muted">Suppress grain before gradients</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={edgeParams.preBlur}
                  onClick={() => setEdgeParams((p) => ({ ...p, preBlur: !p.preBlur }))}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                    edgeParams.preBlur ? 'border-accent bg-accent' : 'border-border-strong bg-canvas'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                      edgeParams.preBlur ? 'translate-x-4' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              {edgeParams.preBlur && (
                <ControlSlider
                  label="Blur kernel"
                  value={edgeParams.blurKsize}
                  min={3}
                  max={9}
                  step={2}
                  formatValue={(v) => `${v}×${v}`}
                  onChange={(v) => setEdgeParams((p) => ({ ...p, blurKsize: v }))}
                />
              )}

              {edgeParams.view !== 'sobel' && (
                <>
                  <ControlSlider
                    label="Low threshold (T_low)"
                    value={edgeParams.lowThreshold}
                    min={0}
                    max={250}
                    step={5}
                    onChange={(v) =>
                      setEdgeParams((p) => ({
                        ...p,
                        lowThreshold: v,
                        highThreshold: Math.max(p.highThreshold, v),
                      }))
                    }
                  />
                  <ControlSlider
                    label="High threshold (T_high)"
                    value={edgeParams.highThreshold}
                    min={10}
                    max={300}
                    step={5}
                    onChange={(v) =>
                      setEdgeParams((p) => ({
                        ...p,
                        highThreshold: v,
                        lowThreshold: Math.min(p.lowThreshold, v),
                      }))
                    }
                  />
                </>
              )}

              {edgeParams.view !== 'canny' && (
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-ink">Sobel kernel size</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([3, 5] as (3 | 5)[]).map((sk) => (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => setEdgeParams((p) => ({ ...p, sobelKsize: sk }))}
                        className={`rounded-md border px-2 py-1 font-mono text-xs ${
                          edgeParams.sobelKsize === sk
                            ? 'border-accent/60 bg-accent-soft text-ink'
                            : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {sk}×{sk}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {edgeParams.view === 'compare' && (
                <p className="text-[11px] leading-snug text-ink-muted">
                  Warm base = continuous Sobel gradient magnitude. Crisp cyan lines = thinned,
                  thresholded Canny edges.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <CodePanel code={pythonCode} />
    </div>
  );
}
