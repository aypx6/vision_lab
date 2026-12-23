import { FormulaBlock } from '../../components/common/FormulaBlock';
import { TopicLinksStrip } from '../../components/common/TopicLinksStrip';

export function Unit3Learn({ onOpenTopic }: { onOpenTopic: (slug: string) => void }) {
  return (
    <div className="space-y-5">
      <TopicLinksStrip unitId="unit3" onOpenTopic={onOpenTopic} />
      <section className="vl-card rounded-xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.08] via-surface to-surface p-5 text-xs text-ink-secondary">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">Correlation vs. True Convolution</h2>
          <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] text-emerald-200">
            BORDER_REFLECT_101
          </span>
        </div>
        <p className="mt-1.5 leading-relaxed">
          OpenCV&apos;s <code className="font-mono text-zinc-200">cv2.filter2D</code> computes{' '}
          <strong className="text-ink">cross-correlation</strong> — it slides the kernel directly
          without flipping. Mathematical <strong className="text-ink">convolution</strong> flips the
          kernel 180° first. Symmetric kernels (Box, Gaussian) behave identically either way, but
          asymmetric kernels (Emboss, directional gradients) reverse orientation!
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <FormulaBlock
          title="2D Cross-Correlation (filter2D)"
          tag="Linear"
          intuition="Slide a small weight grid over every pixel. Multiply each overlapping neighbour by its weight, sum them up, and clamp into [0, 255]. Different weights blur, sharpen, or accentuate directional edges."
          useCase="Suppressing sensor grain, sharpening medical imagery, or extracting texture features."
          formula="(I ★ K)(x, y) = Σ_j Σ_i I(x + i, y + j) · K(i, j)"
          symbols={[
            { symbol: 'I(x, y)', meaning: 'Input intensity (reflected with BORDER_REFLECT_101)' },
            { symbol: 'K(i, j)', meaning: 'Kernel weight at offset (i, j) from center' },
            { symbol: '★', meaning: 'Cross-correlation (used by cv2.filter2D)' },
            { symbol: '∗', meaning: 'Convolution flips K: I ★ rot180(K)' },
          ]}
          takeaway="Try Emboss in the Lab and toggle Correlation vs Convolution to see shadows invert instantly."
        />

        <FormulaBlock
          title="Median Filter (Non-linear)"
          tag="Impulse Noise"
          intuition="Instead of averaging neighbours, collect all pixels inside a k×k window, sort them, and pick the middle value. Extreme outliers (0 or 255 salt-and-pepper specks) sit at the ends and get discarded."
          useCase="Cleaning dead-pixel defects and radio static without softening sharp object edges."
          formula="I_out(x, y) = median({ I(x + i, y + j) : |i|, |j| ≤ r })"
          symbols={[
            { symbol: 'ksize', meaning: 'Odd window width/height (e.g., 3, 5, 7)' },
            { symbol: 'r', meaning: 'Window radius = (ksize − 1) / 2' },
            { symbol: 'median', meaning: 'Middle value after sorting the k² intensities' },
            { symbol: 'Non-linear', meaning: 'Cannot be expressed as a single kernel matrix' },
          ]}
        />

        <FormulaBlock
          title="Sobel Gradient Magnitude"
          tag="Derivative"
          intuition="Edges occur where brightness jumps sharply. Sobel estimates horizontal (G_x) and vertical (G_y) derivatives using smoothed difference kernels, then combines them into overall edge strength."
          useCase="Structural boundary detection for factory part alignment and lane-tracking systems."
          formula="G = √(G_x² + G_y²),    θ = atan2(G_y, G_x)"
          symbols={[
            { symbol: 'G_x', meaning: 'Horizontal derivative (highlights vertical edges)' },
            { symbol: 'G_y', meaning: 'Vertical derivative (highlights horizontal edges)' },
            { symbol: 'G', meaning: 'Total gradient magnitude (edge strength)' },
            { symbol: 'θ', meaning: 'Gradient angle perpendicular to the edge' },
          ]}
        />

        <FormulaBlock
          title="Canny Edge Detection"
          tag="Multi-stage"
          intuition="Canny produces clean, 1-pixel-wide binary edges via four stages: Gaussian blur (remove grain), Sobel gradient, non-maximum suppression (thin ridges), and double-threshold hysteresis."
          useCase="Contour extraction, document corner finding, and robotics obstacle outlines."
          formula="Strong: G ≥ T_high    Weak: T_low ≤ G < T_high (kept if linked)"
          symbols={[
            { symbol: 'T_low', meaning: 'Lower hysteresis threshold — keeps weak connected edges' },
            { symbol: 'T_high', meaning: 'Upper threshold — always accepted as strong edges' },
            { symbol: 'Pre-blur', meaning: 'Suppresses grain so noise doesn’t trigger false edges' },
            { symbol: 'Ratio', meaning: 'Classic starting ratio: T_high ≈ 2× to 3× T_low' },
          ]}
        />

        <FormulaBlock
          title="Morphology (Erode, Dilate, Open, Close)"
          tag="Shape"
          intuition="Morphology reshapes bright regions using a structuring element (rect, ellipse, or cross). Erosion shrinks shapes and wipes tiny specks; dilation grows shapes and bridges narrow cracks."
          useCase="Post-processing binary masks before counting cells, reading license plates, or finding contours."
          formula="Open = dilate(erode(I))    Close = erode(dilate(I))    Grad = dilate(I) − erode(I)"
          symbols={[
            { symbol: 'SE', meaning: 'Structuring element shape & odd size (ksize × ksize)' },
            { symbol: 'Open', meaning: 'Eliminates small bright noise specks outside objects' },
            { symbol: 'Close', meaning: 'Fills small dark pinholes inside objects' },
            { symbol: 'Gradient', meaning: 'Extracts hollow outlines around bright blobs' },
          ]}
        />
      </div>

      {/* Decision guide table */}
      <div className="vl-card overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-elevated text-[11px] text-ink-muted">
            <tr>
              <th className="px-4 py-2.5">Problem</th>
              <th className="px-4 py-2.5">Best Filter</th>
              <th className="px-4 py-2.5">Why</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-ink-secondary">
            <tr>
              <td className="px-4 py-2 text-ink">Smooth Gaussian sensor grain</td>
              <td className="px-4 py-2 font-mono text-emerald-300">Gaussian Blur</td>
              <td className="px-4 py-2">Reduces zero-mean noise while keeping natural soft transitions</td>
            </tr>
            <tr>
              <td className="px-4 py-2 text-ink">Black & white dead pixels (salt & pepper)</td>
              <td className="px-4 py-2 font-mono text-emerald-300">Median Blur</td>
              <td className="px-4 py-2">Ignores extreme outliers and preserves sharp geometric edges</td>
            </tr>
            <tr>
              <td className="px-4 py-2 text-ink">Crisp 1-px object outlines</td>
              <td className="px-4 py-2 font-mono text-emerald-300">Gaussian → Canny</td>
              <td className="px-4 py-2">Non-max suppression thins ridges; hysteresis links faint segments</td>
            </tr>
            <tr>
              <td className="px-4 py-2 text-ink">Pinholes or stray dots in a binary mask</td>
              <td className="px-4 py-2 font-mono text-emerald-300">Open / Close</td>
              <td className="px-4 py-2">Cleans topology cleanly without changing main object size</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
