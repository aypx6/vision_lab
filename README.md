# VisionLab

An interactive, multi-page educational web app for learning computer vision by inspecting real pixel math, experimenting with **OpenCV (Python)** via a **FastAPI** backend, reading structured topic tutorials, and solving measurable challenges.

---

## Project Flowchart

```mermaid
flowchart TD
    Start(["Open VisionLab (/)"]) --> Home["Course Home Page<br/>Resume Banner & Mastery Stats"]

    Home -->|"Pick Module (1-5) or Resume"| Unit["Unit Module Page<br/>(/unit-1 to /unit-5)"]

    Unit --> Learn["1. Learn Tab<br/>Formulas, Intuition & Visuals"]
    Unit --> Lab["2. Lab Tab<br/>Live Controls & Python Code"]
    Unit --> Challenge["3. Challenge Tab<br/>Graded Tasks (13 Total)"]

    Learn -->|"Open Topic Card"| Topic["Topic Tutorial Page<br/>(/unit-X/topic/slug)<br/>Steps, Table, Code & Quick Check"]
    Topic -->|"Mark Checkpoint Complete"| Progress[("localStorage<br/>visionlab.progress.v2<br/>32 Checkpoints + Last Location")]
    Topic -->|"Try Live"| Lab

    Learn -->|"Next Step"| Lab
    Lab -->|"Next Step"| Challenge
    Challenge -->|"Score >= Pass Mark"| Progress
    Progress -.->|"Updates Mastery & Resume"| Home

    subgraph Processing["Live Image Processing Pipeline"]
        direction LR
        Input["Image Source<br/>Sample / Upload / Webcam<br/>(RGBA, max 1280 px)"] --> Client["apiClient.ts<br/>AbortController<br/>(Drops Stale Frames)"]
        Client -->|"POST /api/process<br/>(raw RGBA + JSON)"| API["FastAPI Backend<br/>backend/main.py"]
        API --> CV["OpenCV + NumPy<br/>backend/processor.py<br/>(BORDER_REFLECT_101)"]
        CV -->|"RGBA + X-Elapsed-Ms<br/>+ X-Meta-Json"| Preview["SplitCompare View<br/>Split / Side-by-side / Export PNG"]
    end

    Lab --> Input
    Challenge --> Input
    Preview -->|"Live Output & Telemetry"| Lab
    Preview -->|"PSNR / Edge F1 / Count / IoU"| Challenge
```

---

## Pages & URL Routes

| URL | Page |
| --- | --- |
| `/` | **Course Home** — Learning loop, saved checkpoint resume banner, `X / 32` mastery stats, module cards |
| `/unit-1/{learn\|lab\|challenge}` | **Module 1 — Image Fundamentals** |
| `/unit-2/{learn\|lab\|challenge}` | **Module 2 — Thresholding, Masking & Transforms** |
| `/unit-3/{learn\|lab\|challenge}` | **Module 3 — Filtering, Edges & Morphology** |
| `/unit-4/{learn\|lab\|challenge}` | **Module 4 — Contours, Hough & Template Matching** |
| `/unit-5/{learn\|lab\|challenge}` | **Module 5 — CNNs, Detection & IoU** |
| `/unit-{1–5}/topic/<slug>` | **Dedicated Topic Tutorials** (19 GeeksforGeeks-style articles with TOC, formulas, step-by-step walkthroughs, parameter tables, copyable Python, pros/pitfalls, and interactive Quick Checks) |

Keyboard shortcuts: press `0` for Home, `1`–`5` to jump to any module, `←`/`→` for the split slider, `Shift + Arrows` to nudge the pixel inspector by 10 px, and `?` for the shortcut modal.

---

## Curriculum (Units 1–5 Complete · 32 Checkpoints)

- **19 Topic Tutorials** with **Mark as Read** checkpoints, per-topic **Quick Check** quizzes, and green completion badges in both the Learn strip and sticky sidebar.
- **13 Practical Challenges** with calibrated pass marks, error/F1 overlays, hints, saved best scores, and toast celebrations.
- **Persistent Checkpoint & Resume**: progress and last visited location auto-save to `localStorage` (`visionlab.progress.v2`) with one-click **Resume** from both the Home page and sidebar.

### Key Interactive Features
- **Comparison view modes**: switch between `Split`, `Side-by-side`, and `Output only` views, plus one-click **Export PNG** (`visionlab-output.png`).
- **Drag-and-drop image upload**: drop any PNG/JPEG/WebP/BMP/GIF directly onto a Lab preview canvas (auto-downscaled to ≤ 1280 px on the long side).
- **Live Python code panel**: collapsible snippets that stay synced with controls (including exact CNN filter matrices) and run as pasted on `input.png`.
- **Unit 3 Kernel Editor**: heat-tinted positive/negative weight cells, one-click preset reset, correlation vs 180°-flipped convolution toggle, and single-pixel `BORDER_REFLECT_101` step-through.
- **Unit 4 Template Matching**: interactive drag-to-crop `TemplateCropPicker` (synced with sliders), heatmap & detection box views.
- **Unit 5 IoU Canvas**: drag the prediction box and its bottom-right corner handle directly on the SVG canvas with live intersection shading.
- **Collapsible desktop sidebar** and responsive mobile drawer/tabs.

---

## Correctness Guarantees

- **RGBA vs. BGR**: Canvas pixel buffers are RGBA; Python `cv2.imread`/`cv2.imdecode` return BGR. Both [backend/processor.py](backend/processor.py) and generated Python snippets convert explicitly.
- **OpenCV 8-bit Hue**: Hue spans `0–179` (half of `0–359°`); `S` and `V` span `0–255`.
- **Grayscale luminance**: BT.601 weights (`Y = 0.299R + 0.587G + 0.114B`).
- **Clipping, not `convertScaleAbs`**: Brightness/contrast uses saturating `np.clip(alpha * img.astype(np.float32) + beta, 0, 255).astype(np.uint8)` so negative values clamp to `0`.
- **Correlation vs. convolution**: `cv2.filter2D` computes cross-correlation; **Convolution** mode rotates the kernel 180° beforehand.
- **Consistent border mode**: `cv2.BORDER_REFLECT_101` is used explicitly across backend, step-through inspector, and Python snippets.

---

## Tech Stack

- **Frontend**: Vite 8, React 19, TypeScript 7 (strict), Tailwind CSS v4, Lucide React, Recharts, Vitest
- **Backend**: FastAPI, Uvicorn, `python-multipart`, OpenCV Python (`cv2`), NumPy, pytest, HTTPX

---

## Getting Started

### Local development

```bash
npm install
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
```

Start **both** FastAPI (`http://127.0.0.1:8000`) and Vite (`http://localhost:5173`, proxying `/api` → `:8000`) in one terminal:

```bash
npm start
```

*(or `npm run dev:all`, or separately via `npm run backend` and `npm run dev`.)*

FastAPI interactive docs: `http://127.0.0.1:8000/docs`.

### Docker (single container)

```bash
docker build -t visionlab .
docker run -p 8000:8000 visionlab
```

Open `http://localhost:8000` — FastAPI serves both `/api/*` and the built React SPA from `dist/`.

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm start` / `npm run dev:all` | Start FastAPI + Vite together in one terminal |
| `npm run backend` | Start FastAPI only with auto-reload on `127.0.0.1:8000` |
| `npm run dev` | Start Vite frontend server only |
| `npm run typecheck` | Strict TypeScript check (`tsc -b --noEmit`) |
| `npm test` | Run consolidated Vitest suite (`src/__tests__/visionlab.test.ts`) |
| `npm run test:backend` | Run FastAPI endpoint & parity tests (`backend/test_api.py`) |
| `npm run build` | Type-check and build code-split production bundle into `dist/` |
| `npm run preview` | Preview production build locally (with `/api` proxy) |

---

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns `{ status, backend, version }` with installed `cv2.__version__` |
| `POST` | `/api/process` | Multipart form: `file` (PNG/JPEG or raw RGBA bytes), `payload` (JSON), optional `input_format`/`output_format` (`"png"` or `"rgba"`), `width`, `height`. Returns processed image bytes + `X-Image-Width`, `X-Image-Height`, `X-Elapsed-Ms`, and optional `X-Meta-Json` headers. |

Environment variables: `VISIONLAB_CORS_ORIGINS` (backend CORS list), `VITE_API_PROXY` (Vite dev/preview proxy target), `VITE_API_BASE_URL` (optional explicit API origin for split deployments).

---

## Challenge Pass Marks

| Challenge | Metric | Untouched | Reference | Pass Mark |
| --- | --- | --- | --- | --- |
| Unit 1A — Washed out | PSNR vs. clean | ~15.6 dB | ~37.7–49.8 dB | **≥ 26.0 dB** |
| Unit 1B — Night shot | PSNR vs. clean | Darkened | Lifted α/β | **≥ 26.0 dB** |
| Unit 1C — Over-exposed glare | PSNR vs. clean | Washed bright | High α, deep −β | **≥ 24.0 dB** |
| Unit 2A — Shadowed document | Exact ink F1 | Global fails | Adaptive Gaussian | **≥ 0.90 (90%)** |
| Unit 2B — ROI mask calibration | Mask IoU | Misaligned | Centered circle | **≥ 0.82** |
| Unit 3A — Salt & pepper | PSNR vs. clean | ~13.3 dB | ~27.4 dB (Median 3×3) | **≥ 24.5 dB** |
| Unit 3B — Match edge map | Edge F1 (1-px tol.) | Heavy noise FPs | 1.00 | **≥ 0.85 (85%)** |
| Unit 3C — Mystery kernel | PSNR vs. target | Identity | Emboss (Convolution) | **≥ 30.0 dB** |
| Unit 4A — Lab bench count | Exact contours | ~35 (incl. specks) | 7 | **Exact (7)** |
| Unit 4B — Crowded tray count | Exact contours | Noise + debris | 10 | **Exact (10)** |
| Unit 5 Stages 1–3 — Box IoU | IoU | Misaligned | Tight match | **≥ 0.80 / 0.80 / 0.88** |

---

## Python Parity Verification

```bash
node scripts/generate_fixtures.mjs
npm run test:backend
```

Verifies BT.601 grayscale, `np.clip` brightness/contrast, Emboss correlation, and Emboss true convolution (180° flipped) with `cv2.BORDER_REFLECT_101` against `fixtures/expected.json` (max abs diff ≤ 1 LSB).

---

## Project Structure

```text
├── .github/workflows/ci.yml   # Automated CI (typecheck, Vitest, build, pytest)
├── Dockerfile                 # Multi-stage build serving dist/ via FastAPI
├── AGENTS.md                  # Compact repo map for fast navigation
├── backend/
│   ├── main.py                # FastAPI app, CORS, /api/*, optional SPA static fallback
│   ├── processor.py           # OpenCV + NumPy operations (Units 1–5)
│   ├── requirements.txt       # Python dependencies
│   └── test_api.py            # API & fixture parity tests
├── fixtures/                  # Deterministic input.png & expected.json parity fixtures
├── scripts/
│   ├── dev.mjs                # Single-command FastAPI + Vite launcher
│   └── generate_fixtures.mjs  # Builds deterministic parity fixtures
└── src/
    ├── App.tsx                # Top-level lazy routes, AppShell & ToastHost
    ├── data/                  # curriculum.ts, topics.ts (incl. Quick Check quizzes)
    ├── pages/                 # HomePage.tsx, UnitPage.tsx, TopicPage.tsx
    ├── components/            # AppShell, ModuleLayout, SplitCompare, CodePanel, Toast, HistogramChart
    ├── hooks/                 # useApi, useImageSource, useProgress, useRouter
    ├── lib/                   # apiClient, color, kernel, metrics (incl. histogram/IoU/NMS), pythonCode, sampleImages, imageUtils
    ├── types/vision.ts        # Shared vision & API payload types
    ├── units/unit{1..5}/      # Learn, Lab, Challenge (+ PixelInspector, KernelEditor, StepThrough)
    └── __tests__/             # Consolidated visionlab.test.ts
```
