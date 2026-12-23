"""Integration & parity tests for the VisionLab FastAPI backend."""

from __future__ import annotations

import json
from pathlib import Path

import cv2
import numpy as np
from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)
FIXTURES = Path(__file__).resolve().parent.parent / "fixtures"


def _make_sample_rgba(w: int = 16, h: int = 12) -> np.ndarray:
    arr = np.zeros((h, w, 4), dtype=np.uint8)
    for y in range(h):
        for x in range(w):
            arr[y, x] = [x * 16 % 256, y * 20 % 256, (x + y) * 10 % 256, 255]
    return arr


def test_health() -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ready"
    assert body["backend"] == "fastapi"
    assert body["version"] == cv2.__version__


def test_rgba_roundtrip_and_headers() -> None:
    src = _make_sample_rgba()
    h, w = src.shape[:2]
    res = client.post(
        "/api/process",
        files={"file": ("frame.rgba", src.tobytes(), "application/octet-stream")},
        data={
            "payload": json.dumps({"op": "unit1_colorspace", "mode": "original"}),
            "input_format": "rgba",
            "output_format": "rgba",
            "width": str(w),
            "height": str(h),
        },
    )
    assert res.status_code == 200
    assert res.headers["x-image-width"] == str(w)
    assert res.headers["x-image-height"] == str(h)
    assert float(res.headers["x-elapsed-ms"]) >= 0
    out = np.frombuffer(res.content, dtype=np.uint8).reshape((h, w, 4))
    assert np.array_equal(out, src)


def test_parity_with_browser_fixtures() -> None:
    expected = json.loads((FIXTURES / "expected.json").read_text())
    png_bytes = (FIXTURES / "input.png").read_bytes()
    w, h = expected["width"], expected["height"]

    # 1. Grayscale BT.601
    res_gray = client.post(
        "/api/process",
        files={"file": ("input.png", png_bytes, "image/png")},
        data={
            "payload": json.dumps({"op": "unit1_colorspace", "mode": "grayscale"}),
            "output_format": "rgba",
        },
    )
    assert res_gray.status_code == 200
    gray_rgba = np.frombuffer(res_gray.content, dtype=np.uint8).reshape((h, w, 4))
    diff_gray = np.max(np.abs(gray_rgba[:, :, 0].astype(int).ravel() - np.array(expected["gray"])))
    assert diff_gray <= 1

    # 2. Brightness & contrast (np.clip, NOT convertScaleAbs)
    res_bc = client.post(
        "/api/process",
        files={"file": ("input.png", png_bytes, "image/png")},
        data={
            "payload": json.dumps(
                {"op": "unit1_brightness", "alpha": expected["alpha"], "beta": expected["beta"]}
            ),
            "output_format": "rgba",
        },
    )
    assert res_bc.status_code == 200
    bc_rgba = np.frombuffer(res_bc.content, dtype=np.uint8).reshape((h, w, 4))
    diff_bc = np.max(
        np.abs(bc_rgba[:, :, :3].astype(int).ravel() - np.array(expected["brightnessContrast"]))
    )
    assert diff_bc <= 1

    # 3. Emboss correlation
    res_corr = client.post(
        "/api/process",
        files={"file": ("input.png", png_bytes, "image/png")},
        data={
            "payload": json.dumps({"op": "unit3_kernel", "size": 3, "kernel": expected["kernel"]}),
            "output_format": "rgba",
        },
    )
    assert res_corr.status_code == 200
    corr_rgba = np.frombuffer(res_corr.content, dtype=np.uint8).reshape((h, w, 4))
    diff_corr = np.max(
        np.abs(corr_rgba[:, :, :3].astype(int).ravel() - np.array(expected["embossCorrelation"]))
    )
    assert diff_corr <= 1

    # 4. Emboss true convolution (180° flipped)
    flipped = list(reversed(expected["kernel"]))
    res_conv = client.post(
        "/api/process",
        files={"file": ("input.png", png_bytes, "image/png")},
        data={
            "payload": json.dumps({"op": "unit3_kernel", "size": 3, "kernel": flipped}),
            "output_format": "rgba",
        },
    )
    assert res_conv.status_code == 200
    conv_rgba = np.frombuffer(res_conv.content, dtype=np.uint8).reshape((h, w, 4))
    diff_conv = np.max(
        np.abs(conv_rgba[:, :, :3].astype(int).ravel() - np.array(expected["embossConvolution"]))
    )
    assert diff_conv <= 1


def test_all_unit_operations_and_errors() -> None:
    png_bytes = (FIXTURES / "input.png").read_bytes()

    for payload in [
        {"op": "unit1_colorspace", "mode": "hsv_false"},
        {"op": "unit1_colorspace", "mode": "h"},
        {"op": "unit1_colorspace", "mode": "r"},
        {"op": "unit1_histogram", "equalize": True, "colorInput": True},
        {"op": "unit1_histogram", "equalize": True, "colorInput": False},
        {"op": "unit3_median", "ksize": 5},
        {"op": "unit3_canny_raw", "lowThreshold": 50, "highThreshold": 150, "preBlur": True, "blurKsize": 5},
        {"op": "unit3_edges", "view": "sobel", "sobelKsize": 3, "preBlur": False},
        {"op": "unit3_edges", "view": "compare", "lowThreshold": 50, "highThreshold": 150, "sobelKsize": 3, "preBlur": True, "blurKsize": 3},
    ]:
        res = client.post(
            "/api/process",
            files={"file": ("input.png", png_bytes, "image/png")},
            data={"payload": json.dumps(payload), "output_format": "png"},
        )
        assert res.status_code == 200, f"Failed for {payload}: {res.text}"
        assert res.headers["content-type"] == "image/png"

    # Negative clipping check (must be 0, NOT abs(-30)=30)
    dark = np.full((2, 2, 4), [20, 20, 20, 255], dtype=np.uint8)
    res_clip = client.post(
        "/api/process",
        files={"file": ("d.rgba", dark.tobytes(), "application/octet-stream")},
        data={
            "payload": json.dumps({"op": "unit1_brightness", "alpha": 1.0, "beta": -50}),
            "input_format": "rgba",
            "output_format": "rgba",
            "width": "2",
            "height": "2",
        },
    )
    assert res_clip.status_code == 200
    assert np.all(np.frombuffer(res_clip.content, dtype=np.uint8).reshape((2, 2, 4))[:, :, :3] == 0)

    # Invalid payload
    bad = client.post(
        "/api/process",
        files={"file": ("input.png", png_bytes, "image/png")},
        data={"payload": "{not json"},
    )
    assert bad.status_code == 400


def test_units_2_3morph_4_5_endpoints() -> None:
    # Build synthetic 160x120 scene with two bright shapes on dark background
    img = np.full((120, 160, 4), [18, 20, 26, 255], dtype=np.uint8)
    cv2.circle(img, (48, 60), 22, (235, 235, 240, 255), -1)
    cv2.rectangle(img, (96, 36), (138, 84), (225, 225, 230, 255), -1)
    raw = img.tobytes()

    def call(payload: dict) -> tuple[np.ndarray, dict | None]:
        res = client.post(
            "/api/process",
            files={"file": ("scene.rgba", raw, "application/octet-stream")},
            data={
                "payload": json.dumps(payload),
                "input_format": "rgba",
                "output_format": "rgba",
                "width": "160",
                "height": "120",
            },
        )
        assert res.status_code == 200, f"Failed for {payload}: {res.text}"
        out = np.frombuffer(res.content, dtype=np.uint8).reshape((120, 160, 4))
        meta = json.loads(res.headers["x-meta-json"]) if "x-meta-json" in res.headers else None
        return out, meta

    # Unit 2
    _, m_otsu = call({"op": "unit2_threshold", "method": "otsu"})
    assert m_otsu is not None and 0 <= m_otsu["computedThreshold"] <= 255
    call({"op": "unit2_threshold", "method": "adaptive", "blockSize": 15, "c": 5})
    for bop in ("and", "or", "not", "xor"):
        _, m_mask = call({"op": "unit2_mask", "maskShape": "circle", "bitwiseOp": bop})
        assert m_mask is not None and m_mask["maskCoveragePct"] > 0
    for kind in ("resize", "rotate", "translate", "flip", "affine", "perspective"):
        call({"op": "unit2_transform", "kind": kind})

    # Unit 3 morphology
    for mop in ("erode", "dilate", "open", "close", "gradient"):
        call({"op": "unit3_morphology", "morphOp": mop, "shape": "ellipse", "ksize": 5, "iterations": 1})

    # Unit 4
    _, m_cnt = call({"op": "unit4_contours", "useOtsu": True, "minArea": 200, "approxEpsilonPct": 2})
    assert m_cnt is not None and m_cnt["keptCount"] == 2
    call({"op": "unit4_hough", "mode": "lines"})
    call({"op": "unit4_hough", "mode": "circles", "minRadius": 12, "maxRadius": 35, "param2": 18})
    _, m_tpl = call({"op": "unit4_template", "view": "boxes", "tx": 24, "ty": 36, "tw": 48, "th": 48, "threshold": 0.9})
    assert m_tpl is not None and m_tpl["peakScore"] > 0.99
    call({"op": "unit4_template", "view": "heatmap", "tx": 24, "ty": 36, "tw": 48, "th": 48})

    # Unit 5
    _, m_cnn = call({"op": "unit5_cnn", "filter": "edge_v", "activation": "relu", "pool": "max", "poolSize": 2})
    assert m_cnn is not None and m_cnn["outputShape"] == [60, 80]
    _, m_det = call({"op": "unit5_detect", "nmsIou": 0.45, "minScore": 0.35, "showSuppressed": True})
    assert m_det is not None and m_det["keptCount"] == 2
    assert m_det["suppressedCount"] >= 1
