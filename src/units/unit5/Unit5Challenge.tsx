import { useMemo, useState } from 'react';
import { computeIoU } from '../../lib/metrics';
import { pythonIoU } from '../../lib/pythonCode';
import type { Box2D } from '../../types/vision';
import { CheckCircle2 } from 'lucide-react';
import { type ChallengeKey, useProgress } from '../../hooks/useProgress';
import { ControlSlider } from '../../components/common/ControlSlider';
import { ChallengeCard } from '../../components/common/ChallengeCard';
import { CodePanel } from '../../components/common/CodePanel';
import { IoUCanvas } from './Unit5Lab';

/** Exported constants verified in src/__tests__/iou.test.ts */
export const UNIT5_TARGET_BOX: Box2D = { x: 165, y: 78, w: 126, h: 112 };
export const UNIT5_PASS_IOU = 0.8;

interface Stage {
  id: number;
  key: ChallengeKey;
  label: string;
  target: Box2D;
  initial: Box2D;
  passIou: number;
  hint: string;
}

const STAGES: Stage[] = [
  {
    id: 1,
    key: 'u5_iou_1',
    label: 'Stage 1 · Standard',
    target: UNIT5_TARGET_BOX,
    initial: { x: 50, y: 120, w: 160, h: 90 },
    passIou: UNIT5_PASS_IOU,
    hint: 'Move X right toward ~165, Y up toward ~78, then match width (~126) and height (~112).',
  },
  {
    id: 2,
    key: 'u5_iou_2',
    label: 'Stage 2 · Small Off-Center',
    target: { x: 280, y: 42, w: 72, h: 64 },
    initial: { x: 80, y: 150, w: 140, h: 110 },
    passIou: 0.8,
    hint: 'Small objects punish tiny shifts much harder! Shrink width/height first (~72×64), then nudge cleanly into the top-right corner.',
  },
  {
    id: 3,
    key: 'u5_iou_3',
    label: 'Stage 3 · Strict Precision (≥0.88)',
    target: { x: 112, y: 156, w: 154, h: 78 },
    initial: { x: 150, y: 90, w: 100, h: 130 },
    passIou: 0.88,
    hint: 'A wide horizontal vehicle-like box near the bottom-left. At 0.88 IoU, both aspect ratio and edges must match within a few pixels!',
  },
];

export function Unit5Challenge() {
  const { map } = useProgress();
  const [stageIdx, setStageIdx] = useState(0);
  const stage = STAGES[stageIdx] ?? STAGES[0]!;
  const [pred, setPred] = useState<Box2D>(stage.initial);
  const [showMath, setShowMath] = useState(false);

  const iou = useMemo(() => computeIoU(stage.target, pred), [stage.target, pred]);
  const passed = iou.iou >= stage.passIou;

  const switchStage = (idx: number) => {
    const next = STAGES[idx] ?? STAGES[0]!;
    setStageIdx(idx);
    setPred(next.initial);
    setShowMath(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="IoU challenge stages">
        {STAGES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={idx === stageIdx}
            onClick={() => switchStage(idx)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
              idx === stageIdx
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
          <IoUCanvas boxA={stage.target} boxB={pred} iou={iou} onBoxBChange={setPred} />
          {showMath && (
            <div className="vl-enter rounded-xl border border-border bg-surface p-3.5 font-mono text-xs text-ink-secondary">
              IoU = Area(A ∩ B) / Area(A ∪ B) ={' '}
              <span className="text-ok">{iou.intersectionArea}</span> /{' '}
              <span className="text-ink">{iou.unionArea}</span> ={' '}
              <strong className="text-accent">{iou.iou.toFixed(4)}</strong>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <ChallengeCard
            challengeKey={stage.key}
            title={`Stage ${stage.id}: Hit IoU ≥ ${stage.passIou.toFixed(2)}`}
            goal="Move and resize the dashed Prediction box (B) to tightly align with the Ground Truth box (A)."
            metricLabel="Intersection over Union"
            metricValue={iou.iou.toFixed(3)}
            passMarkLabel={`≥ ${stage.passIou.toFixed(2)}`}
            passed={passed}
            progressPct={(iou.iou / stage.passIou) * 100}
            hint={stage.hint}
            showDiff={showMath}
            onToggleDiff={() => setShowMath((v) => !v)}
            onReset={() => {
              setPred(stage.initial);
              setShowMath(false);
            }}
          />

          <div className="vl-card space-y-3 rounded-xl border border-border bg-surface p-4">
            <ControlSlider label="Prediction X" value={pred.x} min={0} max={330} onChange={(v) => setPred((b) => ({ ...b, x: v }))} />
            <ControlSlider label="Prediction Y" value={pred.y} min={0} max={240} onChange={(v) => setPred((b) => ({ ...b, y: v }))} />
            <ControlSlider label="Prediction Width" value={pred.w} min={30} max={220} onChange={(v) => setPred((b) => ({ ...b, w: v }))} />
            <ControlSlider label="Prediction Height" value={pred.h} min={30} max={180} onChange={(v) => setPred((b) => ({ ...b, h: v }))} />
          </div>
        </div>
      </div>

      <CodePanel code={pythonIoU()} />
    </div>
  );
}
