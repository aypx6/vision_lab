"""FastAPI backend for VisionLab image processing (OpenCV + NumPy)."""

from __future__ import annotations

import json
import os
from pathlib import Path
import time

import cv2
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles

from backend.processor import MAX_IMAGE_EDGE, ProcessingError, process_rgba_with_meta

app = FastAPI(title="VisionLab API", version="0.1.0")

default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]
env_origins = os.getenv("VISIONLAB_CORS_ORIGINS")
allow_origins = (
    [o.strip() for o in env_origins.split(",") if o.strip()] if env_origins else default_origins
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["X-Elapsed-Ms", "X-Image-Width", "X-Image-Height", "X-Meta-Json"],
)

MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB safety limit


@app.get("/api/health")
def health() -> dict[str, str]:
    """Return backend readiness and OpenCV version."""
    return {
        "status": "ready",
        "backend": "fastapi",
        "version": cv2.__version__,
    }


@app.post("/api/process")
async def process_image(
    file: UploadFile = File(...),
    payload: str = Form(...),
    input_format: str = Form("png"),
    output_format: str = Form("png"),
    width: int = Form(0),
    height: int = Form(0),
) -> Response:
    """Process an uploaded image (encoded PNG/JPEG or raw RGBA bytes) with OpenCV.

    - Use `input_format="rgba"` + `output_format="rgba"` (plus `width`, `height`) for
      zero-compression interactive slider / webcam updates.
    - Use default `png` formats for standard HTTP clients or FastAPI `/docs`.
    """
    start = time.perf_counter()

    try:
        parsed_payload = json.loads(payload)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid JSON payload: {exc}") from exc

    if not isinstance(parsed_payload, dict):
        raise HTTPException(status_code=400, detail="Payload must be a JSON object.")

    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Uploaded file exceeds 25 MB limit.")

    if input_format == "rgba":
        if width <= 0 or height <= 0:
            raise HTTPException(status_code=400, detail="width and height are required for raw RGBA input.")
        if width > MAX_IMAGE_EDGE * 4 or height > MAX_IMAGE_EDGE * 4:
            raise HTTPException(status_code=400, detail="Image dimensions exceed supported limit.")
        expected_len = width * height * 4
        if len(raw) != expected_len:
            raise HTTPException(
                status_code=400,
                detail=f"RGBA byte length mismatch: expected {expected_len}, got {len(raw)}.",
            )
        src_rgba = np.frombuffer(raw, dtype=np.uint8).reshape((height, width, 4))
    else:
        buf = np.frombuffer(raw, dtype=np.uint8)
        decoded = cv2.imdecode(buf, cv2.IMREAD_UNCHANGED)
        if decoded is None:
            raise HTTPException(status_code=400, detail="Could not decode uploaded image.")
        if decoded.ndim == 2:
            src_rgba = cv2.cvtColor(decoded, cv2.COLOR_GRAY2RGBA)
        elif decoded.shape[2] == 3:
            # cv2.imdecode returns BGR -> explicitly convert to RGBA
            src_rgba = cv2.cvtColor(decoded, cv2.COLOR_BGR2RGBA)
        elif decoded.shape[2] == 4:
            src_rgba = cv2.cvtColor(decoded, cv2.COLOR_BGRA2RGBA)
        else:
            raise HTTPException(status_code=400, detail="Unsupported image channel layout.")

    try:
        result = process_rgba_with_meta(src_rgba, parsed_payload)
    except ProcessingError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    out_rgba, meta = result
    out_h, out_w = out_rgba.shape[:2]
    elapsed_ms = (time.perf_counter() - start) * 1000.0
    headers = {
        "X-Image-Width": str(out_w),
        "X-Image-Height": str(out_h),
        "X-Elapsed-Ms": f"{elapsed_ms:.2f}",
    }
    if meta:
        headers["X-Meta-Json"] = json.dumps(meta)

    if output_format == "rgba":
        return Response(
            content=out_rgba.tobytes(),
            media_type="application/octet-stream",
            headers=headers,
        )

    out_bgra = cv2.cvtColor(out_rgba, cv2.COLOR_RGBA2BGRA)
    ok, png_buf = cv2.imencode(".png", out_bgra)
    if not ok:
        raise HTTPException(status_code=500, detail="Failed to encode PNG output.")
    return Response(
        content=png_buf.tobytes(),
        media_type="image/png",
        headers=headers,
    )


# Serve the built React SPA when dist/ is present (e.g., inside the Docker image).
DIST_DIR = Path(__file__).resolve().parent.parent / "dist"
if DIST_DIR.is_dir():
    assets_dir = DIST_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str) -> Response:
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = (DIST_DIR / full_path).resolve()
        if full_path and candidate.is_file() and DIST_DIR.resolve() in candidate.parents:
            return FileResponse(candidate)
        return FileResponse(DIST_DIR / "index.html")
