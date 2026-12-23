import { useMemo, useState } from 'react';
import { Contrast, Move3d, Shapes } from 'lucide-react';
import type { ImageSourceState } from '../../hooks/useImageSource';
import { useProcessedPreview } from '../../hooks/useProcessedPreview';
import { pythonMask, pythonThreshold, pythonTransform } from '../../lib/pythonCode';
import type {
  AdaptiveMode,
  ApiOpPayload,
  BitwiseOp,
  FlipMode,
  GlobalThresholdVariant,
  MaskShape,
  ResizeInterp,
  ThresholdMethod,
  TransformKind,
  Unit2LabTool,
} from '../../types/vision';
import { ImageSourceBar } from '../../components/common/ImageSourceBar';
import { SplitCompare } from '../../components/common/SplitCompare';
import { ControlSlider } from '../../components/common/ControlSlider';
import { CodePanel } from '../../components/common/CodePanel';

interface Unit2LabProps {
  source: ImageSourceState;
}

const TOOLS: { id: Unit2LabTool; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'threshold', label: 'Thresholding', icon: Contrast },
  { id: 'mask', label: 'Mask & Bitwise', icon: Shapes },
  { id: 'transform', label: 'Transforms', icon: Move3d },
];

export function Unit2Lab({ source }: Unit2LabProps) {
  const [tool, setTool] = useState<Unit2LabTool>('threshold');

  // Threshold state
  const [method, setMethod] = useState<ThresholdMethod>('otsu');
  const [threshold, setThreshold] = useState(127);
  const [invert, setInvert] = useState(false);
  const [variant, setVariant] = useState<GlobalThresholdVariant>('binary');
  const [adaptiveMode, setAdaptiveMode] = useState<AdaptiveMode>('gaussian');
  const [blockSize, setBlockSize] = useState(15);
  const [cVal, setCVal] = useState(6);

  // Mask state
  const [maskShape, setMaskShape] = useState<MaskShape>('circle');
  const [bitwiseOp, setBitwiseOp] = useState<BitwiseOp>('and');
  const [radiusPct, setRadiusPct] = useState(34);
  const [centerXPct, setCenterXPct] = useState(50);
  const [centerYPct, setCenterYPct] = useState(50);
  const [showMaskOnly, setShowMaskOnly] = useState(false);

  // Transform state
  const [tKind, setTKind] = useState<TransformKind>('rotate');
  const [scale, setScale] = useState(0.5);
  const [interp, setInterp] = useState<ResizeInterp>('linear');
  const [angle, setAngle] = useState(18);
  const [tx, setTx] = useState(40);
  const [ty, setTy] = useState(-20);
  const [flipMode, setFlipMode] = useState<FlipMode>('horizontal');
  const [shear, setShear] = useState(0.25);
  const [perspective, setPerspective] = useState(0.18);

  const apiPayload = useMemo<ApiOpPayload>(() => {
    if (tool === 'threshold') {
      return { op: 'unit2_threshold', method, threshold, invert, variant, adaptiveMode, blockSize, c: cVal };
    }
    if (tool === 'mask') {
      return { op: 'unit2_mask', maskShape, bitwiseOp, radiusPct, centerXPct, centerYPct, showMaskOnly };
    }
    return { op: 'unit2_transform', kind: tKind, scale, interp, angle, tx, ty, flipMode, shear, perspective };
  }, [
    tool, method, threshold, invert, variant, adaptiveMode, blockSize, cVal,
    maskShape, bitwiseOp, radiusPct, centerXPct, centerYPct, showMaskOnly,
    tKind, scale, interp, angle, tx, ty, flipMode, shear, perspective,
  ]);

  const preview = useProcessedPreview(source.image, apiPayload, JSON.stringify(apiPayload));

  const pythonCode = useMemo(() => {
    if (tool === 'threshold') {
      return pythonThreshold({ method, threshold, invert, variant, adaptiveMode, blockSize, c: cVal });
    }
    if (tool === 'mask') {
      return pythonMask({ maskShape, bitwiseOp, radiusPct, centerXPct, centerYPct });
    }
    return pythonTransform({ kind: tKind, scale, interp, angle, tx, ty, flipMode, shear, perspective });
  }, [
    tool, method, threshold, invert, variant, adaptiveMode, blockSize, cVal,
    maskShape, bitwiseOp, radiusPct, centerXPct, centerYPct,
    tKind, scale, interp, angle, tx, ty, flipMode, shear, perspective,
  ]);

  const computedT = preview.meta?.computedThreshold;
  const maskCov = preview.meta?.maskCoveragePct;

  return (
    <div className="space-y-4">
      <ImageSourceBar source={source} elapsedMs={preview.elapsedMs} processing={preview.processing} />

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Unit 2 lab tools">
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
        <div className="space-y-3">
          <SplitCompare
            before={source.image}
            after={preview.output}
            beforeLabel="Input"
            onFileDrop={(f) => void source.uploadFile(f)}
            afterLabel={
              tool === 'threshold'
                ? `${method}${typeof computedT === 'number' ? ` (T=${computedT})` : ''}`
                : tool === 'mask'
                  ? showMaskOnly
                    ? `Mask (${maskShape})`
                    : `bitwise_${bitwiseOp.toUpperCase()}`
                  : tKind
            }
          />
          {preview.error && (
            <div role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-red-200">
              {preview.error}
            </div>
          )}
        </div>

        <div className="space-y-4">
          {tool === 'threshold' && (
            <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <div>
                <h3 className="text-xs font-semibold text-ink">Threshold Method</h3>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(['global', 'otsu', 'adaptive'] as ThresholdMethod[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      className={`rounded-md border px-2 py-1.5 text-xs font-medium capitalize ${
                        method === m
                          ? 'border-accent/60 bg-accent-soft text-ink'
                          : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {method === 'global' && (
                <>
                  <ControlSlider label="Threshold (T)" value={threshold} min={0} max={255} onChange={setThreshold} />
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['binary', 'trunc', 'tozero'] as GlobalThresholdVariant[]).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setVariant(v)}
                        className={`rounded-md border px-2 py-1 text-[11px] font-medium uppercase ${
                          variant === v
                            ? 'border-accent/60 bg-accent-soft text-ink'
                            : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {method === 'otsu' && (
                <div className="rounded-lg border border-border bg-elevated px-3 py-2 text-xs text-ink-secondary">
                  Computed Otsu threshold:{' '}
                  <strong className="font-mono text-accent">
                    {typeof computedT === 'number' ? computedT : '—'}
                  </strong>
                </div>
              )}

              {method === 'adaptive' && (
                <>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['mean', 'gaussian'] as AdaptiveMode[]).map((am) => (
                      <button
                        key={am}
                        type="button"
                        onClick={() => setAdaptiveMode(am)}
                        className={`rounded-md border px-2 py-1.5 text-xs font-medium capitalize ${
                          adaptiveMode === am
                            ? 'border-accent/60 bg-accent-soft text-ink'
                            : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {am}
                      </button>
                    ))}
                  </div>
                  <ControlSlider
                    label="Block size (odd)"
                    value={blockSize}
                    min={3}
                    max={51}
                    step={2}
                    formatValue={(v) => `${v}×${v}`}
                    onChange={setBlockSize}
                  />
                  <ControlSlider label="Constant C" value={cVal} min={-15} max={30} onChange={setCVal} />
                </>
              )}

              <label className="flex cursor-pointer items-center justify-between text-xs text-ink">
                <span>Invert mask (BINARY_INV)</span>
                <input
                  type="checkbox"
                  checked={invert}
                  onChange={(e) => setInvert(e.target.checked)}
                  className="h-4 w-4 accent-accent"
                />
              </label>
            </div>
          )}

          {tool === 'mask' && (
            <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <div>
                <h3 className="text-xs font-semibold text-ink">Mask Shape</h3>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(['circle', 'rect', 'ring'] as MaskShape[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setMaskShape(s)}
                      className={`rounded-md border px-2 py-1.5 text-xs font-medium capitalize ${
                        maskShape === s
                          ? 'border-accent/60 bg-accent-soft text-ink'
                          : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-ink">Bitwise Operation</h3>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {(['and', 'or', 'not', 'xor'] as BitwiseOp[]).map((op) => (
                    <button
                      key={op}
                      type="button"
                      onClick={() => setBitwiseOp(op)}
                      className={`rounded-md border px-2 py-1.5 font-mono text-xs font-semibold uppercase ${
                        bitwiseOp === op
                          ? 'border-accent/60 bg-accent-soft text-ink'
                          : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {op}
                    </button>
                  ))}
                </div>
              </div>

              <ControlSlider label="Radius (%)" value={radiusPct} min={8} max={60} onChange={setRadiusPct} />
              <ControlSlider label="Center X (%)" value={centerXPct} min={10} max={90} onChange={setCenterXPct} />
              <ControlSlider label="Center Y (%)" value={centerYPct} min={10} max={90} onChange={setCenterYPct} />

              <label className="flex cursor-pointer items-center justify-between text-xs text-ink">
                <span>View raw binary mask</span>
                <input
                  type="checkbox"
                  checked={showMaskOnly}
                  onChange={(e) => setShowMaskOnly(e.target.checked)}
                  className="h-4 w-4 accent-accent"
                />
              </label>
              {typeof maskCov === 'number' && (
                <div className="text-[11px] text-ink-muted">
                  Mask coverage: <span className="font-mono text-ink-secondary">{maskCov}%</span>
                </div>
              )}
            </div>
          )}

          {tool === 'transform' && (
            <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <div>
                <h3 className="text-xs font-semibold text-ink">Transform</h3>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(['resize', 'rotate', 'translate', 'flip', 'affine', 'perspective'] as TransformKind[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setTKind(k)}
                      className={`rounded-md border px-2 py-1.5 text-[11px] font-medium capitalize ${
                        tKind === k
                          ? 'border-accent/60 bg-accent-soft text-ink'
                          : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>

              {tKind === 'resize' && (
                <>
                  <ControlSlider
                    label="Scale factor"
                    value={scale}
                    min={0.15}
                    max={1.8}
                    step={0.05}
                    formatValue={(v) => `${v.toFixed(2)}×`}
                    onChange={setScale}
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['nearest', 'linear', 'cubic'] as ResizeInterp[]).map((im) => (
                      <button
                        key={im}
                        type="button"
                        onClick={() => setInterp(im)}
                        className={`rounded-md border px-2 py-1 text-[11px] font-medium capitalize ${
                          interp === im
                            ? 'border-accent/60 bg-accent-soft text-ink'
                            : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {im}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {tKind === 'rotate' && (
                <>
                  <ControlSlider label="Angle (°)" value={angle} min={-180} max={180} onChange={setAngle} />
                  <ControlSlider
                    label="Zoom scale"
                    value={scale}
                    min={0.4}
                    max={1.8}
                    step={0.05}
                    formatValue={(v) => `${v.toFixed(2)}×`}
                    onChange={setScale}
                  />
                </>
              )}

              {tKind === 'translate' && (
                <>
                  <ControlSlider label="Shift X (px)" value={tx} min={-200} max={200} onChange={setTx} />
                  <ControlSlider label="Shift Y (px)" value={ty} min={-160} max={160} onChange={setTy} />
                </>
              )}

              {tKind === 'flip' && (
                <div className="grid grid-cols-3 gap-1.5">
                  {(['horizontal', 'vertical', 'both'] as FlipMode[]).map((fm) => (
                    <button
                      key={fm}
                      type="button"
                      onClick={() => setFlipMode(fm)}
                      className={`rounded-md border px-2 py-1.5 text-xs font-medium capitalize ${
                        flipMode === fm
                          ? 'border-accent/60 bg-accent-soft text-ink'
                          : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {fm}
                    </button>
                  ))}
                </div>
              )}

              {tKind === 'affine' && (
                <ControlSlider
                  label="Shear factor"
                  value={shear}
                  min={-0.55}
                  max={0.55}
                  step={0.05}
                  formatValue={(v) => v.toFixed(2)}
                  onChange={setShear}
                />
              )}

              {tKind === 'perspective' && (
                <ControlSlider
                  label="Perspective tilt"
                  value={perspective}
                  min={0}
                  max={0.35}
                  step={0.02}
                  formatValue={(v) => v.toFixed(2)}
                  onChange={setPerspective}
                />
              )}
            </div>
          )}
        </div>
      </div>

      <CodePanel code={pythonCode} />
    </div>
  );
}
