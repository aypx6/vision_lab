import { useMemo, useState } from 'react';
import { generateCountingChallenge, mulberry32 } from '../../lib/sampleImages';
import { clampByte } from '../../lib/color';
import { useProcessedPreview } from '../../hooks/useProcessedPreview';
import { pythonContours } from '../../lib/pythonCode';
import type { ApiOpPayload, RgbaImage } from '../../types/vision';
import { CheckCircle2 } from 'lucide-react';
import { type ChallengeKey, useProgress } from '../../hooks/useProgress';
import { SplitCompare } from '../../components/common/SplitCompare';
import { ControlSlider } from '../../components/common/ControlSlider';
import { ChallengeCard } from '../../components/common/ChallengeCard';
import { CodePanel } from '../../components/common/CodePanel';

type SceneId = 'bench' | 'crowded';

function generateCrowdedTray(w = 480, h = 360): { image: RgbaImage; expectedCount: number } {
  const data = new Uint8ClampedArray(w * h * 4);
  const shapes: { type: 'circle' | 'rect'; cx: number; cy: number; r: number }[] = [
    { type: 'circle', cx: 66, cy: 66, r: 24 },
    { type: 'rect', cx: 162, cy: 70, r: 22 },
    { type: 'circle', cx: 266, cy: 64, r: 26 },
    { type: 'rect', cx: 386, cy: 72, r: 24 },
    { type: 'rect', cx: 82, cy: 180, r: 22 },
    { type: 'circle', cx: 196, cy: 176, r: 25 },
    { type: 'rect', cx: 312, cy: 182, r: 24 },
    { type: 'circle', cx: 416, cy: 188, r: 22 },
    { type: 'circle', cx: 146, cy: 292, r: 24 },
    { type: 'rect', cx: 300, cy: 290, r: 26 },
  ];
  const rng = mulberry32(99123);
  // Larger medium debris (area ~110–250 px²) forcing stricter minArea tuning!
  const debris: [number, number, number][] = Array.from({ length: 24 }, () => [
    Math.floor(rng() * (w - 24)) + 12,
    Math.floor(rng() * (h - 24)) + 12,
    4.5 + rng() * 2.5,
  ]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let lum = 24;
      for (const s of shapes) {
        if (s.type === 'circle' && Math.hypot(x - s.cx, y - s.cy) <= s.r) lum = 230;
        if (s.type === 'rect' && Math.abs(x - s.cx) <= s.r && Math.abs(y - s.cy) <= s.r * 0.78)
          lum = 222;
      }
      for (const [dx, dy, dr] of debris) {
        if (Math.hypot(x - dx, y - dy) <= dr) lum = 210;
      }
      const i = (y * w + x) * 4;
      data[i] = clampByte(lum);
      data[i + 1] = clampByte(lum + 2);
      data[i + 2] = clampByte(lum + 6);
      data[i + 3] = 255;
    }
  }
  return { image: { width: w, height: h, data }, expectedCount: shapes.length };
}

export function Unit4Challenge() {
  const { map } = useProgress();
  const [scene, setScene] = useState<SceneId>('bench');
  const [minArea, setMinArea] = useState(0);
  const [useOtsu, setUseOtsu] = useState(true);
  const [threshold, setThreshold] = useState(120);
  const [showOverlay, setShowOverlay] = useState(true);

  const pair = useMemo(
    () => (scene === 'bench' ? generateCountingChallenge(480, 360) : generateCrowdedTray(480, 360)),
    [scene],
  );
  const challengeKey: ChallengeKey = scene === 'bench' ? 'u4_count_bench' : 'u4_count_crowded';

  const payload = useMemo<ApiOpPayload>(
    () => ({
      op: 'unit4_contours',
      useOtsu,
      threshold,
      minArea,
      approxEpsilonPct: 2,
      retrieval: 'external',
    }),
    [useOtsu, threshold, minArea],
  );
  const preview = useProcessedPreview(pair.image, payload, JSON.stringify(payload));

  const keptCount = typeof preview.meta?.keptCount === 'number' ? preview.meta.keptCount : 0;
  const totalFound = typeof preview.meta?.totalFound === 'number' ? preview.meta.totalFound : 0;
  const err = Math.abs(keptCount - pair.expectedCount);
  const passed = preview.output !== null && err === 0;
  const progressPct = Math.max(0, 100 - err * 10);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Unit 4 challenge scenes">
        <button
          type="button"
          role="tab"
          aria-selected={scene === 'bench'}
          onClick={() => {
            setScene('bench');
            setMinArea(0);
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
            scene === 'bench'
              ? 'border-accent/60 bg-accent-soft text-ink'
              : 'border-border bg-surface text-ink-secondary hover:text-ink'
          }`}
        >
          {map.u4_count_bench?.passed && <CheckCircle2 className="h-3.5 w-3.5 text-ok" />}
          Scene A · Lab Bench (7 objects)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={scene === 'crowded'}
          onClick={() => {
            setScene('crowded');
            setMinArea(0);
          }}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
            scene === 'crowded'
              ? 'border-accent/60 bg-accent-soft text-ink'
              : 'border-border bg-surface text-ink-secondary hover:text-ink'
          }`}
        >
          {map.u4_count_crowded?.passed && <CheckCircle2 className="h-3.5 w-3.5 text-ok" />}
          Scene B · Crowded Tray (10 objects, harder)
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <SplitCompare
          before={pair.image}
          after={showOverlay ? preview.output : pair.image}
          beforeLabel={scene === 'bench' ? 'Lab bench + dust' : 'Crowded tray + debris'}
          afterLabel={`Counted: ${keptCount}`}
        />

        <div className="space-y-4">
          <ChallengeCard
            challengeKey={challengeKey}
            title={scene === 'bench' ? 'Count the 7 Clean Shapes' : 'Count All 10 Tray Parts'}
            goal={
              scene === 'bench'
                ? 'Filter out tiny dust specks so only the 7 large shapes remain.'
                : 'Reject medium-sized debris without accidentally erasing real parts.'
            }
            metricLabel="Detected vs target"
            metricValue={`${keptCount} / ${pair.expectedCount} objects`}
            passMarkLabel={`Exact match (${pair.expectedCount})`}
            baselineLabel={`${totalFound} raw contours`}
            passed={passed}
            progressPct={progressPct}
            hint={
              scene === 'bench'
                ? 'Dust specks are ~30–50 px² while real shapes exceed 1,500 px². Set Min area between 150 and 1,200 px².'
                : 'Medium debris can reach ~200–350 px², while all 10 tray parts are > 1,300 px². Try Min area around 450–1,100 px².'
            }
            showDiff={showOverlay}
            onToggleDiff={() => setShowOverlay((v) => !v)}
            onReset={() => {
              setMinArea(0);
              setUseOtsu(true);
              setThreshold(120);
              setShowOverlay(true);
            }}
          />

          <div className="vl-card space-y-4 rounded-xl border border-border bg-surface p-4">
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
            <ControlSlider
              label="Min contour area (px²)"
              value={minArea}
              min={0}
              max={3500}
              step={50}
              onChange={setMinArea}
            />
          </div>
        </div>
      </div>

      <CodePanel
        code={pythonContours({
          useOtsu,
          threshold,
          minArea,
          approxEpsilonPct: 2,
          retrieval: 'external',
        })}
      />
    </div>
  );
}
