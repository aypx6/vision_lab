import { FormulaBlock } from '../../components/common/FormulaBlock';
import { TopicLinksStrip } from '../../components/common/TopicLinksStrip';

export function Unit2Learn({ onOpenTopic }: { onOpenTopic: (slug: string) => void }) {
  return (
    <div className="space-y-5">
      <TopicLinksStrip unitId="unit2" onOpenTopic={onOpenTopic} />
      {/* Mini pipeline visual */}
      <section className="vl-card rounded-xl border border-cyan-500/25 bg-gradient-to-br from-cyan-500/[0.08] via-surface to-surface p-5">
        <h2 className="text-sm font-semibold text-ink">Classic Document-Scanner Pipeline</h2>
        <p className="mt-1.5 text-xs text-ink-secondary">
          Nearly every phone document scanner combines all three topics in this unit in sequence:
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          {[
            '1. Perspective Warp (flatten page)',
            '2. Grayscale Conversion',
            '3. Adaptive Threshold (kill shadows)',
            '4. Binary Mask (clean margins)',
          ].map((step, i) => (
            <div key={step} className="flex items-center gap-2">
              <span className="rounded-lg border border-border bg-canvas/80 px-3 py-1.5 font-medium text-ink">
                {step}
              </span>
              {i < 3 && <span className="font-mono text-cyan-400">→</span>}
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <FormulaBlock
          title="Global & Otsu Thresholding"
          tag="Binary"
          intuition="Thresholding turns a grayscale image into a foreground/background decision. Global thresholding uses one fixed cutoff T; Otsu's algorithm automatically picks T to split the two largest peaks in the intensity histogram."
          useCase="Separating dark printed text from evenly lit paper or bright industrial parts from a conveyor belt."
          formula="out(x, y) = 255 if I(x, y) > T else 0"
          symbols={[
            { symbol: 'T', meaning: 'Single cutoff value in [0, 255] (manual or computed by Otsu)' },
            { symbol: 'Otsu', meaning: 'Maximises between-class variance σ²_B(T) for bimodal histograms' },
            { symbol: 'BINARY_INV', meaning: 'Flips 0 and 255 so dark ink becomes white foreground' },
            { symbol: 'TRUNC / TOZERO', meaning: 'Caps or zeroes pixels while keeping partial tone gradients' },
          ]}
        />

        <FormulaBlock
          title="Adaptive Thresholding"
          tag="Local"
          intuition="When lighting falls off across a photo (shadows, desk lamps, phone tilt), no single global T works everywhere. Adaptive thresholding computes a fresh cutoff per pixel from its local blockSize × blockSize neighbourhood."
          useCase="Extracting crisp OCR text from shadowed receipts, whiteboards, and curved book pages."
          formula="T(x, y) = μ_block(x, y) − C"
          symbols={[
            { symbol: 'μ_block', meaning: 'Mean or Gaussian-weighted average of the surrounding window' },
            { symbol: 'blockSize', meaning: 'Odd window width/height (bigger blocks handle larger strokes)' },
            { symbol: 'C', meaning: 'Constant subtracted to keep flat backgrounds cleanly white/black' },
            { symbol: 'Gaussian', meaning: 'Weights nearby pixels higher than corners (smoother edges)' },
          ]}
          takeaway="Try Challenge A in this unit — Otsu fails on the diagonal shadow while Adaptive Gaussian clears 90%+ F1 easily!"
        />

        <FormulaBlock
          title="Binary Masking & Bitwise Ops"
          tag="ROI"
          intuition="A binary mask is a single-channel stencil (0 = ignore, 255 = keep). Bitwise AND, OR, NOT, and XOR let you isolate regions of interest, composite graphics, or invert selected patches."
          useCase="Ignoring sky and car hoods before lane detection, or isolating circular microscope wells."
          formula="AND: I & M    OR: I | M    XOR: I ^ M    NOT: ~I"
          symbols={[
            { symbol: 'M', meaning: 'Binary mask (uint8 values 0 or 255)' },
            { symbol: 'AND', meaning: 'Keeps pixels only where mask = 255' },
            { symbol: 'OR / XOR', meaning: 'Combines or toggles pixel values with the mask shape' },
            { symbol: 'NOT', meaning: 'Inverts intensities (255 − I) inside the masked region' },
          ]}
        />

        <FormulaBlock
          title="Affine & Perspective Warps"
          tag="Geometry"
          intuition="Geometric transforms map input coordinates (x, y) to new coordinates (x′, y′). Affine warps (2×3) keep parallel lines parallel (rotate, scale, translate, shear); perspective homographies (3×3) model 3D camera tilt and vanishing points."
          useCase="Rectifying tilted license plates, top-down parking-lot cameras, and ML training data augmentation."
          formula="[x′, y′, 1]ᵀ = H · [x, y, 1]ᵀ"
          symbols={[
            { symbol: 'M (2×3)', meaning: 'Affine matrix — defined by 3 point correspondences' },
            { symbol: 'H (3×3)', meaning: 'Homography matrix — defined by 4 point correspondences' },
            { symbol: 'borderValue', meaning: 'Fill colour for pixels mapped outside the original frame' },
            { symbol: 'Flip codes', meaning: 'cv2.flip: 1 = horizontal, 0 = vertical, −1 = both' },
          ]}
        />
      </div>

      {/* Interpolation quick reference table */}
      <div className="vl-card overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-elevated text-[11px] text-ink-muted">
            <tr>
              <th className="px-4 py-2.5">Interpolation</th>
              <th className="px-4 py-2.5">Neighbours Used</th>
              <th className="px-4 py-2.5">Look</th>
              <th className="px-4 py-2.5">Best For</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-ink-secondary">
            <tr>
              <td className="px-4 py-2 font-mono text-cyan-300">INTER_NEAREST</td>
              <td className="px-4 py-2">1×1 (closest pixel)</td>
              <td className="px-4 py-2">Crisp / blocky pixels</td>
              <td className="px-4 py-2">Binary masks & class label maps (never blurs labels!)</td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-mono text-cyan-300">INTER_LINEAR</td>
              <td className="px-4 py-2">2×2 bilinear blend</td>
              <td className="px-4 py-2">Smooth & balanced</td>
              <td className="px-4 py-2">General resizing & fast video pipelines</td>
            </tr>
            <tr>
              <td className="px-4 py-2 font-mono text-cyan-300">INTER_CUBIC</td>
              <td className="px-4 py-2">4×4 bicubic spline</td>
              <td className="px-4 py-2">Sharpest gradients</td>
              <td className="px-4 py-2">High-quality upscaling of photographs</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
