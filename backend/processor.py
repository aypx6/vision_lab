"""OpenCV + NumPy image-processing operations for VisionLab (Units 1–5)."""

from __future__ import annotations

from typing import Any

import cv2
import numpy as np

MAX_IMAGE_EDGE = 1280


class ProcessingError(ValueError):
    """Raised when an operation payload or image input is invalid."""


def ensure_max_edge(img_rgba: np.ndarray, max_edge: int = MAX_IMAGE_EDGE) -> np.ndarray:
    """Downscale RGBA image if its long side exceeds max_edge."""
    h, w = img_rgba.shape[:2]
    long_side = max(h, w)
    if long_side <= max_edge:
        return img_rgba
    scale = max_edge / long_side
    new_w = max(1, round(w * scale))
    new_h = max(1, round(h * scale))
    return cv2.resize(img_rgba, (new_w, new_h), interpolation=cv2.INTER_LINEAR)


def _to_rgba(img: np.ndarray, alpha: np.ndarray | None = None) -> np.ndarray:
    """Convert 1-channel GRAY or 3-channel RGB image to contiguous 4-channel RGBA uint8."""
    if img.ndim == 2:
        rgba = cv2.cvtColor(img, cv2.COLOR_GRAY2RGBA)
    elif img.shape[2] == 3:
        rgba = cv2.cvtColor(img, cv2.COLOR_RGB2RGBA)
    elif img.shape[2] == 4:
        rgba = img.copy()
    else:
        raise ProcessingError(f"Unsupported channel count: {img.shape[2]}")

    if alpha is not None and rgba.shape[:2] == alpha.shape[:2]:
        rgba[:, :, 3] = alpha
    return np.ascontiguousarray(rgba, dtype=np.uint8)


def _ensure_odd(value: int, minimum: int = 3, maximum: int = 15) -> int:
    k = max(minimum, min(maximum, int(value)))
    if k % 2 == 0:
        k = k + 1 if k < maximum else k - 1
    return k


def _structuring_element(shape: str, ksize: int) -> np.ndarray:
    k = _ensure_odd(ksize, 3, 21)
    if shape == "ellipse":
        morph_shape = cv2.MORPH_ELLIPSE
    elif shape == "cross":
        morph_shape = cv2.MORPH_CROSS
    else:
        morph_shape = cv2.MORPH_RECT
    return cv2.getStructuringElement(morph_shape, (k, k))


def _box_iou(a: tuple[int, int, int, int], b: tuple[int, int, int, int]) -> float:
    ax, ay, aw, ah = a
    bx, by, bw, bh = b
    x1 = max(ax, bx)
    y1 = max(ay, by)
    x2 = min(ax + aw, bx + bw)
    y2 = min(ay + ah, by + bh)
    inter = max(0, x2 - x1) * max(0, y2 - y1)
    union = aw * ah + bw * bh - inter
    return float(inter) / float(union) if union > 0 else 0.0


def _nms_boxes(
    detections: list[dict[str, Any]], iou_threshold: float
) -> list[dict[str, Any]]:
    ordered = sorted(detections, key=lambda d: d["score"], reverse=True)
    kept: list[dict[str, Any]] = []
    for cand in ordered:
        cbox = (cand["x"], cand["y"], cand["w"], cand["h"])
        if all(_box_iou(cbox, (k["x"], k["y"], k["w"], k["h"])) < iou_threshold for k in kept):
            kept.append(cand)
    return kept


def _classify_shape(contour: np.ndarray) -> str:
    area = cv2.contourArea(contour)
    peri = cv2.arcLength(contour, True)
    if peri <= 0:
        return "object"
    approx = cv2.approxPolyDP(contour, 0.03 * peri, True)
    verts = len(approx)
    circularity = 4.0 * np.pi * area / (peri * peri)
    if verts == 3:
        return "triangle"
    if verts == 4:
        _, _, bw, bh = cv2.boundingRect(approx)
        ratio = bw / float(bh) if bh > 0 else 1.0
        return "square" if 0.85 <= ratio <= 1.18 else "rectangle"
    if circularity >= 0.78:
        return "circle"
    return "polygon"


def process_rgba_with_meta(
    src_rgba: np.ndarray, payload: dict[str, Any]
) -> tuple[np.ndarray, dict[str, Any] | None]:
    """Process an HxWx4 RGBA uint8 image and return `(output_rgba, optional_meta)`."""
    if src_rgba.ndim != 3 or src_rgba.shape[2] != 4:
        raise ProcessingError("Expected HxWx4 RGBA input image.")

    op = payload.get("op")
    if not isinstance(op, str):
        raise ProcessingError("Missing or invalid 'op' field in payload.")

    src = ensure_max_edge(np.ascontiguousarray(src_rgba, dtype=np.uint8))
    h, w = src.shape[:2]
    alpha_ch = src[:, :, 3].copy()
    # Explicit RGBA -> RGB conversion (cv2.imread returns BGR; browser canvas is RGBA).
    rgb = cv2.cvtColor(src, cv2.COLOR_RGBA2RGB)

    # ---------------- UNIT 1 ----------------
    if op == "unit1_colorspace":
        mode = payload.get("mode", "original")
        if mode == "original":
            return src, None
        if mode == "grayscale":
            gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
            return _to_rgba(gray, alpha_ch), None
        if mode in ("r", "g", "b"):
            out = np.zeros_like(rgb)
            idx = 0 if mode == "r" else 1 if mode == "g" else 2
            out[:, :, idx] = rgb[:, :, idx]
            return _to_rgba(out, alpha_ch), None
        if mode in ("h", "s", "v", "hsv_false"):
            hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
            if mode == "h":
                h_scaled = np.round(hsv[:, :, 0].astype(np.float32) * (255.0 / 179.0)).astype(
                    np.uint8
                )
                return _to_rgba(h_scaled, alpha_ch), None
            if mode == "s":
                return _to_rgba(hsv[:, :, 1], alpha_ch), None
            if mode == "v":
                return _to_rgba(hsv[:, :, 2], alpha_ch), None
            vis = np.empty_like(hsv)
            vis[:, :, 0] = np.round(hsv[:, :, 0].astype(np.float32) * (255.0 / 179.0)).astype(
                np.uint8
            )
            vis[:, :, 1] = hsv[:, :, 1]
            vis[:, :, 2] = hsv[:, :, 2]
            return _to_rgba(vis, alpha_ch), None
        raise ProcessingError(f"Unknown color space mode: {mode!r}")

    if op == "unit1_brightness":
        alpha = float(payload.get("alpha", 1.0))
        beta = float(payload.get("beta", 0.0))
        out = np.clip(alpha * rgb.astype(np.float32) + beta, 0, 255).astype(np.uint8)
        return _to_rgba(out, alpha_ch), None

    if op == "unit1_histogram":
        equalize = bool(payload.get("equalize", False))
        if not equalize:
            return src, None
        color_input = bool(payload.get("colorInput", True))
        if not color_input:
            gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
            eq = cv2.equalizeHist(gray)
            return _to_rgba(eq, alpha_ch), None
        ycrcb = cv2.cvtColor(rgb, cv2.COLOR_RGB2YCrCb)
        y, cr, cb = cv2.split(ycrcb)
        y_eq = cv2.equalizeHist(y)
        out_rgb = cv2.cvtColor(cv2.merge([y_eq, cr, cb]), cv2.COLOR_YCrCb2RGB)
        return _to_rgba(out_rgb, alpha_ch), None

    # ---------------- UNIT 2 ----------------
    if op == "unit2_threshold":
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        method = payload.get("method", "global")
        invert = bool(payload.get("invert", False))
        thresh_val = float(payload.get("threshold", 127))
        variant = payload.get("variant", "binary")

        if method == "global":
            if variant == "trunc":
                t_type = cv2.THRESH_TRUNC
            elif variant == "tozero":
                t_type = cv2.THRESH_TOZERO_INV if invert else cv2.THRESH_TOZERO
            else:
                t_type = cv2.THRESH_BINARY_INV if invert else cv2.THRESH_BINARY
            computed, out = cv2.threshold(gray, thresh_val, 255, t_type)
            return _to_rgba(out, np.full_like(alpha_ch, 255)), {"computedThreshold": round(float(computed), 1)}

        if method == "otsu":
            t_type = (cv2.THRESH_BINARY_INV if invert else cv2.THRESH_BINARY) | cv2.THRESH_OTSU
            computed, out = cv2.threshold(gray, 0, 255, t_type)
            return _to_rgba(out, np.full_like(alpha_ch, 255)), {"computedThreshold": round(float(computed), 1)}

        if method == "adaptive":
            block_size = _ensure_odd(int(payload.get("blockSize", 15)), 3, 51)
            c_val = float(payload.get("c", 5))
            adaptive_mode = (
                cv2.ADAPTIVE_THRESH_MEAN_C
                if payload.get("adaptiveMode", "gaussian") == "mean"
                else cv2.ADAPTIVE_THRESH_GAUSSIAN_C
            )
            t_type = cv2.THRESH_BINARY_INV if invert else cv2.THRESH_BINARY
            out = cv2.adaptiveThreshold(gray, 255, adaptive_mode, t_type, block_size, c_val)
            return _to_rgba(out, np.full_like(alpha_ch, 255)), {"blockSize": block_size, "c": c_val}

        raise ProcessingError(f"Unknown threshold method: {method!r}")

    if op == "unit2_mask":
        mask_shape = payload.get("maskShape", "circle")
        bitwise_op = payload.get("bitwiseOp", "and")
        radius_pct = float(payload.get("radiusPct", 36))
        center_x_pct = float(payload.get("centerXPct", 50))
        center_y_pct = float(payload.get("centerYPct", 50))
        show_mask_only = bool(payload.get("showMaskOnly", False))

        cx = int(round((center_x_pct / 100.0) * w))
        cy = int(round((center_y_pct / 100.0) * h))
        r = max(4, int(round((radius_pct / 100.0) * min(w, h))))

        mask = np.zeros((h, w), dtype=np.uint8)
        if mask_shape == "circle":
            cv2.circle(mask, (cx, cy), r, 255, -1)
        elif mask_shape == "rect":
            cv2.rectangle(mask, (cx - r, cy - r), (cx + r, cy + r), 255, -1)
        elif mask_shape == "ring":
            cv2.circle(mask, (cx, cy), r, 255, -1)
            cv2.circle(mask, (cx, cy), max(2, int(r * 0.55)), 0, -1)
        else:
            raise ProcessingError(f"Unknown mask shape: {mask_shape!r}")

        if show_mask_only:
            return _to_rgba(mask, np.full_like(alpha_ch, 255)), {"maskCoveragePct": round(float(np.mean(mask > 0) * 100), 1)}

        mask_rgb = cv2.cvtColor(mask, cv2.COLOR_GRAY2RGB)
        if bitwise_op == "and":
            out = cv2.bitwise_and(rgb, rgb, mask=mask)
        elif bitwise_op == "or":
            out = cv2.bitwise_or(rgb, mask_rgb)
        elif bitwise_op == "xor":
            out = cv2.bitwise_xor(rgb, mask_rgb)
        elif bitwise_op == "not":
            out = cv2.bitwise_not(rgb, mask=mask)
            # Keep unmasked pixels visible for clear comparison
            inv_mask = cv2.bitwise_not(mask)
            out = cv2.bitwise_or(out, cv2.bitwise_and(rgb, rgb, mask=inv_mask))
        else:
            raise ProcessingError(f"Unknown bitwise op: {bitwise_op!r}")

        return _to_rgba(out, np.full_like(alpha_ch, 255)), {"maskCoveragePct": round(float(np.mean(mask > 0) * 100), 1)}

    if op == "unit2_transform":
        kind = payload.get("kind", "rotate")
        if kind == "resize":
            scale = max(0.15, min(2.0, float(payload.get("scale", 0.5))))
            interp_name = payload.get("interp", "linear")
            interp = {
                "nearest": cv2.INTER_NEAREST,
                "linear": cv2.INTER_LINEAR,
                "cubic": cv2.INTER_CUBIC,
            }.get(interp_name, cv2.INTER_LINEAR)
            nw = max(1, round(w * scale))
            nh = max(1, round(h * scale))
            small = cv2.resize(rgb, (nw, nh), interpolation=interp)
            # Re-display on original canvas with nearest-neighbor upscaling so pixelation is visible
            canvas = np.zeros_like(rgb)
            if scale <= 1.0:
                disp = cv2.resize(small, (w, h), interpolation=cv2.INTER_NEAREST)
                canvas = disp
            else:
                sy = (nh - h) // 2
                sx = (nw - w) // 2
                canvas = small[sy : sy + h, sx : sx + w]
            return _to_rgba(canvas, np.full_like(alpha_ch, 255)), {"effectiveWidth": nw, "effectiveHeight": nh}

        if kind == "rotate":
            angle = float(payload.get("angle", 15))
            scale = float(payload.get("scale", 1.0))
            M = cv2.getRotationMatrix2D((w / 2.0, h / 2.0), angle, scale)
            out = cv2.warpAffine(rgb, M, (w, h), borderMode=cv2.BORDER_CONSTANT, borderValue=(12, 13, 16))
            return _to_rgba(out, np.full_like(alpha_ch, 255)), {"angle": angle, "scale": scale}

        if kind == "translate":
            tx = float(payload.get("tx", 0))
            ty = float(payload.get("ty", 0))
            M = np.array([[1.0, 0.0, tx], [0.0, 1.0, ty]], dtype=np.float32)
            out = cv2.warpAffine(rgb, M, (w, h), borderMode=cv2.BORDER_CONSTANT, borderValue=(12, 13, 16))
            return _to_rgba(out, np.full_like(alpha_ch, 255)), {"tx": tx, "ty": ty}

        if kind == "flip":
            flip_mode = payload.get("flipMode", "horizontal")
            code = 1 if flip_mode == "horizontal" else 0 if flip_mode == "vertical" else -1
            out = cv2.flip(rgb, code)
            return _to_rgba(out, alpha_ch), {"flipCode": code}

        if kind == "affine":
            shear = max(-0.6, min(0.6, float(payload.get("shear", 0.25))))
            pts1 = np.float32([[0, 0], [w - 1, 0], [0, h - 1]])
            pts2 = np.float32(
                [
                    [max(0.0, shear * w * 0.4), h * 0.06],
                    [w - 1 - max(0.0, -shear * w * 0.4), h * 0.02],
                    [max(0.0, -shear * w * 0.4), h * 0.94],
                ]
            )
            M = cv2.getAffineTransform(pts1, pts2)
            out = cv2.warpAffine(rgb, M, (w, h), borderMode=cv2.BORDER_CONSTANT, borderValue=(12, 13, 16))
            return _to_rgba(out, np.full_like(alpha_ch, 255)), {"shear": shear}

        if kind == "perspective":
            strength = max(0.0, min(0.38, float(payload.get("perspective", 0.18))))
            inset_x = w * strength
            pts1 = np.float32([[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]])
            pts2 = np.float32(
                [
                    [inset_x, h * strength * 0.35],
                    [w - 1 - inset_x, h * strength * 0.35],
                    [w - 1, h - 1],
                    [0, h - 1],
                ]
            )
            M = cv2.getPerspectiveTransform(pts1, pts2)
            out = cv2.warpPerspective(
                rgb, M, (w, h), borderMode=cv2.BORDER_CONSTANT, borderValue=(12, 13, 16)
            )
            return _to_rgba(out, np.full_like(alpha_ch, 255)), {"strength": strength}

        raise ProcessingError(f"Unknown transform kind: {kind!r}")

    # ---------------- UNIT 3 ----------------
    if op == "unit3_kernel":
        size = int(payload.get("size", 3))
        if size not in (3, 5):
            raise ProcessingError("Kernel size must be 3 or 5.")
        kernel_raw = payload.get("kernel")
        if not isinstance(kernel_raw, list) or len(kernel_raw) != size * size:
            raise ProcessingError(f"Kernel must contain exactly {size * size} numbers.")
        k = np.array(kernel_raw, dtype=np.float32).reshape((size, size))
        dst = cv2.filter2D(rgb, ddepth=cv2.CV_8U, kernel=k, borderType=cv2.BORDER_REFLECT_101)
        return _to_rgba(dst, alpha_ch), None

    if op == "unit3_median":
        ksize = _ensure_odd(int(payload.get("ksize", 5)), 3, 15)
        dst = cv2.medianBlur(rgb, ksize)
        return _to_rgba(dst, alpha_ch), None

    if op == "unit3_morphology":
        morph_op = payload.get("morphOp", "open")
        shape = payload.get("shape", "rect")
        ksize = _ensure_odd(int(payload.get("ksize", 5)), 3, 15)
        iterations = max(1, min(5, int(payload.get("iterations", 1))))
        binarize = bool(payload.get("binarize", True))
        se = _structuring_element(shape, ksize)

        if binarize:
            gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
            _, work = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
        else:
            work = rgb

        if morph_op == "erode":
            out = cv2.erode(work, se, iterations=iterations)
        elif morph_op == "dilate":
            out = cv2.dilate(work, se, iterations=iterations)
        elif morph_op == "open":
            out = cv2.morphologyEx(work, cv2.MORPH_OPEN, se, iterations=iterations)
        elif morph_op == "close":
            out = cv2.morphologyEx(work, cv2.MORPH_CLOSE, se, iterations=iterations)
        elif morph_op == "gradient":
            out = cv2.morphologyEx(work, cv2.MORPH_GRADIENT, se, iterations=iterations)
        else:
            raise ProcessingError(f"Unknown morphology op: {morph_op!r}")

        return _to_rgba(out, np.full_like(alpha_ch, 255)), {"ksize": ksize, "iterations": iterations}

    if op == "unit3_canny_raw":
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        pre_blur = bool(payload.get("preBlur", False))
        if pre_blur:
            bk = _ensure_odd(int(payload.get("blurKsize", 5)), 3, 9)
            work = cv2.GaussianBlur(gray, (bk, bk), 0, borderType=cv2.BORDER_REFLECT_101)
        else:
            work = gray
        low = float(payload.get("lowThreshold", 60))
        high = float(payload.get("highThreshold", 150))
        edges = cv2.Canny(work, threshold1=low, threshold2=high)
        return _to_rgba(edges, np.full_like(alpha_ch, 255)), None

    if op == "unit3_edges":
        view = payload.get("view", "canny")
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        pre_blur = bool(payload.get("preBlur", False))
        if pre_blur:
            bk = _ensure_odd(int(payload.get("blurKsize", 5)), 3, 9)
            work = cv2.GaussianBlur(gray, (bk, bk), 0, borderType=cv2.BORDER_REFLECT_101)
        else:
            work = gray

        low = float(payload.get("lowThreshold", 60))
        high = float(payload.get("highThreshold", 150))
        sobel_ksize = 5 if int(payload.get("sobelKsize", 3)) == 5 else 3

        if view == "canny":
            edges = cv2.Canny(work, threshold1=low, threshold2=high)
            return _to_rgba(edges, np.full_like(alpha_ch, 255)), None

        gx = cv2.Sobel(work, cv2.CV_32F, 1, 0, ksize=sobel_ksize, borderType=cv2.BORDER_REFLECT_101)
        gy = cv2.Sobel(work, cv2.CV_32F, 0, 1, ksize=sobel_ksize, borderType=cv2.BORDER_REFLECT_101)
        mag = cv2.magnitude(gx, gy)
        mag_norm = cv2.normalize(mag, None, 0, 255, cv2.NORM_MINMAX, dtype=cv2.CV_8U)

        if view == "sobel":
            return _to_rgba(mag_norm, np.full_like(alpha_ch, 255)), None

        if view == "compare":
            edges = cv2.Canny(work, threshold1=low, threshold2=high)
            comp = np.empty((h, w, 4), dtype=np.uint8)
            base = np.round(mag_norm.astype(np.float32) * 0.72)
            comp[:, :, 0] = np.clip(base, 0, 255).astype(np.uint8)
            comp[:, :, 1] = np.clip(np.round(base * 0.68), 0, 255).astype(np.uint8)
            comp[:, :, 2] = np.clip(np.round(base * 0.50), 0, 255).astype(np.uint8)
            comp[:, :, 3] = 255
            edge_mask = edges > 0
            comp[edge_mask, 0] = 56
            comp[edge_mask, 1] = 220
            comp[edge_mask, 2] = 255
            return comp, None

        raise ProcessingError(f"Unknown edge view mode: {view!r}")

    # ---------------- UNIT 4 ----------------
    if op == "unit4_contours":
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        use_otsu = bool(payload.get("useOtsu", True))
        thresh_val = float(payload.get("threshold", 120))
        min_area = max(0.0, float(payload.get("minArea", 250)))
        eps_pct = max(0.001, min(0.15, float(payload.get("approxEpsilonPct", 2.0)) / 100.0))
        retrieval_name = payload.get("retrieval", "external")
        retrieval = {
            "external": cv2.RETR_EXTERNAL,
            "list": cv2.RETR_LIST,
            "tree": cv2.RETR_TREE,
        }.get(retrieval_name, cv2.RETR_EXTERNAL)

        blur = cv2.GaussianBlur(gray, (5, 5), 0, borderType=cv2.BORDER_REFLECT_101)
        if use_otsu:
            computed_t, binary = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
        else:
            computed_t, binary = cv2.threshold(blur, thresh_val, 255, cv2.THRESH_BINARY)

        contours, _ = cv2.findContours(binary, retrieval, cv2.CHAIN_APPROX_SIMPLE)
        canvas = (rgb.astype(np.float32) * 0.48).astype(np.uint8)

        items: list[dict[str, Any]] = []
        kept_idx = 0
        for c in contours:
            area = float(cv2.contourArea(c))
            if area < min_area or area > w * h * 0.92:
                continue
            peri = float(cv2.arcLength(c, True))
            approx = cv2.approxPolyDP(c, eps_pct * peri, True)
            bx, by, bw, bh = cv2.boundingRect(approx)
            kept_idx += 1

            cv2.drawContours(canvas, [approx], -1, (56, 220, 255), 2)
            cv2.rectangle(canvas, (bx, by), (bx + bw, by + bh), (94, 106, 210), 1)
            cv2.putText(
                canvas,
                f"#{kept_idx}",
                (bx, max(14, by - 4)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.45,
                (244, 244, 245),
                1,
                cv2.LINE_AA,
            )
            items.append(
                {
                    "id": kept_idx,
                    "area": round(area, 1),
                    "perimeter": round(peri, 1),
                    "vertices": len(approx),
                    "shape": _classify_shape(c),
                    "box": [int(bx), int(by), int(bw), int(bh)],
                }
            )

        items.sort(key=lambda x: x["area"], reverse=True)
        return _to_rgba(canvas, np.full_like(alpha_ch, 255)), {
            "totalFound": len(contours),
            "keptCount": kept_idx,
            "threshold": round(float(computed_t), 1),
            "contours": items[:12],
        }

    if op == "unit4_hough":
        mode = payload.get("mode", "lines")
        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        blur = cv2.GaussianBlur(gray, (5, 5), 0, borderType=cv2.BORDER_REFLECT_101)
        canvas = (rgb.astype(np.float32) * 0.55).astype(np.uint8)

        if mode == "lines":
            threshold = max(10, int(payload.get("lineThreshold", 65)))
            min_len = max(5, int(payload.get("minLineLength", 40)))
            max_gap = max(1, int(payload.get("maxLineGap", 10)))
            edges = cv2.Canny(blur, 50, 150)
            lines = cv2.HoughLinesP(
                edges, 1, np.pi / 180, threshold=threshold, minLineLength=min_len, maxLineGap=max_gap
            )
            count = 0
            if lines is not None:
                for line in lines[:200]:
                    x1, y1, x2, y2 = [int(v) for v in line[0]]
                    cv2.line(canvas, (x1, y1), (x2, y2), (52, 211, 153), 2)
                    count += 1
            return _to_rgba(canvas, np.full_like(alpha_ch, 255)), {"mode": "lines", "detected": count}

        if mode == "circles":
            dp = max(1.0, float(payload.get("dp", 1.2)))
            min_dist = max(8, int(payload.get("minDist", 40)))
            param2 = max(10, int(payload.get("param2", 34)))
            min_r = max(4, int(payload.get("minRadius", 12)))
            max_r = max(min_r + 2, int(payload.get("maxRadius", 120)))
            circles = cv2.HoughCircles(
                blur,
                cv2.HOUGH_GRADIENT,
                dp=dp,
                minDist=min_dist,
                param1=100,
                param2=param2,
                minRadius=min_r,
                maxRadius=max_r,
            )
            count = 0
            if circles is not None:
                for cx, cy, rad in np.round(circles[0, :50]).astype(int):
                    cv2.circle(canvas, (int(cx), int(cy)), int(rad), (56, 189, 248), 2)
                    cv2.circle(canvas, (int(cx), int(cy)), 3, (245, 158, 11), -1)
                    count += 1
            return _to_rgba(canvas, np.full_like(alpha_ch, 255)), {"mode": "circles", "detected": count}

        raise ProcessingError(f"Unknown Hough mode: {mode!r}")

    if op == "unit4_template":
        view = payload.get("view", "boxes")
        threshold = max(0.2, min(0.99, float(payload.get("threshold", 0.78))))
        tx = max(0, min(w - 16, int(payload.get("tx", w * 0.1))))
        ty = max(0, min(h - 16, int(payload.get("ty", h * 0.1))))
        tw = max(12, min(w - tx, int(payload.get("tw", 48))))
        th = max(12, min(h - ty, int(payload.get("th", 48))))

        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        tpl = gray[ty : ty + th, tx : tx + tw]
        res = cv2.matchTemplate(gray, tpl, cv2.TM_CCOEFF_NORMED)
        peak = float(res.max()) if res.size > 0 else 0.0

        ys, xs = np.where(res >= threshold)
        raw_dets = [
            {"x": int(x), "y": int(y), "w": tw, "h": th, "score": float(res[y, x])}
            for x, y in zip(xs, ys)
        ]
        dets = _nms_boxes(raw_dets[:500], 0.35)

        if view == "heatmap":
            hm = np.clip((res + 1.0) * 0.5 * 255.0, 0, 255).astype(np.uint8)
            hm_color = cv2.applyColorMap(hm, cv2.COLORMAP_INFERNO)
            hm_rgb = cv2.cvtColor(hm_color, cv2.COLOR_BGR2RGB)
            hm_resized = cv2.resize(hm_rgb, (w, h), interpolation=cv2.INTER_NEAREST)
            return _to_rgba(hm_resized, np.full_like(alpha_ch, 255)), {
                "matches": len(dets),
                "peakScore": round(peak, 3),
                "templateBox": [tx, ty, tw, th],
            }

        canvas = rgb.copy()
        for d in dets[:40]:
            cv2.rectangle(canvas, (d["x"], d["y"]), (d["x"] + d["w"], d["y"] + d["h"]), (34, 197, 94), 2)
            cv2.putText(
                canvas,
                f"{d['score']:.2f}",
                (d["x"], max(14, d["y"] - 4)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.42,
                (34, 197, 94),
                1,
                cv2.LINE_AA,
            )
        # Highlight source template patch in amber
        cv2.rectangle(canvas, (tx, ty), (tx + tw, ty + th), (245, 158, 11), 2)
        return _to_rgba(canvas, np.full_like(alpha_ch, 255)), {
            "matches": len(dets),
            "peakScore": round(peak, 3),
            "templateBox": [tx, ty, tw, th],
        }

    # ---------------- UNIT 5 ----------------
    if op == "unit5_cnn":
        filter_name = payload.get("filter", "edge_v")
        activation = payload.get("activation", "relu")
        pool = payload.get("pool", "max")
        pool_size = 4 if int(payload.get("poolSize", 2)) == 4 else 2

        kernels: dict[str, np.ndarray] = {
            "edge_v": np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], dtype=np.float32),
            "edge_h": np.array([[-1, -2, -1], [0, 0, 0], [1, 2, 1]], dtype=np.float32),
            "edge_diag": np.array([[0, 1, 2], [-1, 0, 1], [-2, -1, 0]], dtype=np.float32),
            "sharpen": np.array([[0, -1, 0], [-1, 5, -1], [0, -1, 0]], dtype=np.float32),
            "blur": np.ones((3, 3), dtype=np.float32) / 9.0,
            "laplacian": np.array([[0, 1, 0], [1, -4, 1], [0, 1, 0]], dtype=np.float32),
        }
        k = kernels.get(filter_name, kernels["edge_v"])
        if filter_name == "custom" and isinstance(payload.get("customKernel"), list) and len(payload["customKernel"]) == 9:
            k = np.array(payload["customKernel"], dtype=np.float32).reshape((3, 3))

        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
        conv = cv2.filter2D(gray, ddepth=cv2.CV_32F, kernel=k, borderType=cv2.BORDER_REFLECT_101)

        if activation == "relu":
            act = np.maximum(0.0, conv)
        elif activation == "leaky_relu":
            act = np.where(conv >= 0.0, conv, 0.1 * conv)
        elif activation == "sigmoid":
            act = 1.0 / (1.0 + np.exp(-np.clip(conv * 4.0, -20, 20)))
        else:
            act = conv

        sparsity_pct = float(np.mean(act <= 1e-6) * 100.0)

        if pool in ("max", "avg"):
            ph = (h // pool_size) * pool_size
            pw = (w // pool_size) * pool_size
            cropped = act[:ph, :pw].reshape(ph // pool_size, pool_size, pw // pool_size, pool_size)
            pooled = cropped.max(axis=(1, 3)) if pool == "max" else cropped.mean(axis=(1, 3))
        else:
            pooled = act

        out_h, out_w = pooled.shape[:2]
        vmin, vmax = float(pooled.min()), float(pooled.max())
        norm = (pooled - vmin) / (vmax - vmin + 1e-6)
        heat = np.clip(norm * 255.0, 0, 255).astype(np.uint8)
        heat_rgb = cv2.cvtColor(cv2.applyColorMap(heat, cv2.COLORMAP_VIRIDIS), cv2.COLOR_BGR2RGB)
        disp = cv2.resize(heat_rgb, (w, h), interpolation=cv2.INTER_NEAREST)

        return _to_rgba(disp, np.full_like(alpha_ch, 255)), {
            "inputShape": [h, w],
            "convShape": [h, w],
            "outputShape": [out_h, out_w],
            "min": round(vmin, 3),
            "max": round(vmax, 3),
            "sparsityPct": round(sparsity_pct, 1),
        }

    if op == "unit5_detect":
        iou_thresh = max(0.05, min(0.95, float(payload.get("nmsIou", 0.45))))
        min_score = max(0.1, min(0.95, float(payload.get("minScore", 0.35))))
        show_suppressed = bool(payload.get("showSuppressed", True))

        gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        blur = cv2.GaussianBlur(gray, (5, 5), 0, borderType=cv2.BORDER_REFLECT_101)
        _, binary = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
        contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        raw_dets: list[dict[str, Any]] = []
        rng = np.random.default_rng(42)
        for c in contours:
            area = float(cv2.contourArea(c))
            if area < 400 or area > w * h * 0.85:
                continue
            bx, by, bw, bh = cv2.boundingRect(c)
            label = _classify_shape(c)
            fill_ratio = area / float(max(1, bw * bh))
            base_score = min(0.98, max(0.55, 0.55 + 0.4 * fill_ratio))
            raw_dets.append(
                {
                    "x": int(bx),
                    "y": int(by),
                    "w": int(bw),
                    "h": int(bh),
                    "score": round(base_score, 2),
                    "label": label,
                }
            )
            # Generate two realistic overlapping candidate proposals around each object
            # so learners can watch NMS collapse duplicate detections live.
            for _ in range(2):
                jx = int(rng.integers(-max(4, bw // 7), max(5, bw // 7)))
                jy = int(rng.integers(-max(4, bh // 7), max(5, bh // 7)))
                jw = int(rng.integers(-max(3, bw // 8), max(4, bw // 8)))
                jh = int(rng.integers(-max(3, bh // 8), max(4, bh // 8)))
                drop = float(rng.uniform(0.08, 0.35))
                sc = max(0.15, base_score - drop)
                raw_dets.append(
                    {
                        "x": max(0, min(w - 10, bx + jx)),
                        "y": max(0, min(h - 10, by + jy)),
                        "w": max(10, min(w - max(0, bx + jx), bw + jw)),
                        "h": max(10, min(h - max(0, by + jy), bh + jh)),
                        "score": round(sc, 2),
                        "label": label,
                    }
                )

        filtered = [d for d in raw_dets if d["score"] >= min_score]
        kept = _nms_boxes(filtered, iou_thresh)
        kept_ids = {(d["x"], d["y"], d["w"], d["h"], d["score"]) for d in kept}

        canvas = rgb.copy()
        if show_suppressed:
            for d in filtered:
                sig = (d["x"], d["y"], d["w"], d["h"], d["score"])
                if sig in kept_ids:
                    continue
                cv2.rectangle(
                    canvas,
                    (d["x"], d["y"]),
                    (d["x"] + d["w"], d["y"] + d["h"]),
                    (244, 63, 94),
                    1,
                )

        for d in kept:
            cv2.rectangle(
                canvas,
                (d["x"], d["y"]),
                (d["x"] + d["w"], d["y"] + d["h"]),
                (34, 197, 94),
                2,
            )
            cv2.putText(
                canvas,
                f"{d['label']} {d['score']:.2f}",
                (d["x"], max(14, d["y"] - 5)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.44,
                (34, 197, 94),
                1,
                cv2.LINE_AA,
            )

        return _to_rgba(canvas, np.full_like(alpha_ch, 255)), {
            "rawCount": len(filtered),
            "keptCount": len(kept),
            "suppressedCount": len(filtered) - len(kept),
            "detections": kept[:12],
        }

    raise ProcessingError(f"Unsupported operation: {op!r}")
