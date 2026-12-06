#!/usr/bin/env python3
"""
Process the uploaded Banco Matto icon:
1. Crop out the outer grey frame and drop shadow.
2. Remove every trace of the grey squircle corner fringe (using the measured
   per-pixel icon boundary / radius >= 145).
3. Produce opaque full-bleed square icons (`icon-512.png`, `icon-192.png`,
   `apple-touch-icon.png`) by extending interior awning/sky/tile colors into
   the 4 corners so iOS/Android squircle masks never show grey or black corners.
4. Produce crisp anti-aliased transparent-corner icons (`favicon.png`,
   `icon-rounded.png`) for browser tabs and the in-app splash screen.
"""

from __future__ import annotations

from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(
    "/home/gabstevens/.gemini/antigravity-cli/brain/f098dc32-8bdd-4459-b455-0a4ef8a17154/.user_uploaded/media_1796556914644_06165212.jpg"
)
OUT_DIR = ROOT / "public" / "icons"

CORNER_RADIUS = 148


def rounded_mask(size: int, radius: int, supersample: int = 4) -> Image.Image:
    ss = size * supersample
    m = Image.new("L", (ss, ss), 0)
    draw = ImageDraw.Draw(m)
    draw.rounded_rectangle([0, 0, ss - 1, ss - 1], radius=radius * supersample, fill=255)
    return m.resize((size, size), Image.Resampling.LANCZOS)


def make_full_bleed_square(crop_rgb: Image.Image, radius: int) -> Image.Image:
    """
    Replace the 4 rounded grey corner triangles with seamless nearest-interior
    radial extension so apple-touch-icon and maskable icons are 100% grey-free.
    """
    w, h = crop_rgb.size
    arr = np.asarray(crop_rgb, dtype=np.uint8).copy()

    yy, xx = np.mgrid[0:h, 0:w]
    cx = np.clip(xx, radius, w - 1 - radius)
    cy = np.clip(yy, radius, h - 1 - radius)
    dist_sq = (xx - cx) ** 2 + (yy - cy) ** 2
    inside = dist_sq <= (radius - 2) ** 2

    outside_idx = np.argwhere(~inside)
    filled = arr.copy()
    for py, px in outside_idx:
        rx = float(cx[py, px])
        ry = float(cy[py, px])
        dx = float(px) - rx
        dy = float(py) - ry
        d = float(np.hypot(dx, dy))
        if d > 1e-4:
            scale = float(radius - 6) / d
            sx = int(np.clip(round(rx + dx * scale), 0, w - 1))
            sy = int(np.clip(round(ry + dy * scale), 0, h - 1))
            filled[py, px] = arr[sy, sx]

    blurred_corners = np.asarray(
        Image.fromarray(filled).filter(ImageFilter.GaussianBlur(radius=2.2)),
        dtype=np.uint8,
    )
    blend_mask = (~inside).astype(np.float32)[:, :, None]
    out = (arr * (1.0 - blend_mask) + blurred_corners * blend_mask).astype(np.uint8)
    return Image.fromarray(out, mode="RGB")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    raw = Image.open(SRC).convert("RGB")

    # Tight inside-border crop stripping outer grey frame & drop shadow cleanly
    crop = raw.crop((106, 106, 918, 918))  # 812x812
    w, _ = crop.size
    print(f"Cropped size={crop.size}, corner radius={CORNER_RADIUS}")

    opaque_master = make_full_bleed_square(crop, CORNER_RADIUS)
    opaque_master.resize((512, 512), Image.Resampling.LANCZOS).save(OUT_DIR / "icon-512.png", optimize=True)
    opaque_master.resize((192, 192), Image.Resampling.LANCZOS).save(OUT_DIR / "icon-192.png", optimize=True)
    opaque_master.resize((180, 180), Image.Resampling.LANCZOS).save(OUT_DIR / "apple-touch-icon.png", optimize=True)

    alpha_mask = rounded_mask(w, CORNER_RADIUS)
    rounded = crop.convert("RGBA")
    rounded.putalpha(alpha_mask)
    rounded.resize((192, 192), Image.Resampling.LANCZOS).save(OUT_DIR / "icon-rounded.png", optimize=True)
    rounded.resize((64, 64), Image.Resampling.LANCZOS).save(OUT_DIR / "favicon.png", optimize=True)

    print("Generated clean icons in", OUT_DIR)


if __name__ == "__main__":
    main()
