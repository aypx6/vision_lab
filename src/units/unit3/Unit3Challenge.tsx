import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useProgress } from '../../hooks/useProgress';
import {
  generateCannyChallengeInput,
  generateSaltPepperChallengePair,
  generateStudioShapes,
} from '../../lib/sampleImages';
import { applyFilter2DReference, getKernelPreset } from '../../lib/kernel';
import { buildDiffOverlay, computeEdgeF1, computePSNR } from '../../lib/metrics';
import { apiClient } from '../../lib/apiClient';
import { pythonEdges, pythonKernel, pythonMedian } from '../../lib/pythonCode';
import type { FilterMode, KernelPreset, RgbaImage } from '../../types/vision';
import { SplitCompare } from '../../components/common/SplitCompare';
import { ControlSlider } from '../../components/common/ControlSlider';
import { ChallengeCard } from '../../components/common/ChallengeCard';
import { CodePanel } from '../../components/common/CodePanel';

/** Calibrated pass marks (verified in src/__tests__/challenges.test.ts):
 *  Challenge A (14% salt & pepper, 480×360):
 *    Untouched noisy ≈ 13.3 dB; Box/Gaussian 3×3–5×5 ≈ 20.0–20.9 dB; Median 3×3 ≈ 27.4 dB.
 *    Pass mark = 24.5 dB.
 *  Challenge B (Canny edge map matching with 1-px tolerance): pass mark = 0.85 F1.
 *  Challenge C (Mystery Kernel Match): target is Emboss in TRUE CONVOLUTION mode!
 */
export const CHALLENGE_A_PASS_PSNR = 24.5;
export const CHALLENGE_B_PASS_F1 = 0.85;
export const CHALLENGE_C_PASS_PSNR = 30.0;

export const CHALLENGE_B_TARGET_PARAMS = {
  preBlur: true,
  blurKsize: 5,
  lowThreshold: 55,
  highThreshold: 145,
} as const;

type ChallengeSubTab = 'a' | 'b' | 'c';

export function Unit3Challenge() {
  const { map } = useProgress();
  const [sub, setSub] = useState<ChallengeSubTab>('a');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Unit 3 challenges">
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
          {map.u3_salt_pepper?.passed && <CheckCircle2 className="h-3.5 w-3.5 text-ok" />}
          Challenge A · Salt-and-Pepper Denoising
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
          {map.u3_canny_match?.passed && <CheckCircle2 className="h-3.5 w-3.5 text-ok" />}
          Challenge B · Match the Edge Map (F1)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sub === 'c'}
          onClick={() => setSub('c')}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
            sub === 'c'
              ? 'border-accent/60 bg-accent-soft text-ink'
              : 'border-border bg-surface text-ink-secondary hover:text-ink'
          }`}
        >
          {map.u3_mystery_kernel?.passed && <CheckCircle2 className="h-3.5 w-3.5 text-ok" />}
          Challenge C · Mystery Kernel Match
        </button>
      </div>

      {sub === 'a' ? <ChallengeA /> : sub === 'b' ? <ChallengeB /> : <ChallengeC />}
    </div>
  );
}

function ChallengeA() {
  const pair = useMemo(() => generateSaltPepperChallengePair(480, 360, 0.14), []);
  const [method, setMethod] = useState<'none' | 'box' | 'gaussian' | 'median'>('none');
  const [ksize, setKsize] = useState<3 | 5 | 7>(3);
  const [showDiff, setShowDiff] = useState(false);
  const [medianOut, setMedianOut] = useState<RgbaImage | null>(null);

  const baselinePsnr = useMemo(() => computePSNR(pair.noisy, pair.clean), [pair]);

  useEffect(() => {
    if (method !== 'median') return;
    let cancelled = false;
    apiClient
      .process(pair.noisy, { op: 'unit3_median', ksize })
      .then((res) => {
        if (!cancelled) setMedianOut(res.image);
      })
      .catch(() => {
        // Dropped stale frame
      });
    return () => {
      cancelled = true;
    };
  }, [method, ksize, pair.noisy]);

  const candidate = useMemo<RgbaImage>(() => {
    if (method === 'none') return pair.noisy;
    if (method === 'median') return medianOut ?? pair.noisy;
    const size = ksize === 7 ? 5 : ksize;
    const preset = method === 'box' ? 'box' : 'gaussian';
    return applyFilter2DReference(pair.noisy, size, getKernelPreset(preset, size), true, 'correlation');
  }, [method, ksize, pair.noisy, medianOut]);

  const psnr = useMemo(() => computePSNR(candidate, pair.clean), [candidate, pair.clean]);
  const diffImg = useMemo(
    () => (showDiff ? buildDiffOverlay(candidate, pair.clean, 3) : null),
    [showDiff, candidate, pair.clean],
  );

  const passed = psnr >= CHALLENGE_A_PASS_PSNR;
  const progressPct = ((psnr - baselinePsnr) / (CHALLENGE_A_PASS_PSNR - baselinePsnr)) * 100;

  const pythonCode =
    method === 'median'
      ? pythonMedian({ ksize })
      : `import cv2\n\nimg = cv2.imread("input.png")\n# Current choice: ${method === 'none' ? 'untouched noisy input' : `${method} blur (${ksize === 7 ? 5 : ksize}×${ksize === 7 ? 5 : ksize})`}\n# Compare cv2.medianBlur(img, ksize=3) against linear blurs!\ncv2.imwrite("output.png", img)\n`;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-3">
          <SplitCompare
            before={pair.noisy}
            after={diffImg ?? candidate}
            beforeLabel="Noisy (14% salt & pepper)"
            afterLabel={showDiff ? 'Error heatmap (3×)' : method === 'none' ? 'Unfiltered' : `${method} (${ksize}×${ksize})`}
          />
          {showDiff && (
            <p className="text-[11px] text-ink-muted">
              Linear blurs smear black/white specks into halos and soften sharp edges, while a median filter wipes specks cleanly.
            </p>
          )}
        </div>

        <div className="space-y-4">
          <ChallengeCard
            challengeKey="u3_salt_pepper"
            title="Challenge A: Remove Salt-and-Pepper Noise"
            goal="Pick a filter and window size that removes impulse noise while keeping crisp edges."
            metricLabel="PSNR vs clean image"
            metricValue={Number.isFinite(psnr) ? `${psnr.toFixed(2)} dB` : '∞ dB'}
            passMarkLabel={`≥ ${CHALLENGE_A_PASS_PSNR.toFixed(1)} dB`}
            baselineLabel={`${baselinePsnr.toFixed(1)} dB`}
            passed={passed}
            progressPct={progressPct}
            hint="Linear filters (Box, Gaussian) average the 0 and 255 outliers right into neighbouring pixels. Switch to the Median filter and test 3×3 vs 5×5."
            showDiff={showDiff}
            onToggleDiff={() => setShowDiff((v) => !v)}
            onReset={() => {
              setMethod('none');
              setKsize(3);
              setShowDiff(false);
            }}
          />

          <div className="vl-card space-y-4 rounded-xl border border-border bg-surface p-4">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-ink">Filter type</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['none', 'box', 'gaussian', 'median'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`rounded-md border px-2.5 py-2 text-xs font-medium capitalize ${
                      method === m
                        ? 'border-accent/60 bg-accent-soft text-ink'
                        : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {m === 'none' ? 'Unfiltered' : m}
                  </button>
                ))}
              </div>
            </div>

            {method !== 'none' && (
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-ink">Window size</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {([3, 5, 7] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={s === 7 && method !== 'median'}
                      onClick={() => setKsize(s)}
                      className={`rounded-md border px-2 py-1.5 font-mono text-xs disabled:opacity-40 ${
                        ksize === s
                          ? 'border-accent/60 bg-accent-soft text-ink'
                          : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {s}×{s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <CodePanel code={pythonCode} />
    </div>
  );
}

function ChallengeB() {
  const input = useMemo(() => generateCannyChallengeInput(480, 360), []);
  const [target, setTarget] = useState<RgbaImage | null>(null);
  const [pred, setPred] = useState<RgbaImage | null>(null);

  const [low, setLow] = useState(5);
  const [high, setHigh] = useState(15);
  const [preBlur, setPreBlur] = useState(false);
  const [blurKsize, setBlurKsize] = useState(5);
  const [showDiff, setShowDiff] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .process(
        input,
        {
          op: 'unit3_canny_raw',
          ...CHALLENGE_B_TARGET_PARAMS,
        },
        { cancelInFlight: false },
      )
      .then((res) => {
        if (!cancelled) setTarget(res.image);
      })
      .catch(() => {
        // Backend offline
      });
    return () => {
      cancelled = true;
    };
  }, [input]);

  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    apiClient
      .process(input, {
        op: 'unit3_canny_raw',
        lowThreshold: low,
        highThreshold: high,
        preBlur,
        blurKsize,
      })
      .then((res) => {
        if (!cancelled) setPred(res.image);
      })
      .catch(() => {
        // Dropped stale frame
      });
    return () => {
      cancelled = true;
    };
  }, [input, target, low, high, preBlur, blurKsize]);

  const f1Result = useMemo(() => {
    if (!target || !pred) return null;
    return computeEdgeF1(pred, target, 1);
  }, [pred, target]);

  const f1 = f1Result?.f1 ?? 0;
  const passed = f1 >= CHALLENGE_B_PASS_F1;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-3">
          <SplitCompare
            before={target ?? input}
            after={showDiff && f1Result ? f1Result.overlay : pred}
            beforeLabel="Target edge map"
            afterLabel={showDiff ? 'F1 overlay (1 px tol)' : `Your Canny (${low}/${high})`}
          />
          {showDiff && (
            <div className="flex flex-wrap gap-3 text-[11px] text-ink-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#22c55e]" />
                True Positive (≤ 1 px)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#f43f5e]" />
                False Positive (noise edge)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#38bdf8]" />
                False Negative (missed edge)
              </span>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <ChallengeCard
            challengeKey="u3_canny_match"
            title="Challenge B: Match the Target Edge Map"
            goal="Tune Canny thresholds and optional Gaussian pre-blur to match the target edges."
            metricLabel="Edge F1 (1 px tolerance)"
            metricValue={
              f1Result
                ? `${(f1 * 100).toFixed(1)}% (P:${(f1Result.precision * 100).toFixed(0)}% · R:${(f1Result.recall * 100).toFixed(0)}%)`
                : 'Computing…'
            }
            passMarkLabel={`≥ ${(CHALLENGE_B_PASS_F1 * 100).toFixed(0)}% F1`}
            passed={passed}
            progressPct={(f1 / CHALLENGE_B_PASS_F1) * 100}
            hint="Turn ON Gaussian pre-blur (5×5) to remove grain first, then raise T_low into 40–70 and T_high into 120–170."
            showDiff={showDiff}
            onToggleDiff={() => setShowDiff((v) => !v)}
            onReset={() => {
              setLow(5);
              setHigh(15);
              setPreBlur(false);
              setBlurKsize(5);
              setShowDiff(false);
            }}
          />

          <div className="vl-card space-y-4 rounded-xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between rounded-lg border border-border bg-elevated/70 px-3 py-2">
              <div>
                <div className="text-xs font-medium text-ink">Gaussian pre-blur</div>
                <div className="text-[10px] text-ink-muted">Suppress grain before Canny</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preBlur}
                onClick={() => setPreBlur((v) => !v)}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                  preBlur ? 'border-accent bg-accent' : 'border-border-strong bg-canvas'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                    preBlur ? 'translate-x-4' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {preBlur && (
              <ControlSlider
                label="Blur kernel"
                value={blurKsize}
                min={3}
                max={9}
                step={2}
                formatValue={(v) => `${v}×${v}`}
                onChange={setBlurKsize}
              />
            )}

            <ControlSlider
              label="Low threshold (T_low)"
              value={low}
              min={0}
              max={200}
              step={5}
              onChange={(v) => {
                setLow(v);
                if (high < v) setHigh(v);
              }}
            />

            <ControlSlider
              label="High threshold (T_high)"
              value={high}
              min={10}
              max={260}
              step={5}
              onChange={(v) => {
                setHigh(v);
                if (low > v) setLow(v);
              }}
            />
          </div>
        </div>
      </div>

      <CodePanel
        code={pythonEdges({
          view: 'canny',
          lowThreshold: low,
          highThreshold: high,
          preBlur,
          blurKsize,
          sobelKsize: 3,
        })}
      />
    </div>
  );
}

/** Challenge C: Spot the mystery asymmetric kernel AND notice correlation vs true convolution! */
function ChallengeC() {
  const base = useMemo(() => generateStudioShapes(400, 300), []);
  const target = useMemo(
    () => applyFilter2DReference(base, 3, getKernelPreset('emboss', 3), false, 'convolution'),
    [base],
  );

  const [preset, setPreset] = useState<Exclude<KernelPreset, 'custom'>>('identity');
  const [normalize, setNormalize] = useState(false);
  const [mode, setMode] = useState<FilterMode>('correlation');
  const [showDiff, setShowDiff] = useState(false);

  const candidate = useMemo(
    () => applyFilter2DReference(base, 3, getKernelPreset(preset, 3), normalize, mode),
    [base, preset, normalize, mode],
  );
  const psnr = useMemo(() => computePSNR(candidate, target), [candidate, target]);
  const diffImg = useMemo(
    () => (showDiff ? buildDiffOverlay(candidate, target, 3) : null),
    [showDiff, candidate, target],
  );

  const passed = psnr >= CHALLENGE_C_PASS_PSNR;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-3">
          <SplitCompare
            before={target}
            after={diffImg ?? candidate}
            beforeLabel="Mystery target output"
            afterLabel={showDiff ? 'Error heatmap (3×)' : `${preset} (${mode})`}
          />
          {showDiff && (
            <p className="text-[11px] text-ink-muted">
              Watch how Emboss in <strong>Correlation</strong> leaves strong edge mismatch errors because the lighting direction is flipped 180° relative to <strong>Convolution</strong>!
            </p>
          )}
        </div>

        <div className="space-y-4">
          <ChallengeCard
            challengeKey="u3_mystery_kernel"
            title="Challenge C: Identify the Mystery Filter"
            goal="Pick the exact 3×3 preset, normalisation, and operator mode (correlation vs convolution) that created the target image."
            metricLabel="PSNR vs mystery target"
            metricValue={Number.isFinite(psnr) ? `${psnr.toFixed(2)} dB` : '∞ dB (Exact!)'}
            passMarkLabel={`≥ ${CHALLENGE_C_PASS_PSNR.toFixed(1)} dB`}
            passed={passed}
            progressPct={Number.isFinite(psnr) ? (psnr / CHALLENGE_C_PASS_PSNR) * 100 : 100}
            hint="Look at the metallic 3D relief shading — it's an asymmetric kernel with normalisation OFF. Once you pick Emboss, compare Correlation vs Convolution to match the exact light direction!"
            showDiff={showDiff}
            onToggleDiff={() => setShowDiff((v) => !v)}
            onReset={() => {
              setPreset('identity');
              setNormalize(false);
              setMode('correlation');
              setShowDiff(false);
            }}
          />

          <div className="vl-card space-y-4 rounded-xl border border-border bg-surface p-4">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-ink">3×3 Kernel preset</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['identity', 'box', 'gaussian', 'sharpen', 'emboss'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPreset(p)}
                    className={`rounded-md border px-2.5 py-2 text-xs font-medium capitalize ${
                      preset === p
                        ? 'border-accent/60 bg-accent-soft text-ink'
                        : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(['correlation', 'convolution'] as FilterMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded-md border px-2.5 py-2 text-xs font-medium capitalize ${
                    mode === m
                      ? 'border-accent/60 bg-accent-soft text-ink'
                      : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <label className="flex cursor-pointer items-center justify-between text-xs text-ink">
              <span>Normalise kernel by sum</span>
              <input
                type="checkbox"
                checked={normalize}
                onChange={(e) => setNormalize(e.target.checked)}
                className="h-4 w-4 accent-accent"
              />
            </label>
          </div>
        </div>
      </div>

      <CodePanel code={pythonKernel(3, getKernelPreset(preset, 3), normalize, mode)} />
    </div>
  );
}
