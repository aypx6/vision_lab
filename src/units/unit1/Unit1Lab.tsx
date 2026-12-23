import { useMemo, useState } from 'react';
import { BarChart3, Crosshair, Palette, SunMedium } from 'lucide-react';
import type { ImageSourceState } from '../../hooks/useImageSource';
import { useProcessedPreview } from '../../hooks/useProcessedPreview';
import { computeHistogram } from '../../lib/histogram';
import { isGrayscaleImage } from '../../lib/color';
import {
  pythonBrightnessContrast,
  pythonColorSpace,
  pythonHistogram,
} from '../../lib/pythonCode';
import type { ApiOpPayload, ColorViewMode, Unit1LabTool } from '../../types/vision';
import { ImageSourceBar } from '../../components/common/ImageSourceBar';
import { SplitCompare } from '../../components/common/SplitCompare';
import { ControlSlider } from '../../components/common/ControlSlider';
import { CodePanel } from '../../components/common/CodePanel';
import { HistogramChart } from '../../components/charts/HistogramChart';
import { PixelInspector } from './PixelInspector';

interface Unit1LabProps {
  source: ImageSourceState;
}

const TOOLS: {
  id: Unit1LabTool;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'inspector', label: 'Pixel Inspector', icon: Crosshair },
  { id: 'colorspace', label: 'Colour Spaces', icon: Palette },
  { id: 'brightness', label: 'Brightness & Contrast', icon: SunMedium },
  { id: 'histogram', label: 'Histogram', icon: BarChart3 },
];

const COLOR_MODES: { id: ColorViewMode; label: string; group: string }[] = [
  { id: 'original', label: 'Original', group: 'Base' },
  { id: 'grayscale', label: 'Grayscale (Y)', group: 'Base' },
  { id: 'r', label: 'R channel', group: 'RGB' },
  { id: 'g', label: 'G channel', group: 'RGB' },
  { id: 'b', label: 'B channel', group: 'RGB' },
  { id: 'h', label: 'H (0–179)', group: 'HSV' },
  { id: 's', label: 'S (0–255)', group: 'HSV' },
  { id: 'v', label: 'V (0–255)', group: 'HSV' },
  { id: 'hsv_false', label: 'HSV tensor', group: 'HSV' },
];

export function Unit1Lab({ source }: Unit1LabProps) {
  const [tool, setTool] = useState<Unit1LabTool>('inspector');
  const [colorView, setColorView] = useState<ColorViewMode>('grayscale');
  const [alpha, setAlpha] = useState(1.0);
  const [beta, setBeta] = useState(0);
  const [equalize, setEqualize] = useState(true);

  const [px, setPx] = useState({ x: 160, y: 120 });
  const [locked, setLocked] = useState(false);

  const colorInput = useMemo(() => !isGrayscaleImage(source.image), [source.image]);

  const apiPayload = useMemo<ApiOpPayload | null>(() => {
    if (tool === 'inspector') return null;
    if (tool === 'colorspace') return { op: 'unit1_colorspace', mode: colorView };
    if (tool === 'brightness') return { op: 'unit1_brightness', alpha, beta };
    return { op: 'unit1_histogram', equalize, colorInput };
  }, [tool, colorView, alpha, beta, equalize, colorInput]);

  const depsKey = `${tool}:${colorView}:${alpha}:${beta}:${equalize}:${colorInput}`;
  const preview = useProcessedPreview(source.image, apiPayload, depsKey);

  const activeAfter = tool === 'inspector' ? null : preview.output;
  const histogramTarget = useMemo(() => {
    if (tool === 'histogram' && equalize && preview.output) return preview.output;
    if (tool === 'brightness' && preview.output) return preview.output;
    return source.image;
  }, [tool, equalize, preview.output, source.image]);

  const histogramData = useMemo(() => computeHistogram(histogramTarget), [histogramTarget]);

  const pythonCode = useMemo(() => {
    if (tool === 'inspector') {
      return `import cv2

img = cv2.imread("input.png")  # BGR order!
x, y = ${Math.min(px.x, source.image.width - 1)}, ${Math.min(px.y, source.image.height - 1)}
b, g, r = img[y, x]
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
h, s, v = hsv[y, x]  # OpenCV 8-bit Hue is 0..179
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
print(f"RGB=({r},{g},{b})  HSV=({h},{s},{v})  Y={gray[y, x]}")
`;
    }
    if (tool === 'colorspace') return pythonColorSpace(colorView);
    if (tool === 'brightness') return pythonBrightnessContrast(alpha, beta);
    return pythonHistogram(equalize, colorInput);
  }, [tool, colorView, alpha, beta, equalize, colorInput, px, source.image.width, source.image.height]);

  const afterLabel =
    tool === 'colorspace'
      ? COLOR_MODES.find((m) => m.id === colorView)?.label ?? colorView
      : tool === 'brightness'
        ? `α=${alpha.toFixed(2)}, β=${beta}`
        : equalize
          ? colorInput
            ? 'YCrCb Y-Equalised'
            : 'Equalised'
          : 'Original';

  return (
    <div className="space-y-4">
      <ImageSourceBar source={source} elapsedMs={preview.elapsedMs} processing={preview.processing} />

      {/* Tool switcher */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Unit 1 lab tools">
        {TOOLS.map((t) => {
          const Icon = t.icon;
          const active = tool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTool(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-accent/50 bg-accent-soft text-ink'
                  : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Main split workspace: stacks cleanly on mobile */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-3">
          <SplitCompare
            before={source.image}
            after={activeAfter}
            beforeLabel="Input"
            afterLabel={afterLabel}
            onFileDrop={(f) => void source.uploadFile(f)}
            highlightPixel={tool === 'inspector' ? px : null}
            onPixelHover={
              tool === 'inspector'
                ? (nx, ny, isClick) => {
                    if (isClick) {
                      setPx({ x: nx, y: ny });
                      setLocked(true);
                    } else if (!locked) {
                      setPx({ x: nx, y: ny });
                    }
                  }
                : undefined
            }
          />
          {preview.error && (
            <div role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-red-200">
              {preview.error}
            </div>
          )}
        </div>

        {/* Right controls panel */}
        <div className="space-y-4">
          {tool === 'inspector' && (
            <PixelInspector
              image={source.image}
              x={px.x}
              y={px.y}
              locked={locked}
              onToggleLock={() => setLocked((l) => !l)}
              onMove={(nx, ny) => {
                setPx({ x: nx, y: ny });
                setLocked(true);
              }}
            />
          )}

          {tool === 'colorspace' && (
            <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
              <div>
                <h3 className="text-xs font-semibold text-ink">Channel / Space</h3>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  OpenCV 8-bit Hue spans <code className="font-mono text-zinc-300">0–179</code>.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 xl:grid-cols-2">
                {COLOR_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setColorView(m.id)}
                    className={`rounded-md border px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                      colorView === m.id
                        ? 'border-accent/60 bg-accent-soft text-ink'
                        : 'border-border bg-elevated text-ink-secondary hover:text-ink'
                    }`}
                  >
                    <div className="text-[10px] text-ink-muted">{m.group}</div>
                    <div>{m.label}</div>
                  </button>
                ))}
              </div>
              {colorView === 'h' && (
                <p className="rounded-lg border border-border bg-elevated px-3 py-2 text-[11px] text-ink-secondary">
                  Hue values are scaled <code className="font-mono">0–179 → 0–255</code> for
                  grayscale display so red sits at both the dark (0) and bright (255) ends.
                </p>
              )}
            </div>
          )}

          {tool === 'brightness' && (
            <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-ink">Linear Gain & Bias</h3>
                <button
                  type="button"
                  onClick={() => {
                    setAlpha(1);
                    setBeta(0);
                  }}
                  className="text-[11px] font-medium text-accent hover:text-accent-hover"
                >
                  Reset
                </button>
              </div>
              <ControlSlider
                label="Contrast (α)"
                value={alpha}
                min={0.2}
                max={3.0}
                step={0.05}
                formatValue={(v) => v.toFixed(2)}
                onChange={setAlpha}
                description="Multiplies each pixel value before adding β."
              />
              <ControlSlider
                label="Brightness (β)"
                value={beta}
                min={-120}
                max={120}
                step={1}
                onChange={setBeta}
                description="Uses saturating np.clip (never abs)."
              />
              <div className="rounded-lg border border-border bg-elevated px-3 py-2 font-mono text-[11px] text-indigo-200">
                out = clip({alpha.toFixed(2)} · I + ({beta}), 0, 255)
              </div>
            </div>
          )}

          {tool === 'histogram' && (
            <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-ink">Histogram Equalisation</h3>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    {colorInput
                      ? 'Colour input detected: equalising luminance (Y) only.'
                      : 'Grayscale input: equalising intensity channel.'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={equalize}
                  onClick={() => setEqualize((v) => !v)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                    equalize
                      ? 'border-accent bg-accent'
                      : 'border-border-strong bg-elevated'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                      equalize ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-[11px] leading-relaxed text-ink-secondary">
                Toggle equalisation and watch the white luminance curve spread across the full
                0–255 range without distorting hues.
              </p>
            </div>
          )}

          {/* Always-live histogram readout for Brightness & Histogram tools */}
          {(tool === 'brightness' || tool === 'histogram') && (
            <HistogramChart
              data={histogramData}
              showRgb={colorInput}
              title={
                tool === 'histogram' && equalize
                  ? 'After equalisation (Y + RGB)'
                  : 'Output histogram (0–255)'
              }
            />
          )}
        </div>
      </div>

      <CodePanel code={pythonCode} />
    </div>
  );
}
