# AGENTS.md — VisionLab Repo Map

Quick orientation so edits go straight to the right file with minimal traversal.

## Architecture
- **Frontend:** Vite 8 + React 19 + TypeScript 7 (strict) + Tailwind CSS v4 + Lucide + Recharts.
- **Backend:** FastAPI + OpenCV Python (`cv2`) + NumPy in `backend/`. Vite proxies `/api` to `http://127.0.0.1:8000`.
- **Single-command dev:** `npm start` (`scripts/dev.mjs`). **Tests:** `npm run typecheck`, `npm test`, `npm run build`, `npm run test:backend`.

## Key Files
- `src/App.tsx` — Lazy root routes (`HomePage`, `TopicPage`, `UnitPage`) + `ToastHost`.
- `src/data/curriculum.ts` — Single source of truth for Units 1–5 metadata, slugs, outcomes, icons.
- `src/data/topics.ts` — 19 GeeksforGeeks-style topic tutorials (`/unit-{1..5}/topic/<slug>`).
- `src/data/topicQuizzes.ts` — 1-question interactive Quick Checks per topic.
- `src/pages/HomePage.tsx` — `/` course landing page with resume banner and mastery stats.
- `src/pages/UnitPage.tsx` — Shared lazy wrapper for Units 1–5 (`learn` / `lab` / `challenge`).
- `src/pages/TopicPage.tsx` — Tutorial article page with TOC, Quick Check, and read checkpoint.
- `src/hooks/useApi.ts` — `useBackendStatus` + `useProcessedPreview` (AbortController latest-wins).
- `src/hooks/useProgress.ts` — `localStorage` persistence (`visionlab.progress.v2`) for challenges, topics read, and last checkpoint.
- `src/hooks/useRouter.ts` — History API URL router (saves last checkpoint on navigation).
- `src/hooks/useImageSource.ts` — Samples, validated upload (≤ 1280 px), webcam lifecycle.
- `src/lib/apiClient.ts` — Multipart raw-RGBA FastAPI client (reads `X-Meta-Json` & `X-Elapsed-Ms`).
- `src/lib/color.ts` — BT.601 grayscale, OpenCV HSV (H: `0–179`), `np.clip` brightness/contrast, YCrCb equalisation.
- `src/lib/kernel.ts` — Presets, normalisation, 180° flip, `BORDER_REFLECT_101` step-through math.
- `src/lib/metrics.ts` — MAE, PSNR, diff overlay, edge F1, 256-bin histogram, IoU, greedy NMS.
- `src/lib/pythonCode.ts` — Runnable Python snippet generators (must match backend math).
- `src/lib/sampleImages.ts` — Seeded procedural scenes & challenge pairs.
- `src/units/unit{1..5}/` — `*Learn.tsx`, `*Lab.tsx`, `*Challenge.tsx` (+ `PixelInspector`, `KernelEditor`, `StepThrough`).
- `src/__tests__/visionlab.test.ts` — Consolidated Vitest suite.
- `backend/main.py` — FastAPI `/api/health`, `/api/process`, CORS, optional `dist/` SPA static serving.
- `backend/processor.py` — OpenCV/NumPy implementations for all Unit 1–5 ops.
- `backend/test_api.py` — Endpoint + `fixtures/expected.json` parity tests.

## Correctness Rules (Never Break)
- Canvas is **RGBA**; `cv2.imread`/`cv2.imdecode` return **BGR**. Convert explicitly.
- OpenCV 8-bit Hue is **`0–179`**.
- Brightness/contrast uses **`np.clip`**, never `cv2.convertScaleAbs`.
- `cv2.filter2D` computes **correlation**; flip 180° for **convolution**.
- Use **`BORDER_REFLECT_101`** everywhere for filter ops and step-through math.
- Commit and push each change individually to `origin/main` after verifying.
