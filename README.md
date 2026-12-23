# VisionLab

An interactive web app for learning computer vision by inspecting real pixel math, experimenting with **OpenCV (Python)** via a **FastAPI** backend, and solving measurable challenges. Every module has three tabs: **Learn**, **Lab**, and **Challenge**.

---

## Pages & URL Routes

| URL | Page |
| --- | --- |
| `/` | **Course Home** — Learning loop, mastery overview, module cards, outcomes & durations |
| `/unit-1/{learn\|lab\|challenge}` | **Module 1 — Image Fundamentals** |
| `/unit-2/{learn\|lab\|challenge}` | **Module 2 — Thresholding, Masking & Transforms** |
| `/unit-3/{learn\|lab\|challenge}` | **Module 3 — Filtering, Edges & Morphology** |
| `/unit-4/{learn\|lab\|challenge}` | **Module 4 — Contours, Hough & Template Matching** |
| `/unit-5/{learn\|lab\|challenge}` | **Module 5 — CNNs, Detection & IoU** |

Keyboard shortcuts: press `0` for Home, `1`–`5` to jump to any module, and `?` for the shortcut guide.

## Curriculum (Units 1–5 Complete · 13 Challenges)

| Unit | Title | Status |
| --- | --- | --- |
| 1 | **Image Fundamentals** — Pixel inspector, RGB/HSV/grayscale spaces, brightness & contrast, histogram & luminance equalisation, contrast-restoration challenge | Available |
| 2 | **Thresholding, Masking & Transforms** — Global, Otsu & adaptive thresholding, binary masks & bitwise ops (`AND`/`OR`/`NOT`/`XOR`), resize/rotate/translate/flip/affine/perspective warps, shadowed-document challenge | Available |
| 3 | **Filtering, Edges & Morphology** — 3×3 / 5×5 kernel editor with step-through math, median filter, morphology (erode/dilate/open/close/gradient), Canny & Sobel comparison, denoising & edge-matching challenges | Available |
| 4 | **Contours, Hough & Template Matching** — Contour extraction, area/perimeter/vertices table & polygon approximation, Hough Lines & Circles, `TM_CCOEFF_NORMED` heatmap & boxes, object-counting challenge | Available |
| 5 | **CNNs, Detection & IoU** — Interactive Conv → Activation → Pool feature-map visualiser, classical contour-blob detector with live NMS IoU slider, bounding-box IoU calculator & localisation challenge | Available |

### What's Inside Each Unit

**Unit 1 — Image Fundamentals**
- **Pixel inspector**: Hover, tap/click to lock, or use arrow keys (`Shift + Arrows` for ±10 px) to inspect coordinates, RGB, OpenCV 8-bit HSV (`H: 0–179`), BT.601 grayscale, and a zoomed 7×7 neighbourhood matrix.
- **Colour spaces**: View original, grayscale (`Y = 0.299R + 0.587G + 0.114B`), individual R/G/B channels, H/S/V channels, and a false-colour HSV tensor view.
- **Brightness & contrast**: Live sliders for `clip(α · I + β, 0, 255)` with before/after split comparison.
- **Histogram & equalisation**: Recharts intensity histogram with luminance-only (`YCrCb` Y-channel) equalisation for colour images.
- **Challenge**: Restore a deliberately washed-out image, scored with PSNR against the clean reference, plus a difference heatmap overlay and hint.

**Unit 3 — Filtering & Edges**
- **Kernel editor**: Editable 3×3 and 5×5 grids with Box, Gaussian, Sharpen, Emboss, and Identity presets, optional sum normalisation, correlation vs. true convolution toggle, and click-anywhere single-pixel arithmetic tracing.
- **Median filter**: Odd kernel sizes `3×3` through `15×15`.
- **Canny & Sobel**: Dual hysteresis thresholds, optional Gaussian pre-blur, Sobel gradient magnitude view, and an overlaid comparison view.
- **Challenge A**: Remove 14% salt-and-pepper noise while preserving sharp edges (PSNR vs. clean).
- **Challenge B**: Tune Canny thresholds and optional Gaussian pre-blur to match a target edge map (edge F1 with 1-pixel tolerance and TP/FP/FN overlay).

---

## Correctness Guarantees

- **RGBA vs. BGR**: Canvas pixel buffers are RGBA, while Python's `cv2.imread` / `cv2.imdecode` returns BGR. Both [backend/processor.py](backend/processor.py) and generated Python snippets convert explicitly.
- **OpenCV 8-bit Hue**: Hue spans `0–179` (half of `0–359°`); `S` and `V` span `0–255`.
- **Grayscale luminance**: Uses BT.601 weights (`Y = 0.299R + 0.587G + 0.114B`).
- **Clipping, not `convertScaleAbs`**: Brightness/contrast uses saturating `np.clip(alpha * img.astype(np.float32) + beta, 0, 255).astype(np.uint8)` so negative values clamp to `0` instead of flipping positive.
- **Correlation vs. convolution**: `cv2.filter2D` computes cross-correlation. When **Convolution** mode is selected, the kernel is rotated 180° before calling `filter2D` and in the step-through math.
- **Consistent border mode**: `BORDER_REFLECT_101` is used explicitly across the FastAPI backend, the step-through arithmetic inspector, and generated Python code.
- **Responsive pipeline**: Large uploads are downscaled to ≤ 1280 px on the long side, stale requests are aborted/dropped (latest-wins via `AbortController`), raw RGBA binary transfers avoid PNG compression overhead during slider/webcam interaction, and webcam streams stop automatically when leaving the Lab tab.

---

## Tech Stack

**Frontend**
- [Vite](https://vite.dev/) + [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) (strict)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Lucide React](https://lucide.dev/) & [Recharts](https://recharts.org/)
- [Vitest](https://vitest.dev/)

**Backend**
- [FastAPI](https://fastapi.tiangolo.com/) + [Uvicorn](https://www.uvicorn.org/)
- [OpenCV Python](https://pypi.org/project/opencv-python/) + [NumPy](https://numpy.org/)
- `python-multipart` for image/frame uploads
- `pytest` + `httpx` for API & parity tests

---

## Getting Started

### 1. Install dependencies

Frontend:
```bash
npm install
```

Backend (inside `.venv`):
```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
```

### 2. Run both servers

Start **both** FastAPI (`http://127.0.0.1:8000`) and Vite (`http://localhost:5173`, proxying `/api` → `:8000`) in a single terminal:
```bash
npm start
```
*(or `npm run dev:all` — press `Ctrl+C` to stop both cleanly.)*

You can also run them separately if preferred:
- Terminal 1: `npm run backend`
- Terminal 2: `npm run dev`

FastAPI interactive API docs are available at `http://127.0.0.1:8000/docs`.

---

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns `{ status, backend, version }` with the installed `cv2.__version__` |
| `POST` | `/api/process` | Multipart form: `file` (PNG/JPEG or raw RGBA bytes), `payload` (JSON string), optional `input_format`/`output_format` (`"png"` default or `"rgba"`), `width`, `height`. Returns processed image bytes plus `X-Image-Width`, `X-Image-Height`, and `X-Elapsed-Ms` headers. |

Environment variables:
- `VISIONLAB_CORS_ORIGINS` (backend): comma-separated allowed origins (defaults to localhost ports `5173` and `4173`).
- `VITE_API_PROXY` (Vite dev/preview): backend target for `/api` proxy (defaults to `http://127.0.0.1:8000`).
- `VITE_API_BASE_URL` (frontend build): optional explicit API origin if not served behind a proxy.

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm start` / `npm run dev:all` | Start both FastAPI and Vite together in one terminal |
| `npm run backend` | Start FastAPI only with auto-reload on `127.0.0.1:8000` |
| `npm run dev` | Start the Vite frontend server only |
| `npm run typecheck` | Run strict TypeScript checking (`tsc -b --noEmit`) |
| `npm test` | Run frontend unit tests (Vitest) |
| `npm run test:backend` | Run FastAPI endpoint & fixture parity tests (pytest) |
| `npm run build` | Type-check and build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally (with `/api` proxy) |

---

## Challenge Pass Marks

| Challenge | Metric | Untouched | Reference | Pass Mark |
| --- | --- | --- | --- | --- |
| Unit 1 — Restore contrast | PSNR vs. clean | ~15.6 dB | ~37.7 dB (approx.) / ~49.8 dB (exact) | **≥ 26.0 dB** |
| Unit 2 — Shadowed document | Exact ink F1 | Low (global fails) | Adaptive Gaussian | **≥ 0.90 (90%)** |
| Unit 3A — Salt & pepper | PSNR vs. clean | ~13.3 dB | ~27.4 dB (Median 3×3) | **≥ 24.5 dB** |
| Unit 3B — Match edge map | Edge F1 (1-px tol.) | Heavy noise FPs | 1.00 (exact target params) | **≥ 0.85 (85%)** |
| Unit 4 — Count objects | Exact contour count | ~35 (incl. specks) | 7 (filter specks via min area) | **Exact match (7)** |
| Unit 5 — Box localisation | IoU | ~0.08 | 1.00 (target match) | **≥ 0.80** |

---

## Python Parity Verification

Every Lab and Challenge view includes a collapsible **Python (OpenCV + NumPy)** panel whose code runs as pasted on `input.png`.

To regenerate fixtures and verify OpenCV Python parity via the FastAPI test suite:

```bash
node scripts/generate_fixtures.mjs
npm run test:backend
```

Checks grayscale (BT.601), `np.clip` brightness/contrast, Emboss cross-correlation, and Emboss true convolution (180° flipped) with `cv2.BORDER_REFLECT_101` against `fixtures/expected.json` (max absolute diff ≤ 1 LSB).

---

## Project Structure

```text
├── backend/
│   ├── main.py                # FastAPI app, CORS, /api/health & /api/process
│   ├── processor.py           # OpenCV + NumPy operations (Unit 1 & Unit 3)
│   ├── requirements.txt       # Python dependencies
│   └── test_api.py            # FastAPI integration & fixture parity tests
├── fixtures/                  # Generated input.png & expected.json parity fixtures
├── scripts/
│   └── generate_fixtures.mjs  # Builds deterministic parity fixtures
└── src/
    ├── data/
    │   └── curriculum.ts      # Single source of truth for modules, URLs & outcomes
    ├── pages/
    │   └── HomePage.tsx       # Educational course landing page
    ├── components/            # AppShell, ModuleLayout, SplitCompare, CodePanel, charts
    ├── hooks/                 # useRouter, useProgress, useBackendStatus, useImageSource, useProcessedPreview
    ├── lib/                   # apiClient, color, kernel, histogram, metrics, pythonCode
    ├── types/                 # Shared vision & API payload types
    ├── units/
    │   ├── unit1/             # Learn, Lab, PixelInspector, Challenge
    │   ├── unit2/             # Learn, Lab, Challenge (Thresholding, Masking, Transforms)
    │   ├── unit3/             # Learn, Lab (incl. Morphology), KernelEditor, StepThrough, Challenges A & B
    │   ├── unit4/             # Learn, Lab, Challenge (Contours, Hough, Template Matching)
    │   └── unit5/             # Learn, Lab, Challenge (CNN, Detection + NMS, IoU)
    └── __tests__/             # Vitest suites
```
