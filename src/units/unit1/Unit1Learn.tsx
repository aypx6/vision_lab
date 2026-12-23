import { FormulaBlock } from '../../components/common/FormulaBlock';
import { TopicLinksStrip } from '../../components/common/TopicLinksStrip';

export function Unit1Learn({ onOpenTopic }: { onOpenTopic: (slug: string) => void }) {
  return (
    <div className="space-y-5">
      <TopicLinksStrip unitId="unit1" onOpenTopic={onOpenTopic} />
      {/* Visual channel-order explainer banner */}
      <section className="vl-card rounded-xl border border-indigo-500/25 bg-gradient-to-br from-indigo-500/[0.08] via-surface to-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">How an Image Lives in Memory</h2>
          <span className="rounded-full border border-indigo-500/35 bg-indigo-500/15 px-2.5 py-0.5 font-mono text-[10px] text-indigo-200">
            shape = (height, width, channels)
          </span>
        </div>
        <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-ink-secondary">
          To a computer, a photograph is just a 3D grid of unsigned 8-bit numbers from{' '}
          <code className="font-mono text-ink">0</code> (dark) to{' '}
          <code className="font-mono text-ink">255</code> (bright). Watch out for the #1 beginner
          bug in computer vision: different tools store colour channels in opposite orders!
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-canvas/80 p-3">
            <div className="text-[11px] font-medium text-ink">HTML Canvas (Browser)</div>
            <div className="mt-2 flex gap-1.5 font-mono text-[11px]">
              <span className="rounded bg-red-500/20 px-2 py-0.5 text-red-300">R</span>
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-300">G</span>
              <span className="rounded bg-sky-500/20 px-2 py-0.5 text-sky-300">B</span>
              <span className="rounded bg-zinc-500/20 px-2 py-0.5 text-zinc-300">A</span>
            </div>
            <p className="mt-2 text-[11px] text-ink-muted">4 channels (includes alpha opacity)</p>
          </div>
          <div className="rounded-lg border border-border bg-canvas/80 p-3">
            <div className="text-[11px] font-medium text-ink">OpenCV Python (cv2.imread)</div>
            <div className="mt-2 flex gap-1.5 font-mono text-[11px]">
              <span className="rounded bg-sky-500/20 px-2 py-0.5 text-sky-300">B</span>
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-300">G</span>
              <span className="rounded bg-red-500/20 px-2 py-0.5 text-red-300">R</span>
            </div>
            <p className="mt-2 text-[11px] text-ink-muted">3 channels in reversed BGR order</p>
          </div>
          <div className="rounded-lg border border-border bg-canvas/80 p-3">
            <div className="text-[11px] font-medium text-ink">Grayscale / Masks</div>
            <div className="mt-2 flex gap-1.5 font-mono text-[11px]">
              <span className="rounded bg-zinc-200/15 px-2 py-0.5 text-zinc-100">Y (0–255)</span>
            </div>
            <p className="mt-2 text-[11px] text-ink-muted">2D matrix: shape = (H, W)</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <FormulaBlock
          title="Grayscale Luminance (BT.601)"
          tag="Colour"
          intuition="Human eyes have far more green-sensitive cones than red or blue ones. A naive average (R + G + B) / 3 makes greens look too dark and blues too bright, so vision libraries weight each channel by perceived brightness."
          useCase="Pre-processing before edge detection, OCR, or barcode scanning where shape matters more than colour."
          formula="Y = 0.299 · R + 0.587 · G + 0.114 · B"
          symbols={[
            { symbol: 'Y', meaning: 'Perceived grayscale intensity in [0, 255]' },
            { symbol: 'R, G, B', meaning: '8-bit red, green and blue channel values in [0, 255]' },
            { symbol: '0.587', meaning: 'Largest weight — eyes are most sensitive to green light' },
            { symbol: '0.114', meaning: 'Smallest weight — blue contributes least to brightness' },
          ]}
          takeaway="Try switching between R, G, and B in the Lab on 'Studio Shapes' — notice how the red circle disappears in B and glows bright in R!"
        />

        <FormulaBlock
          title="HSV Colour Space (OpenCV 8-bit)"
          tag="Colour"
          intuition="RGB entangles colour and lighting: a shadow drops all three channels together. HSV separates pure pigment (Hue) from purity (Saturation) and brightness (Value), making colour tracking vastly more reliable."
          useCase="Tracking a tennis ball, traffic cone, or coloured robot marker under changing daylight and shadows."
          formula="H = round(H° / 2) ∈ [0, 179],   S = round(255 · Δ / max),   V = max"
          symbols={[
            { symbol: 'H', meaning: 'Hue angle halved to fit in one byte: 0–179 (red wraps near 0 & 179)' },
            { symbol: 'S', meaning: 'Saturation (colourfulness) in [0, 255]; 0 is neutral gray' },
            { symbol: 'V', meaning: 'Value (brightness) in [0, 255]; equals max(R, G, B)' },
            { symbol: 'Δ', meaning: 'Chroma = max(R, G, B) − min(R, G, B)' },
          ]}
          note="OpenCV halves Hue from 0–359° to 0–179 because a uint8 byte can only hold 0–255."
        />

        <FormulaBlock
          title="Brightness & Contrast"
          tag="Tone"
          intuition="Contrast (α) stretches or compresses pixel spacing around zero; brightness (β) shifts every pixel lighter or darker. Out-of-range values must saturate cleanly into [0, 255] rather than wrapping around."
          useCase="Normalising under-exposed security camera footage or rescuing washed-out microscope slides."
          formula="I_out(x, y) = clip(α · I_in(x, y) + β, 0, 255)"
          symbols={[
            { symbol: 'I_in', meaning: 'Input pixel value cast to float32 before multiplying' },
            { symbol: 'α', meaning: 'Contrast gain (> 1 stretches range, < 1 compresses it)' },
            { symbol: 'β', meaning: 'Brightness offset (> 0 brightens, < 0 darkens)' },
            { symbol: 'clip', meaning: 'Saturating clamp: < 0 becomes 0, > 255 becomes 255' },
          ]}
          note="Avoid cv2.convertScaleAbs() for this formula — it takes |α·I + β|, turning negative dark pixels bright!"
        />

        <FormulaBlock
          title="Histogram Equalisation (Luminance Only)"
          tag="Histogram"
          intuition="A histogram counts how many pixels live at each brightness 0–255. If they huddle in a narrow range, contrast looks flat. Equalisation redistributes them across 0–255 using the cumulative distribution function (CDF)."
          useCase="Enhancing contrast in medical X-rays, satellite terrain imagery, and hazy outdoor photos."
          formula="Y_eq = round((CDF(Y) − CDF_min) / (N − CDF_min) · 255)"
          symbols={[
            { symbol: 'CDF(Y)', meaning: 'Cumulative count of pixels with luminance ≤ Y' },
            { symbol: 'CDF_min', meaning: 'Smallest non-zero CDF value (maps darkest used bin to 0)' },
            { symbol: 'N', meaning: 'Total pixels in the image (width × height)' },
            { symbol: 'YCrCb', meaning: 'Colour images equalise Y only; Cr & Cb preserve original hues' },
          ]}
          note="Equalising R, G, and B separately distorts colour balance. Converting to YCrCb and equalising Y keeps colours faithful."
        />

        <FormulaBlock
          title="Bit Depth & Quantisation"
          tag="Deep dive"
          intuition="Each channel uses 8 bits (2⁸ = 256 discrete levels). Multiplying by α < 1 merges nearby levels together — once information clips to 0 or 255, you cannot recover the lost texture."
          useCase="Why HDR medical monitors and RAW cameras use 12- or 16-bit images to prevent banding and clipping."
          formula="Levels = 2^b     (8-bit ⇒ 256 levels per channel, 16.7M colours)"
          symbols={[
            { symbol: 'b', meaning: 'Bits per channel (8 for standard PNG/JPEG, 16 for scientific TIFF)' },
            { symbol: 'Clipping', meaning: 'Irreversible loss when true values exceed 0 or 255' },
            { symbol: 'Banding', meaning: 'Visible stair-steps in smooth gradients after aggressive stretching' },
            { symbol: 'uint8', meaning: 'Unsigned 8-bit integer dtype used by OpenCV & Canvas' },
          ]}
        />

        <FormulaBlock
          title="Measuring Quality: MAE & PSNR"
          tag="Metrics"
          intuition="When restoring an image against a known clean original, human eyes are subjective — so vision engineers measure average pixel error (MAE) or Peak Signal-to-Noise Ratio (PSNR) on a logarithmic decibel (dB) scale."
          useCase="Evaluating image denoising, super-resolution, compression (JPEG/WebP), and Unit 1 & 3 challenges."
          formula="PSNR = 10 · log10( 255² / MSE )    [dB]"
          symbols={[
            { symbol: 'MSE', meaning: 'Mean Squared Error averaged across width × height × 3 channels' },
            { symbol: '20 dB', meaning: 'Noticeably noisy or washed-out image' },
            { symbol: '30+ dB', meaning: 'Visually clean restoration for most everyday photos' },
            { symbol: '∞ dB', meaning: 'Exact bit-for-bit match (MSE = 0)' },
          ]}
        />
      </div>
    </div>
  );
}
