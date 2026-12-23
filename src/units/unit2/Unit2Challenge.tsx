import { useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useProgress } from '../../hooks/useProgress';
import { generateUnevenDocumentPair, generateObjectsScene } from '../../lib/sampleImages';
import { useProcessedPreview } from '../../hooks/useProcessedPreview';
import { computeEdgeF1 } from '../../lib/metrics';
import { pythonMask, pythonThreshold } from '../../lib/pythonCode';
import type { AdaptiveMode, ApiOpPayload, RgbaImage, ThresholdMethod } from '../../types/vision';
import { SplitCompare } from '../../components/common/SplitCompare';
import { ControlSlider } from '../../components/common/ControlSlider';
import { ChallengeCard } from '../../components/common/ChallengeCard';
import { CodePanel } from '../../components/common/CodePanel';

/** Pass mark: Global / Otsu fails under heavy shadow gradient; Adaptive Gaussian passes cleanly. */
export const UNIT2_PASS_F1 = 0.9;
export const UNIT2_MASK_PASS_IOU = 0.82;

type SubTab = 'a' | 'b';

export function Unit2Challenge() {
  const { map } = useProgress();
  const [sub, setSub] = useState<SubTab>('a');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Unit 2 challenges">
        <button
          type="button"
          role="tab"
          aria-selected={sub === 'a'}
          onClick={() => setSub('a')}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
            sub === 'a'
              ? 'border-accent/60 bg-accent-soft text-ink'
              : 'border-border bg-surface text-ink-secondary hover:text-ink'
          }`}
        >
          {map.u2_shadow_doc?.passed && <CheckCircle2 className="h-3.5 w-3.5 text-ok" />}
          Challenge A · Shadowed Document Scan
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sub === 'b'}
          onClick={() => setSub('b')}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
            sub === 'b'
              ? 'border-accent/60 bg-accent-soft text-ink'
              : 'border-border bg-surface text-ink-secondary hover:text-ink'
          }`}
        >
          {map.u2_roi_mask?.passed && <CheckCircle2 className="h-3.5 w-3.5 text-ok" />}
          Challenge B · Isolate the Target ROI Mask
        </button>
      </div>

      {sub === 'a' ? <ChallengeShadowDoc /> : <ChallengeRoiMask />}
    </div>
  );
}

function ChallengeShadowDoc() {
  const pair = useMemo(() => generateUnevenDocumentPair(480, 360), []);
  const [method, setMethod] = useState<ThresholdMethod>('global');
  const [threshold, setThreshold] = useState(127);
  const [adaptiveMode, setAdaptiveMode] = useState<AdaptiveMode>('gaussian');
  const [blockSize, setBlockSize] = useState(25);
  const [cVal, setCVal] = useState(8);
  const [showDiff, setShowDiff] = useState(false);

  const payload = useMemo<ApiOpPayload>(
    () => ({
      op: 'unit2_threshold',
      method,
      threshold,
      invert: false,
      variant: 'binary',
      adaptiveMode,
      blockSize,
      c: cVal,
    }),
    [method, threshold, adaptiveMode, blockSize, cVal],
  );
  const preview = useProcessedPreview(pair.shaded, payload, JSON.stringify(payload));

  const score = useMemo(() => {
    if (!preview.output) return null;
    const invertRgba = (img: RgbaImage) => {
      const out = new Uint8ClampedArray(img.data.length);
      for (let i = 0; i < img.data.length; i += 4) {
        out[i] = 255 - (img.data[i] ?? 0);
        out[i + 1] = 255 - (img.data[i + 1] ?? 0);
        out[i + 2] = 255 - (img.data[i + 2] ?? 0);
        out[i + 3] = 255;
      }
      return { width: img.width, height: img.height, data: out };
    };
    return computeEdgeF1(invertRgba(preview.output), invertRgba(pair.cleanMask), 0);
  }, [preview.output, pair.cleanMask]);

  const f1 = score?.f1 ?? 0;
  const passed = f1 >= UNIT2_PASS_F1;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-3">
          <SplitCompare
            before={pair.shaded}
            after={showDiff && score ? score.overlay : preview.output}
            beforeLabel="Shadowed document"
            afterLabel={showDiff ? 'Ink mask match overlay' : `Output (${method})`}
          />
          {showDiff && (
            <p className="text-[11px] text-ink-muted">
              Green = recovered ink pixel · Red = false ink (shadow mistaken for text) · Blue = missed ink.
            </p>
          )}
        </div>

        <div className="space-y-4">
          <ChallengeCard
            challengeKey="u2_shadow_doc"
            title="Recover Shadowed Document Text"
            goal="Produce a clean binary page where every ink block matches the ground-truth mask."
            metricLabel="Ink F1 score (exact pixel)"
            metricValue={score ? `${(f1 * 100).toFixed(1)}%` : 'Computing…'}
            passMarkLabel={`≥ ${(UNIT2_PASS_F1 * 100).toFixed(0)}% F1`}
            passed={passed}
            progressPct={(f1 / UNIT2_PASS_F1) * 100}
            hint="Top-left background is bright (~245) while bottom-right is dark (~75). Switch to Adaptive thresholding with blockSize 25–35 and C around 8–14."
            showDiff={showDiff}
            onToggleDiff={() => setShowDiff((v) => !v)}
            onReset={() => {
              setMethod('global');
              setThreshold(127);
              setAdaptiveMode('gaussian');
              setBlockSize(25);
              setCVal(8);
              setShowDiff(false);
            }}
          />

          <div className="vl-card space-y-4 rounded-xl border border-border bg-surface p-4">
            <div className="grid grid-cols-3 gap-1.5">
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

            {method === 'global' && (
              <ControlSlider label="Threshold (T)" value={threshold} min={0} max={255} onChange={setThreshold} />
            )}
            {method === 'adaptive' && (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['mean', 'gaussian'] as AdaptiveMode[]).map((am) => (
                    <button
                      key={am}
                      type="button"
                      onClick={() => setAdaptiveMode(am)}
                      className={`rounded-md border px-2 py-1 text-xs font-medium capitalize ${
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
                  label="Block size"
                  value={blockSize}
                  min={5}
                  max={51}
                  step={2}
                  formatValue={(v) => `${v}×${v}`}
                  onChange={setBlockSize}
                />
                <ControlSlider label="Constant C" value={cVal} min={0} max={28} onChange={setCVal} />
              </>
            )}
          </div>
        </div>
      </div>

      <CodePanel
        code={pythonThreshold({ method, threshold, invert: false, variant: 'binary', adaptiveMode, blockSize, c: cVal })}
      />
    </div>
  );
}

/** Challenge B: Align a circular binary ROI mask directly over the center-bottom target circle. */
function ChallengeRoiMask() {
  const base = useMemo(() => generateObjectsScene(480, 360), []);
  // Target circle matches ObjectsScene's bottom-center circle: (cx=50%, cy=72%, r=13% of H)
  const target = { cx: 50, cy: 72, r: 14 };

  const [cx, setCx] = useState(25);
  const [cy, setCy] = useState(32);
  const [rPct, setRPct] = useState(24);
  const [showTarget, setShowTarget] = useState(false);

  const iou = useMemo(() => {
    const w = base.width;
    const h = base.height;
    const tx = (target.cx / 100) * w;
    const ty = (target.cy / 100) * h;
    const tr = (target.r / 100) * Math.min(w, h);
    const px = (cx / 100) * w;
    const py = (cy / 100) * h;
    const pr = (rPct / 100) * Math.min(w, h);

    let inter = 0;
    let union = 0;
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const inT = (x - tx) ** 2 + (y - ty) ** 2 <= tr ** 2;
        const inP = (x - px) ** 2 + (y - py) ** 2 <= pr ** 2;
        if (inT && inP) inter++;
        if (inT || inP) union++;
      }
    }
    return union > 0 ? inter / union : 0;
  }, [base.width, base.height, cx, cy, rPct]);

  const maskedImg = useMemo<RgbaImage>(() => {
    const w = base.width;
    const h = base.height;
    const px = (cx / 100) * w;
    const py = (cy / 100) * h;
    const pr = (rPct / 100) * Math.min(w, h);
    const tx = (target.cx / 100) * w;
    const ty = (target.cy / 100) * h;
    const tr = (target.r / 100) * Math.min(w, h);

    const out = new Uint8ClampedArray(base.data.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const inP = (x - px) ** 2 + (y - py) ** 2 <= pr ** 2;
        const onT = Math.abs(Math.hypot(x - tx, y - ty) - tr) <= 2;
        if (showTarget && onT) {
          out[i] = 34;
          out[i + 1] = 197;
          out[i + 2] = 94;
        } else if (inP) {
          out[i] = base.data[i] ?? 0;
          out[i + 1] = base.data[i + 1] ?? 0;
          out[i + 2] = base.data[i + 2] ?? 0;
        } else {
          out[i] = Math.round((base.data[i] ?? 0) * 0.14);
          out[i + 1] = Math.round((base.data[i + 1] ?? 0) * 0.14);
          out[i + 2] = Math.round((base.data[i + 2] ?? 0) * 0.14);
        }
        out[i + 3] = 255;
      }
    }
    return { width: w, height: h, data: out };
  }, [base, cx, cy, rPct, showTarget]);

  const passed = iou >= UNIT2_MASK_PASS_IOU;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <SplitCompare
          before={base}
          after={maskedImg}
          beforeLabel="Full scene"
          afterLabel={showTarget ? 'Mask + target ring (green)' : `ROI mask (${cx}%, ${cy}%)`}
        />

        <div className="space-y-4">
          <ChallengeCard
            challengeKey="u2_roi_mask"
            title="Isolate the Bottom-Center Circle"
            goal="Position and size a circular binary mask to tightly isolate ONLY the large bottom-center circle."
            metricLabel="Mask IoU vs target circle"
            metricValue={iou.toFixed(3)}
            passMarkLabel={`≥ ${UNIT2_MASK_PASS_IOU.toFixed(2)}`}
            passed={passed}
            progressPct={(iou / UNIT2_MASK_PASS_IOU) * 100}
            hint="Aim near Center X ≈ 50%, Center Y ≈ 72%, and shrink Radius toward 13–15%. Toggle 'Show overlay' to inspect the target ring."
            showDiff={showTarget}
            onToggleDiff={() => setShowTarget((v) => !v)}
            onReset={() => {
              setCx(25);
              setCy(32);
              setRPct(24);
              setShowTarget(false);
            }}
          />

          <div className="vl-card space-y-4 rounded-xl border border-border bg-surface p-4">
            <ControlSlider label="Center X (%)" value={cx} min={10} max={90} onChange={setCx} />
            <ControlSlider label="Center Y (%)" value={cy} min={10} max={90} onChange={setCy} />
            <ControlSlider label="Radius (%)" value={rPct} min={6} max={42} onChange={setRPct} />
          </div>
        </div>
      </div>

      <CodePanel
        code={pythonMask({ maskShape: 'circle', bitwiseOp: 'and', centerXPct: cx, centerYPct: cy, radiusPct: rPct })}
      />
    </div>
  );
}
