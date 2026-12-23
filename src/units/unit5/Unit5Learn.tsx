import { FormulaBlock } from '../../components/common/FormulaBlock';
import { TopicLinksStrip } from '../../components/common/TopicLinksStrip';

export function Unit5Learn({ onOpenTopic }: { onOpenTopic: (slug: string) => void }) {
  return (
    <div className="space-y-5">
      <TopicLinksStrip unitId="unit5" onOpenTopic={onOpenTopic} />
      {/* CNN visual pipeline banner */}
      <section className="vl-card rounded-xl border border-violet-500/25 bg-gradient-to-br from-violet-500/[0.08] via-surface to-surface p-5">
        <h2 className="text-sm font-semibold text-ink">Anatomy of a Single CNN Block</h2>
        <p className="mt-1.5 text-xs text-ink-secondary">
          Deep vision models simply repeat this three-step building block to transform raw pixels
          into high-level semantic features:
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {[
            'Input (H × W)',
            'Conv 3×3 Filter',
            'ReLU / Activation',
            'MaxPool 2×2',
            'Feature Map (H/2 × W/2)',
          ].map((step, i) => (
            <div key={step} className="flex items-center gap-2">
              <span className="rounded-lg border border-border bg-canvas/80 px-3 py-1.5 font-medium text-ink">
                {step}
              </span>
              {i < 4 && <span className="font-mono text-violet-400">→</span>}
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <FormulaBlock
          title="CNN Feature Map Layer"
          tag="Deep Learning"
          intuition="Early convolutional layers learn 3×3 filters that look just like Unit 3's edge detectors. Activation (ReLU) discards negative responses to add non-linearity and sparsity; pooling shrinks spatial resolution while keeping the strongest signals."
          useCase="Image classification, medical tumor localisation, and backbone extraction in YOLO/ResNet."
          formula="Y = Pool( σ( I ★ K ) )"
          symbols={[
            { symbol: 'K', meaning: '3×3 filter weights (learned by backpropagation in real CNNs)' },
            { symbol: 'ReLU', meaning: 'max(0, x) — turns negative values into 0 (creates sparsity)' },
            { symbol: 'MaxPool', meaning: 'Takes largest activation in each 2×2 or 4×4 patch' },
            { symbol: 'AvgPool', meaning: 'Averages each patch smoothly instead of taking the peak' },
          ]}
        />

        <FormulaBlock
          title="Intersection over Union (IoU)"
          tag="Evaluation"
          intuition="IoU measures how tightly a predicted bounding box overlaps the true ground-truth box. 1.0 is a perfect pixel-for-pixel match; 0.0 means no overlap. Object detection benchmarks typically treat IoU ≥ 0.5 as a valid hit."
          useCase="Scoring object detectors (mAP@0.5, mAP@0.5:0.95) and deciding when two boxes refer to the same object."
          formula="IoU(A, B) = Area(A ∩ B) / Area(A ∪ B)"
          symbols={[
            { symbol: 'A ∩ B', meaning: 'Overlapping rectangle shared by both bounding boxes' },
            { symbol: 'A ∪ B', meaning: 'Area(A) + Area(B) − Area(A ∩ B)' },
            { symbol: '0.50', meaning: 'Standard loose match threshold (PASCAL VOC)' },
            { symbol: '0.80+', meaning: 'Strict tight localisation required for safety-critical systems' },
          ]}
        />

        <FormulaBlock
          title="Non-Maximum Suppression (NMS)"
          tag="Post-processing"
          intuition="Object detectors often fire multiple overlapping boxes around the same object. NMS keeps the highest-scoring box and deletes every lower-scoring neighbour whose IoU with it exceeds threshold τ."
          useCase="Deduplicating YOLO, SSD, and Faster R-CNN outputs so each car or person gets one crisp box."
          formula="Suppress B_j  if  score(B_j) < score(B_top)  and  IoU(B_top, B_j) ≥ τ"
          symbols={[
            { symbol: 'B_top', meaning: 'Highest-confidence remaining candidate box' },
            { symbol: 'τ', meaning: 'NMS IoU threshold (lower = more aggressive removal)' },
            { symbol: 'Raw boxes', meaning: 'All candidate proposals above minScore before NMS' },
            { symbol: 'Kept boxes', meaning: 'Final deduplicated detections after greedy NMS' },
          ]}
          note="Unit 5's Detection tab runs a classical OpenCV contour-blob detector with realistic overlapping proposals so you can watch NMS live without multi-GB PyTorch weights."
        />

        <FormulaBlock
          title="Precision, Recall & mAP Intuition"
          tag="Benchmarks"
          intuition="A detector can get 100% recall simply by drawing boxes everywhere — at the cost of terrible precision. Benchmarks sweep confidence thresholds to build a Precision–Recall curve and average the area underneath across classes (mAP)."
          useCase="Comparing YOLO / DETR model versions fairly on COCO or your own labelled dataset."
          formula="P = TP / (TP + FP),    R = TP / (TP + FN),    F1 = 2PR / (P + R)"
          symbols={[
            { symbol: 'TP', meaning: 'Predicted box matching a ground-truth box (IoU ≥ threshold)' },
            { symbol: 'FP', meaning: 'Extra box on background or poor overlap (< threshold)' },
            { symbol: 'FN', meaning: 'Ground-truth object missed by the detector' },
            { symbol: 'mAP', meaning: 'Mean Average Precision averaged across all object classes' },
          ]}
        />
      </div>

      {/* IoU quality scale */}
      <section className="vl-card rounded-xl border border-border bg-surface p-4">
        <div className="mb-2.5 text-xs font-semibold text-ink">IoU Quality Scale</div>
        <div className="grid gap-2 text-[11px] sm:grid-cols-4">
          <div className="rounded-lg border border-danger/30 bg-danger/10 p-2.5">
            <div className="font-mono font-semibold text-red-300">0.00 – 0.49</div>
            <div className="mt-0.5 text-ink-secondary">Miss / False Positive</div>
          </div>
          <div className="rounded-lg border border-warn/30 bg-warn/10 p-2.5">
            <div className="font-mono font-semibold text-amber-300">0.50 – 0.69</div>
            <div className="mt-0.5 text-ink-secondary">Okay (passes VOC@0.5)</div>
          </div>
          <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-2.5">
            <div className="font-mono font-semibold text-sky-300">0.70 – 0.84</div>
            <div className="mt-0.5 text-ink-secondary">Good localisation</div>
          </div>
          <div className="rounded-lg border border-ok/35 bg-ok/10 p-2.5">
            <div className="font-mono font-semibold text-emerald-300">0.85 – 1.00</div>
            <div className="mt-0.5 text-ink-secondary">Tight / Excellent fit</div>
          </div>
        </div>
      </section>
    </div>
  );
}
