import { useMemo, useState } from 'react';
import {
  generateArchitectureScene,
  generateStudioShapes,
  generateUnit1ChallengePair,
} from '../../lib/sampleImages';
import { applyBrightnessContrast, clampByte } from '../../lib/color';
import { buildDiffOverlay, computePSNR } from '../../lib/metrics';
import { computeHistogram } from '../../lib/histogram';
import { pythonBrightnessContrast } from '../../lib/pythonCode';
import { CheckCircle2 } from 'lucide-react';
import { type ChallengeKey, useProgress } from '../../hooks/useProgress';
import { SplitCompare } from '../../components/common/SplitCompare';
import { ControlSlider } from '../../components/common/ControlSlider';
import { ChallengeCard } from '../../components/common/ChallengeCard';
import { HistogramChart } from '../../components/charts/HistogramChart';
import { CodePanel } from '../../components/common/CodePanel';

/**
 * Exported pass mark verified in src/__tests__/challenges.test.ts:
 *   Untouched washed image ≈ 15.6 dB; approximate solution ≈ 37.7 dB; pass mark = 26.0 dB.
 */
export const UNIT1_PASS_PSNR = 26.0;

type ScenarioId = 'washed' | 'night' | 'glare';

interface Scenario {
  id: ScenarioId;
  key: ChallengeKey;
  label: string;
  title: string;
  goal: string;
  hint: string;
  passPsnr: number;
  initialAlpha: number;
  initialBeta: number;
  alphaMax: number;
  betaMin: number;
  betaMax: number;
}

const SCENARIOS: Scenario[] = [
  {
    id: 'washed',
    key: 'u1_washed',
    label: 'A · Washed Out',
    title: 'Restore the Washed-Out Scene',
    goal: 'Stretch compressed mid-tones back to full dynamic range using α and β.',
    hint: 'Clean pixels were squeezed into ~84..173 (0.35·I + 84). Push α near ~2.8 and pull β far negative (around −230 to −250).',
    passPsnr: UNIT1_PASS_PSNR,
    initialAlpha: 1.0,
    initialBeta: 0,
    alphaMax: 3.5,
    betaMin: -300,
    betaMax: 120,
  },
  {
    id: 'night',
    key: 'u1_night',
    label: 'B · Night Shot',
    title: 'Rescue the Under-Exposed Frame',
    goal: 'Lift dark shadows cleanly without clipping bright highlights.',
    hint: 'This frame was darkened with 0.36·I + 6. Raise α around 2.6–2.9 and pull β slightly negative (−10 to −25).',
    passPsnr: 26.0,
    initialAlpha: 1.0,
    initialBeta: 0,
    alphaMax: 3.5,
    betaMin: -120,
    betaMax: 120,
  },
  {
    id: 'glare',
    key: 'u1_glare',
    label: 'C · Over-Exposed Glare',
    title: 'Cut Through Bright Haze',
    goal: 'Recover rich darks and colour saturation from a blown-out hazy image.',
    hint: 'Pixels were pushed into ~165..241 (0.30·I + 165). Raise α toward 3.2–3.4 and drop β dramatically (around −500 to −550)!',
    passPsnr: 24.0,
    initialAlpha: 1.0,
    initialBeta: 0,
    alphaMax: 3.8,
    betaMin: -600,
    betaMax: 60,
  },
];

function buildScenarioPair(id: ScenarioId) {
  if (id === 'washed') {
    const p = generateUnit1ChallengePair(480, 360);
    return { clean: p.clean, degraded: p.washed };
  }
  const clean = id === 'night' ? generateStudioShapes(480, 360) : generateArchitectureScene(480, 360);
  const factor = id === 'night' ? 0.36 : 0.3;
  const offset = id === 'night' ? 6 : 165;
  const data = new Uint8ClampedArray(clean.data.length);
  for (let i = 0; i < clean.data.length; i += 4) {
    data[i] = clampByte((clean.data[i] ?? 0) * factor + offset);
    data[i + 1] = clampByte((clean.data[i + 1] ?? 0) * factor + offset);
    data[i + 2] = clampByte((clean.data[i + 2] ?? 0) * factor + offset);
    data[i + 3] = 255;
  }
  return { clean, degraded: { width: 480, height: 360, data } };
}

export function Unit1Challenge() {
  const { map } = useProgress();
  const [scenarioId, setScenarioId] = useState<ScenarioId>('washed');
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0]!;
  const [alpha, setAlpha] = useState(scenario.initialAlpha);
  const [beta, setBeta] = useState(scenario.initialBeta);
  const [showDiff, setShowDiff] = useState(false);

  const pair = useMemo(() => buildScenarioPair(scenarioId), [scenarioId]);
  const baselinePsnr = useMemo(() => computePSNR(pair.degraded, pair.clean), [pair]);
  const candidate = useMemo(
    () => applyBrightnessContrast(pair.degraded, alpha, beta),
    [pair.degraded, alpha, beta],
  );
  const psnr = useMemo(() => computePSNR(candidate, pair.clean), [candidate, pair.clean]);
  const diffImg = useMemo(
    () => (showDiff ? buildDiffOverlay(candidate, pair.clean, 3) : null),
    [showDiff, candidate, pair.clean],
  );
  const hist = useMemo(() => computeHistogram(candidate), [candidate]);

  const passed = psnr >= scenario.passPsnr;
  const progressPct = ((psnr - baselinePsnr) / (scenario.passPsnr - baselinePsnr)) * 100;

  const switchScenario = (next: Scenario) => {
    setScenarioId(next.id);
    setAlpha(next.initialAlpha);
    setBeta(next.initialBeta);
    setShowDiff(false);
  };

  return (
    <div className="space-y-4">
      {/* Scenario picker */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Unit 1 challenge scenarios">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === scenarioId}
            onClick={() => switchScenario(s)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
              s.id === scenarioId
                ? 'border-accent/60 bg-accent-soft text-ink'
                : 'border-border bg-surface text-ink-secondary hover:text-ink'
            }`}
          >
            {map[s.key]?.passed && <CheckCircle2 className="h-3.5 w-3.5 text-ok" />}
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-3">
          <SplitCompare
            before={pair.degraded}
            after={diffImg ?? candidate}
            beforeLabel={scenario.label}
            afterLabel={showDiff ? 'Error heatmap (3×)' : `Restored (α=${alpha.toFixed(2)}, β=${beta})`}
          />
          {showDiff && (
            <p className="text-[11px] text-ink-muted">
              Dark blue/slate = low error against the hidden clean image. Amber/red = large intensity mismatch.
            </p>
          )}
        </div>

        <div className="space-y-4">
          <ChallengeCard
            challengeKey={scenario.key}
            title={scenario.title}
            goal={scenario.goal}
            metricLabel="PSNR vs clean image"
            metricValue={Number.isFinite(psnr) ? `${psnr.toFixed(2)} dB` : '∞ dB'}
            passMarkLabel={`≥ ${scenario.passPsnr.toFixed(1)} dB`}
            baselineLabel={`${baselinePsnr.toFixed(1)} dB`}
            passed={passed}
            progressPct={progressPct}
            hint={scenario.hint}
            showDiff={showDiff}
            onToggleDiff={() => setShowDiff((v) => !v)}
            onReset={() => {
              setAlpha(scenario.initialAlpha);
              setBeta(scenario.initialBeta);
              setShowDiff(false);
            }}
          />

          <div className="vl-card space-y-4 rounded-xl border border-border bg-surface p-4">
            <ControlSlider
              label="Contrast (α)"
              value={alpha}
              min={0.5}
              max={scenario.alphaMax}
              step={0.02}
              formatValue={(v) => v.toFixed(2)}
              onChange={setAlpha}
            />
            <ControlSlider
              label="Brightness (β)"
              value={beta}
              min={scenario.betaMin}
              max={scenario.betaMax}
              step={2}
              onChange={setBeta}
            />
          </div>

          <HistogramChart data={hist} showRgb={false} title="Restored luminance histogram" />
        </div>
      </div>

      <CodePanel code={pythonBrightnessContrast(alpha, beta)} />
    </div>
  );
}
