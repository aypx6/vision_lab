import { FormulaBlock } from '../../components/common/FormulaBlock';
import { TopicLinksStrip } from '../../components/common/TopicLinksStrip';

export function Unit4Learn({ onOpenTopic }: { onOpenTopic: (slug: string) => void }) {
  return (
    <div className="space-y-5">
      <TopicLinksStrip unitId="unit4" onOpenTopic={onOpenTopic} />
      <section className="vl-card rounded-xl border border-amber-500/25 bg-gradient-to-br from-amber-500/[0.08] via-surface to-surface p-5">
        <h2 className="text-sm font-semibold text-ink">From Pixels to Geometry</h2>
        <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-ink-secondary">
          Earlier units transformed pixel brightness. Unit 4 extracts{' '}
          <strong className="text-ink">structured objects</strong>: closed polygon boundaries
          (contours), mathematical lines & circles (Hough voting), and exact patch matches
          (template correlation).
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <FormulaBlock
          title="Contours & Polygon Approximation"
          tag="Geometry"
          intuition="A contour traces the closed boundary of a connected bright region in a binary image. Once extracted, you can compute area, perimeter, bounding box, and simplify jagged curves into clean polygons."
          useCase="Counting pills or PCB pads, grading defect sizes, and locating four corners of a document."
          formula="Circularity = 4π · Area / Perimeter²"
          symbols={[
            { symbol: 'RETR_EXTERNAL', meaning: 'Outer boundaries only (ignores holes inside shapes)' },
            { symbol: 'RETR_TREE', meaning: 'Full nested parent/child contour hierarchy' },
            { symbol: 'approxPolyDP', meaning: 'Simplifies edges with tolerance ε (% of perimeter)' },
            { symbol: 'Circularity', meaning: '1.0 for a perfect circle; lower for sharp/thin shapes' },
          ]}
        />

        <FormulaBlock
          title="Hough Line & Circle Transforms"
          tag="Voting"
          intuition="Instead of fitting shapes directly to pixels, Hough lets every edge pixel vote in parameter space. Lines map to (ρ, θ) and circles map to (cx, cy, r). Peaks with high votes uncover primitives even with broken gaps."
          useCase="Lane marking detection, horizon levelling, and inspecting circular coins, caps, or irises."
          formula="ρ = x · cos(θ) + y · sin(θ)"
          symbols={[
            { symbol: 'ρ, θ', meaning: 'Perpendicular distance from origin and line normal angle' },
            { symbol: 'threshold', meaning: 'Minimum accumulator votes required to accept a line' },
            { symbol: 'minLineLength', meaning: 'Rejects short broken segments below this pixel length' },
            { symbol: 'param2', meaning: 'Circle center vote threshold (lower = more detections)' },
          ]}
        />

        <FormulaBlock
          title="Template Matching (TM_CCOEFF_NORMED)"
          tag="Matching"
          intuition="Slide a small template patch across a larger image and compute a normalised correlation score from −1 to +1 at every position. Scores near +1 mark strong matches even under mild brightness shifts."
          useCase="Finding repeated UI icons, PCB fiducial markers, or specific fixed-scale symbols."
          formula="R(x, y) = Σ T′ · I′ / √(Σ T′² · Σ I′²)"
          symbols={[
            { symbol: 'T′, I′', meaning: 'Zero-mean template and image window intensities' },
            { symbol: 'R(x, y)', meaning: 'Correlation score in [−1, +1] (+1 = exact linear match)' },
            { symbol: 'threshold', meaning: 'Minimum correlation accepted as a match' },
            { symbol: 'NMS', meaning: 'Collapses clusters of overlapping hits into one box' },
          ]}
          note="Template matching is NOT scale- or rotation-invariant — resize/rotate templates if target geometry changes."
        />

        <FormulaBlock
          title="Aspect Ratio & Solidity Features"
          tag="Shape Metrics"
          intuition="Before deep learning, engineers classified shapes using lightweight ratios derived from contours: bounding-box aspect ratio distinguishes squares from wide bars, while extent/solidity separates solid blobs from rings or stars."
          useCase="Fast industrial sorting on microcontrollers and classical robotics perception pipelines."
          formula="Extent = Area / (w · h),    Aspect = w / h"
          symbols={[
            { symbol: 'w, h', meaning: 'Width and height of the axis-aligned bounding rectangle' },
            { symbol: 'Aspect', meaning: '≈ 1.0 for squares & circles; > 1.5 for horizontal bars' },
            { symbol: 'Extent', meaning: '1.0 for solid upright rectangles; ≈ 0.785 (π/4) for circles' },
            { symbol: 'minArea', meaning: 'Rejects tiny dust specks & sensor speckles before counting' },
          ]}
        />
      </div>
    </div>
  );
}
