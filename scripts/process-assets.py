#!/usr/bin/env python3
"""First-pass post-processing for raw assets in banco-matto-assets/.

Reads from banco-matto-assets/ (leaving originals completely untouched) and writes
ready-to-use WebP assets to generated-assets/.
"""

from __future__ import annotations

import re
import shutil
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "banco-matto-assets"
OUT_DIR = ROOT / "generated-assets"
PUBLIC_ASSETS_DIR = ROOT / "public" / "assets"

_ASPECT_RE = re.compile(r"_(?:1x1|3x2|4x3|9x16)(?=_|$)")

PIAZZA_SLUG_ALIASES: dict[str, str] = {
    "il-prato-del-tendone_seating_painted-circus-wagons": "il-prato-del-tendone_seating_painted-wagons",
    "il-molo-del-porto_seating_blue-white-deck-chairs": "il-molo-del-porto_seating_deck-chairs",
    "il-giardino-degli-ulivi_seating_white-draped-cafe-tables": "il-giardino-degli-ulivi_seating_white-draped-tables",
    "il-giardino-degli-ulivi_detail_vintage-vespa-tin-cans": "il-giardino-degli-ulivi_detail_vintage-vespa",
}


def to_semantic_stem(category: str, stem: str) -> str:
    """Convert raw numbered asset stem to clean semantic filename for public/assets/."""
    name = re.sub(r"^\d+_", "", stem)
    if category == "piazzas":
        name = re.sub(r"^ch\d+_", "", name)
    name = _ASPECT_RE.sub("", name)
    if category == "piazzas":
        name = PIAZZA_SLUG_ALIASES.get(name, name)
    return name


def sync_generated_to_public() -> int:
    """Mirror generated-assets/*.webp into public/assets/ with clean semantic names."""
    if not OUT_DIR.exists():
        return 0
    if PUBLIC_ASSETS_DIR.exists():
        shutil.rmtree(PUBLIC_ASSETS_DIR)
    copied = 0
    for sub in ("characters", "piazzas", "souvenirs", "postcards", "stamps"):
        src_sub = OUT_DIR / sub
        dst_sub = PUBLIC_ASSETS_DIR / sub
        dst_sub.mkdir(parents=True, exist_ok=True)
        if not src_sub.exists():
            continue
        for p in sorted(src_sub.glob("*.webp")):
            semantic = to_semantic_stem(sub, p.stem)
            shutil.copy2(p, dst_sub / f"{semantic}.webp")
            copied += 1
    return copied


def remove_white_background(
    rgb: np.ndarray,
    bg_dist_thresh: float = 16.0,
    feather_low: float = 10.0,
    feather_high: float = 44.0,
    hole_min_area: int = 1000,
) -> np.ndarray:
    """Remove exterior solid background (pure white or sampled flat color) + enclosed pockets.

    Auto-detects whether corners are pure white (preserving the exact white cutout path)
    or a non-white flat backdrop (such as sage-gray #D6DDD8 or twilight #1E3250), floods from
    all 4 borders so interior cream clothing/eyes stay 100% opaque, then runs anti-aliased
    edge alpha estimation and edge color decontamination against the detected background RGB.
    """
    h, w = rgb.shape[:2]
    arr_f = rgb.astype(np.float32)

    corners = np.vstack([
        arr_f[:20, :20].reshape(-1, 3),
        arr_f[:20, -20:].reshape(-1, 3),
        arr_f[-20:, :20].reshape(-1, 3),
        arr_f[-20:, -20:].reshape(-1, 3),
    ])
    bg_rgb = np.median(corners, axis=0).astype(np.float32)
    is_pure_white = bool(bg_rgb.min() >= 245.0 and (bg_rgb.max() - bg_rgb.min()) <= 6.0)

    if is_pure_white:
        # Distance from pure white [255, 255, 255]
        diff_white = 255.0 - arr_f
        dist_white = np.sqrt(np.mean(diff_white**2, axis=2))
        chroma = arr_f.max(axis=2) - arr_f.min(axis=2)

        # Candidate background pixels: very close to white and low chroma
        cand = (dist_white <= bg_dist_thresh) & (chroma <= 10.0)

        # Flood-fill from all 4 borders through candidate pixels
        cand_u8 = cand.astype(np.uint8)
        n_labels, labels = cv2.connectedComponents(cand_u8, connectivity=4)
        border_labels = (
            set(np.unique(labels[0, :]))
            | set(np.unique(labels[-1, :]))
            | set(np.unique(labels[:, 0]))
            | set(np.unique(labels[:, -1]))
        )
        border_labels.discard(0)
        bg_mask = np.isin(labels, list(border_labels))

        # Also remove large enclosed neutral-white pockets (e.g. arm-to-torso gaps)
        # while sparing smaller eye whites / highlights.
        strict_white = ((arr_f.min(axis=2) >= 249.0) & (chroma <= 4.0) & (~bg_mask)).astype(np.uint8)
        n_holes, hole_labels, hole_stats, _ = cv2.connectedComponentsWithStats(strict_white, connectivity=4)
        for idx in range(1, n_holes):
            if int(hole_stats[idx, cv2.CC_STAT_AREA]) >= hole_min_area:
                bg_mask |= hole_labels == idx

        # Build smooth alpha near the background boundary (3px transition band)
        bg_u8 = bg_mask.astype(np.uint8)
        kernel = np.ones((5, 5), np.uint8)
        near_bg = (cv2.dilate(bg_u8, kernel, iterations=1) > 0) & (~bg_mask)

        alpha = np.where(bg_mask, 0.0, 1.0).astype(np.float32)
        edge_alpha = np.clip((dist_white - feather_low) / (feather_high - feather_low), 0.0, 1.0)
        alpha = np.where(near_bg, np.minimum(alpha, edge_alpha), alpha)

        # Color decontamination: remove white background bleed from semi-transparent edge pixels
        decontam = arr_f.copy()
        semi = near_bg & (alpha > 0.02) & (alpha < 0.99)
        a3 = alpha[semi][:, None]
        unblended = (arr_f[semi] - (1.0 - a3) * 255.0) / np.maximum(a3, 0.08)
        decontam[semi] = np.clip(unblended, 0.0, 255.0)
    else:
        diff_bg = arr_f - bg_rgb
        dist_bg = np.sqrt(np.mean(diff_bg**2, axis=2))
        max_ch_diff = np.abs(diff_bg).max(axis=2)

        cand = (dist_bg <= bg_dist_thresh) & (max_ch_diff <= 22.0)

        cand_u8 = cand.astype(np.uint8)
        n_labels, labels = cv2.connectedComponents(cand_u8, connectivity=4)
        border_labels = (
            set(np.unique(labels[0, :]))
            | set(np.unique(labels[-1, :]))
            | set(np.unique(labels[:, 0]))
            | set(np.unique(labels[:, -1]))
        )
        border_labels.discard(0)
        bg_mask = np.isin(labels, list(border_labels))

        strict_bg = ((dist_bg <= 8.0) & (~bg_mask)).astype(np.uint8)
        n_holes, hole_labels, hole_stats, _ = cv2.connectedComponentsWithStats(strict_bg, connectivity=4)
        for idx in range(1, n_holes):
            if int(hole_stats[idx, cv2.CC_STAT_AREA]) >= hole_min_area:
                bg_mask |= hole_labels == idx

        bg_u8 = bg_mask.astype(np.uint8)
        kernel = np.ones((5, 5), np.uint8)
        near_bg = (cv2.dilate(bg_u8, kernel, iterations=1) > 0) & (~bg_mask)

        alpha = np.where(bg_mask, 0.0, 1.0).astype(np.float32)
        edge_alpha = np.clip((dist_bg - 8.0) / (30.0 - 8.0), 0.0, 1.0)
        alpha = np.where(near_bg, np.minimum(alpha, edge_alpha), alpha)

        decontam = arr_f.copy()
        semi = near_bg & (alpha > 0.02) & (alpha < 0.99)
        a3 = alpha[semi][:, None]
        unblended = (arr_f[semi] - (1.0 - a3) * bg_rgb) / np.maximum(a3, 0.08)
        decontam[semi] = np.clip(unblended, 0.0, 255.0)

    rgba = np.dstack([decontam.astype(np.uint8), np.clip(alpha * 255.0, 0, 255).astype(np.uint8)])
    return rgba


def trim_bottom_to_solid(rgba: np.ndarray, min_row_coverage: float = 0.28) -> np.ndarray:
    """Trim any soft faded bottom gap so characters sit flush at y=bottom.

    Preserves 1:1 square framing by cropping an equal tiny sliver from left/right
    or padding top cleanly with transparent space.
    """
    h, w = rgba.shape[:2]
    opaque = rgba[:, :, 3] > 200
    row_cov = opaque.mean(axis=1)

    # Only adjust if the bottom rows are empty or softly faded
    if row_cov[-4:].mean() >= min_row_coverage:
        return rgba

    solid_rows = np.where(row_cov >= min_row_coverage)[0]
    if len(solid_rows) == 0:
        return rgba

    cut_y = int(solid_rows[-1]) + 1
    trimmed = rgba[:cut_y, :, :]
    # Pad transparent space at top so canvas returns to square h x w
    pad_top = h - trimmed.shape[0]
    if pad_top <= 0:
        return trimmed
    out = np.zeros((h, w, 4), dtype=np.uint8)
    out[pad_top:, :, :] = trimmed
    return out


def trim_and_pad_square(rgba: np.ndarray, target_size: int, margin_ratio: float = 0.10) -> Image.Image:
    """Crop tightly to non-transparent pixels, center inside target_size with even margin."""
    alpha = rgba[:, :, 3]
    ys, xs = np.where(alpha > 12)
    if len(ys) == 0:
        return Image.fromarray(rgba).resize((target_size, target_size), Image.Resampling.LANCZOS)

    cropped = rgba[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    ch, cw = cropped.shape[:2]
    usable = int(target_size * (1.0 - 2 * margin_ratio))
    scale = min(usable / cw, usable / ch)
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))

    resized = Image.fromarray(cropped).resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (target_size, target_size), (0, 0, 0, 0))
    ox = (target_size - nw) // 2
    oy = (target_size - nh) // 2
    canvas.paste(resized, (ox, oy), resized)
    return canvas


def trim_rgba(rgba: np.ndarray, pad: int = 8, max_dim: int = 1024) -> Image.Image:
    """Tightly crop transparent RGBA prop and cap max dimension cleanly."""
    ys, xs = np.where(rgba[:, :, 3] > 12)
    if len(ys) == 0:
        return Image.fromarray(rgba)

    cropped = rgba[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    ch, cw = cropped.shape[:2]
    canvas = Image.new("RGBA", (cw + 2 * pad, ch + 2 * pad), (0, 0, 0, 0))
    piece = Image.fromarray(cropped)
    canvas.paste(piece, (pad, pad), piece)

    w, h = canvas.size
    if max(w, h) > max_dim:
        scale = max_dim / max(w, h)
        canvas = canvas.resize((max(1, int(round(w * scale))), max(1, int(round(h * scale)))), Image.Resampling.LANCZOS)
    return canvas


def extract_ink_stamp(rgb: np.ndarray, target_size: int = 256) -> Image.Image:
    """Extract clean #2C1E16 espresso-ink alpha from cream-paper stamp images."""
    arr_f = rgb.astype(np.float32)
    # Sample median background color from corners
    corners = np.vstack([arr_f[:20, :20].reshape(-1, 3), arr_f[:20, -20:].reshape(-1, 3)])
    bg_rgb = np.median(corners, axis=0)

    dist = np.sqrt(np.mean((arr_f - bg_rgb) ** 2, axis=2))
    # Map distance smoothly into ink opacity
    alpha = np.clip((dist - 14.0) / 70.0, 0.0, 1.0)
    alpha[dist < 14.0] = 0.0

    rgba = np.zeros((rgb.shape[0], rgb.shape[1], 4), dtype=np.uint8)
    rgba[:, :, 0] = 0x2C
    rgba[:, :, 1] = 0x1E
    rgba[:, :, 2] = 0x16
    rgba[:, :, 3] = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)

    return trim_and_pad_square(rgba, target_size=target_size, margin_ratio=0.12)


def process_all() -> None:
    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)

    for sub in ("characters", "piazzas", "souvenirs", "postcards", "stamps"):
        (OUT_DIR / sub).mkdir(parents=True, exist_ok=True)

    counts: dict[str, int] = {}

    # 1. Characters -> 512x512 (or 768x512 for 3:2 couples) RGBA WebP
    for p in sorted((SRC_DIR / "characters").glob("*.png")):
        rgb = np.array(Image.open(p).convert("RGB"))
        rgba = remove_white_background(rgb, hole_min_area=1000)
        rgba = trim_bottom_to_solid(rgba, min_row_coverage=0.28)
        target_size = (
            (768, 512)
            if ("_3x2" in p.stem or rgba.shape[1] > rgba.shape[0] * 1.2)
            else (512, 512)
        )
        out_im = Image.fromarray(rgba).resize(target_size, Image.Resampling.LANCZOS)
        out_path = OUT_DIR / "characters" / f"{p.stem}.webp"
        out_im.save(out_path, format="WEBP", quality=92, method=6)
        counts["characters"] = counts.get("characters", 0) + 1

    # 2. Piazzas -> 1080x1920 bases, trimmed RGBA props (+ left/right split for lemon trees)
    for p in sorted((SRC_DIR / "piazzas").glob("*.png")):
        im = Image.open(p).convert("RGB")
        if "_base_" in p.name:
            out_im = im.resize((1080, 1920), Image.Resampling.LANCZOS)
            out_path = OUT_DIR / "piazzas" / f"{p.stem}.webp"
            out_im.save(out_path, format="WEBP", quality=90, method=6)
            counts["piazzas"] = counts.get("piazzas", 0) + 1
        else:
            rgba = remove_white_background(np.array(im), hole_min_area=600)
            out_im = trim_rgba(rgba, pad=10, max_dim=1024)
            out_path = OUT_DIR / "piazzas" / f"{p.stem}.webp"
            out_im.save(out_path, format="WEBP", quality=92, method=6)
            counts["piazzas"] = counts.get("piazzas", 0) + 1

            # Also export split left/right potted lemon trees for easy placement
            if "potted-lemon-trees" in p.name:
                mid = rgba.shape[1] // 2
                left_im = trim_rgba(rgba[:, :mid], pad=10, max_dim=768)
                right_im = trim_rgba(rgba[:, mid:], pad=10, max_dim=768)
                left_im.save(OUT_DIR / "piazzas" / f"{p.stem}_left.webp", format="WEBP", quality=92, method=6)
                right_im.save(OUT_DIR / "piazzas" / f"{p.stem}_right.webp", format="WEBP", quality=92, method=6)
                counts["piazzas"] += 2

    # 3. Souvenirs -> 256x256 centered RGBA WebP
    for p in sorted((SRC_DIR / "souvenirs").glob("*.png")):
        rgb = np.array(Image.open(p).convert("RGB"))
        rgba = remove_white_background(rgb, hole_min_area=600)
        out_im = trim_and_pad_square(rgba, target_size=256, margin_ratio=0.10)
        out_path = OUT_DIR / "souvenirs" / f"{p.stem}.webp"
        out_im.save(out_path, format="WEBP", quality=92, method=6)
        counts["souvenirs"] = counts.get("souvenirs", 0) + 1

    # 4. Postcards -> 800x600 WebP
    for p in sorted((SRC_DIR / "postcards").glob("*.png")):
        im = Image.open(p).convert("RGB").resize((800, 600), Image.Resampling.LANCZOS)
        out_path = OUT_DIR / "postcards" / f"{p.stem}.webp"
        im.save(out_path, format="WEBP", quality=90, method=6)
        counts["postcards"] = counts.get("postcards", 0) + 1

    # 5. Stamps -> 256x256 transparent #2C1E16 ink WebP
    for p in sorted((SRC_DIR / "stamps").glob("*.png")):
        rgb = np.array(Image.open(p).convert("RGB"))
        out_im = extract_ink_stamp(rgb, target_size=256)
        out_path = OUT_DIR / "stamps" / f"{p.stem}.webp"
        out_im.save(out_path, format="WEBP", lossless=True, method=6)
        counts["stamps"] = counts.get("stamps", 0) + 1

    synced = sync_generated_to_public()
    print("Processed assets into", OUT_DIR)
    for k, v in sorted(counts.items()):
        print(f"  {k}: {v} files")
    print(f"Mirrored {synced} semantic assets into {PUBLIC_ASSETS_DIR}")


if __name__ == "__main__":
    import sys

    if "--sync-only" in sys.argv:
        synced = sync_generated_to_public()
        print(f"Synced {synced} semantic assets into {PUBLIC_ASSETS_DIR}")
    else:
        process_all()
