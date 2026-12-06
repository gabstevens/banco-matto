#!/usr/bin/env python3
"""
Stream Google's simplified Quick, Draw! NDJSON dataset, rank clean, iconic
drawings using per-category rasterized archetype medoid matching, smooth them
into quadratic Bezier SVG paths normalized to `0 0 100 100`, and compile
`src/data/catalog.json` + `scripts/.cache/top6.json` for visual auditing.
"""

from __future__ import annotations

import hashlib
import json
import math
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import numpy as np
import requests
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SEED_PATH = ROOT / "scripts" / "vocab-seed.json"
OVERRIDES_PATH = ROOT / "scripts" / "sketch-overrides.json"
CACHE_DIR = ROOT / "scripts" / ".cache" / "quickdraw"
TOP6_PATH = ROOT / "scripts" / ".cache" / "top6.json"
OUT_PATH = ROOT / "src" / "data" / "catalog.json"

BASE_URL = "https://storage.googleapis.com/quickdraw_dataset/full/simplified"
CANDIDATE_LIMIT = 600
ELONGATED_CATEGORIES = {"pencil", "spoon", "fork", "key", "carrot", "banana", "guitar"}


def rdp(points: list[tuple[float, float]], epsilon: float) -> list[tuple[float, float]]:
    """Ramer-Douglas-Peucker polyline simplification."""
    if len(points) < 3:
        return points
    x1, y1 = points[0]
    x2, y2 = points[-1]
    dx = x2 - x1
    dy = y2 - y1
    denom = math.hypot(dx, dy)

    max_dist = -1.0
    max_idx = 0
    for i in range(1, len(points) - 1):
        px, py = points[i]
        if denom == 0:
            dist = math.hypot(px - x1, py - y1)
        else:
            dist = abs(dy * px - dx * py + x2 * y1 - y2 * x1) / denom
        if dist > max_dist:
            max_dist = dist
            max_idx = i

    if max_dist > epsilon:
        left = rdp(points[: max_idx + 1], epsilon)
        right = rdp(points[max_idx:], epsilon)
        return left[:-1] + right
    return [points[0], points[-1]]


def fetch_candidates(category: str) -> list[dict[str, Any]]:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = category.replace(" ", "_")
    cache_file = CACHE_DIR / f"{safe_name}.json"

    existing: list[dict[str, Any]] = []
    if cache_file.exists():
        existing = json.loads(cache_file.read_text(encoding="utf-8"))
        if len(existing) >= CANDIDATE_LIMIT:
            return existing

    encoded = urllib.parse.quote(category)
    url = f"{BASE_URL}/{encoded}.ndjson"

    for attempt in range(3):
        try:
            candidates: list[dict[str, Any]] = []
            with requests.get(url, stream=True, timeout=(10, 30)) as resp:
                resp.raise_for_status()
                for raw_line in resp.iter_lines(decode_unicode=True):
                    if not raw_line:
                        continue
                    item = json.loads(raw_line)
                    if not item.get("recognized"):
                        continue
                    candidates.append(
                        {
                            "key_id": str(item.get("key_id", len(candidates))),
                            "drawing": item["drawing"],
                        }
                    )
                    if len(candidates) >= CANDIDATE_LIMIT:
                        break
            cache_file.write_text(json.dumps(candidates), encoding="utf-8")
            return candidates
        except Exception as exc:  # noqa: BLE001
            if attempt == 2:
                if existing:
                    print(f"  [warn] Reusing {len(existing)} cached candidates for '{category}' after error: {exc}")
                    return existing
                raise
            time.sleep(1.5 * (attempt + 1))

    return existing


def stroke_stats(drawing: list[list[list[int]]], category: str) -> dict[str, Any] | None:
    num_strokes = len(drawing)
    if num_strokes == 0 or num_strokes > 16:
        return None

    pts: list[tuple[int, int]] = []
    total_len = 0.0
    for stroke in drawing:
        if len(stroke) != 2:
            return None
        xs, ys = stroke
        if len(xs) == 0 or len(xs) != len(ys):
            continue
        s_pts = list(zip(xs, ys))
        pts.extend(s_pts)
        for i in range(1, len(s_pts)):
            total_len += math.hypot(s_pts[i][0] - s_pts[i - 1][0], s_pts[i][1] - s_pts[i - 1][1])

    if len(pts) < 12 or total_len < 95:
        return None

    xs_all = [p[0] for p in pts]
    ys_all = [p[1] for p in pts]
    min_x, max_x = min(xs_all), max(xs_all)
    min_y, max_y = min(ys_all), max(ys_all)
    w = max(1, max_x - min_x)
    h = max(1, max_y - min_y)

    if max(w, h) < 75:
        return None

    aspect = min(w, h) / max(w, h)
    min_aspect = 0.12 if category in ELONGATED_CATEGORIES else 0.22
    if aspect < min_aspect:
        return None

    return {
        "num_strokes": num_strokes,
        "total_len": total_len,
        "bounds": (min_x, min_y, w, h),
        "drawing": drawing,
    }


def rasterize_vector(drawing: list[list[list[int]]], bounds: tuple[int, int, int, int], size: int = 32) -> np.ndarray | None:
    min_x, min_y, w, h = bounds
    img = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(img)
    pad = 3.0
    scale = (size - 2.0 * pad) / max(w, h)
    ox = (size - w * scale) / 2.0
    oy = (size - h * scale) / 2.0

    for xs, ys in drawing:
        if len(xs) == 0:
            continue
        if len(xs) == 1:
            px = (xs[0] - min_x) * scale + ox
            py = (ys[0] - min_y) * scale + oy
            draw.ellipse([px - 1, py - 1, px + 1, py + 1], fill=255)
        else:
            pts = [((x - min_x) * scale + ox, (y - min_y) * scale + oy) for x, y in zip(xs, ys)]
            draw.line(pts, fill=255, width=2)

    img = img.filter(ImageFilter.GaussianBlur(radius=1.2))
    arr = np.asarray(img, dtype=np.float32).ravel()
    norm = float(np.linalg.norm(arr))
    if norm < 1e-6:
        return None
    return arr / norm


def drawing_to_svg_paths(drawing: list[list[list[int]]]) -> list[str]:
    """Normalize strokes into `0 0 100 100` viewBox with 10px margin as smooth SVG paths."""
    pts_all: list[tuple[float, float]] = []
    raw_strokes: list[list[tuple[float, float]]] = []
    for xs, ys in drawing:
        if len(xs) == 0 or len(xs) != len(ys):
            continue
        stroke_pts = [(float(x), float(y)) for x, y in zip(xs, ys)]
        raw_strokes.append(stroke_pts)
        pts_all.extend(stroke_pts)

    if not pts_all:
        return []

    min_x = min(p[0] for p in pts_all)
    max_x = max(p[0] for p in pts_all)
    min_y = min(p[1] for p in pts_all)
    max_y = max(p[1] for p in pts_all)
    w = max(1.0, max_x - min_x)
    h = max(1.0, max_y - min_y)

    target = 80.0
    scale = target / max(w, h)
    offset_x = (100.0 - w * scale) / 2.0
    offset_y = (100.0 - h * scale) / 2.0

    paths: list[str] = []
    for stroke in raw_strokes:
        norm = [
            ((x - min_x) * scale + offset_x, (y - min_y) * scale + offset_y)
            for x, y in stroke
        ]
        # Preserve tiny dot strokes (eyes, seeds, chocolate chips) with round stroke-linecap
        if len(norm) == 1 or (
            len(norm) <= 4
            and max(math.hypot(p[0] - norm[0][0], p[1] - norm[0][1]) for p in norm) < 1.8
        ):
            px, py = norm[0]
            paths.append(f"M{px:.1f} {py:.1f}L{px + 0.1:.1f} {py:.1f}")
            continue

        simp = rdp(norm, 0.75)
        if len(simp) < 2:
            px, py = norm[0]
            paths.append(f"M{px:.1f} {py:.1f}L{px + 0.1:.1f} {py:.1f}")
            continue

        if len(simp) == 2:
            paths.append(f"M{simp[0][0]:.1f} {simp[0][1]:.1f}L{simp[1][0]:.1f} {simp[1][1]:.1f}")
            continue

        parts = [f"M{simp[0][0]:.1f} {simp[0][1]:.1f}"]
        for i in range(1, len(simp) - 1):
            cx, cy = simp[i]
            nx, ny = simp[i + 1]
            mx = (cx + nx) / 2.0
            my = (cy + ny) / 2.0
            parts.append(f"Q{cx:.1f} {cy:.1f} {mx:.1f} {my:.1f}")
        lx, ly = simp[-1]
        parts.append(f"L{lx:.1f} {ly:.1f}")
        paths.append("".join(parts))

    return paths


def select_variants(
    candidates: list[dict[str, Any]],
    category: str,
    override_ids: list[str] | None = None,
) -> tuple[list[list[str]], list[dict[str, Any]]]:
    """
    Rank candidates by cosine similarity to category raster archetype within
    a rich completeness band, return 3 selected variants + top-6 candidate info.
    """
    valid: list[dict[str, Any]] = []
    for cand in candidates:
        st = stroke_stats(cand["drawing"], category)
        if st is None:
            continue
        vec = rasterize_vector(cand["drawing"], st["bounds"])
        if vec is None:
            continue
        valid.append(
            {
                "key_id": str(cand.get("key_id", "")),
                "drawing": cand["drawing"],
                "num_strokes": st["num_strokes"],
                "total_len": st["total_len"],
                "vec": vec,
            }
        )

    if len(valid) < 6:
        # Ultra-sparse fallback
        top_items = [
            {
                "key_id": str(c.get("key_id", i)),
                "paths": drawing_to_svg_paths(c["drawing"]),
                "selected": i < 3,
            }
            for i, c in enumerate(candidates[:6])
        ]
        selected_paths = [t["paths"] for t in top_items[:3] if t["paths"]]
        return selected_paths, top_items

    lens = [v["total_len"] for v in valid]
    strokes = [v["num_strokes"] for v in valid]
    lo_len, hi_len = np.percentile(lens, [45, 92])
    lo_st, hi_st = np.percentile(strokes, [35, 90])

    # Archetype computed across ALL valid drawings in the category
    mean_vec = np.mean(np.stack([v["vec"] for v in valid]), axis=0)
    mean_vec /= float(np.linalg.norm(mean_vec)) + 1e-8

    scored: list[dict[str, Any]] = []
    for v in valid:
        in_band = (
            lo_len <= v["total_len"] <= hi_len
            and lo_st <= v["num_strokes"] <= max(hi_st, lo_st + 2)
        )
        if not in_band:
            continue
        sim = float(np.dot(v["vec"], mean_vec))
        detail_bonus = 0.05 * ((v["total_len"] - lo_len) / max(1.0, hi_len - lo_len))
        scored.append({**v, "score": sim + detail_bonus})

    if len(scored) < 6:
        scored = [
            {**v, "score": float(np.dot(v["vec"], mean_vec))}
            for v in valid
        ]

    scored.sort(key=lambda item: -item["score"])

    # Pick diverse top 6 candidates
    diverse_top6: list[dict[str, Any]] = []
    for cand in scored:
        if all(float(np.dot(cand["vec"], prev["vec"])) < 0.84 for prev in diverse_top6):
            diverse_top6.append(cand)
        if len(diverse_top6) >= 6:
            break
    for cand in scored:
        if len(diverse_top6) >= 6:
            break
        if cand["key_id"] not in {d["key_id"] for d in diverse_top6}:
            diverse_top6.append(cand)

    # Apply hand-curated overrides if present
    by_key = {str(c.get("key_id", "")): c for c in candidates}
    selected_drawings: list[dict[str, Any]] = []
    if override_ids:
        for oid in override_ids:
            if oid in by_key:
                selected_drawings.append(
                    {"key_id": oid, "drawing": by_key[oid]["drawing"]}
                )

    for cand in diverse_top6:
        if len(selected_drawings) >= 3:
            break
        if cand["key_id"] not in {s["key_id"] for s in selected_drawings}:
            selected_drawings.append({"key_id": cand["key_id"], "drawing": cand["drawing"]})

    selected_ids = {s["key_id"] for s in selected_drawings[:3]}
    selected_paths = [drawing_to_svg_paths(s["drawing"]) for s in selected_drawings[:3]]

    top6_meta: list[dict[str, Any]] = []
    seen_meta: set[str] = set()
    for s in selected_drawings[:3]:
        top6_meta.append(
            {
                "key_id": s["key_id"],
                "paths": drawing_to_svg_paths(s["drawing"]),
                "selected": True,
            }
        )
        seen_meta.add(s["key_id"])
    for cand in diverse_top6:
        if len(top6_meta) >= 6:
            break
        if cand["key_id"] not in seen_meta:
            top6_meta.append(
                {
                    "key_id": cand["key_id"],
                    "paths": drawing_to_svg_paths(cand["drawing"]),
                    "selected": cand["key_id"] in selected_ids,
                }
            )
            seen_meta.add(cand["key_id"])

    return selected_paths, top6_meta


def deterministic_voice_gender(word_id: str, idx: int) -> str:
    digest = hashlib.md5(f"{word_id}:{idx}".encode()).digest()[0]
    return "f" if (digest % 2 == 0) else "m"


def process_entry(
    idx_entry: tuple[int, dict[str, Any], dict[str, list[str]]],
) -> tuple[int, dict[str, Any], list[dict[str, Any]]]:
    idx, entry, overrides = idx_entry
    cat = entry["quickdraw"]
    candidates = fetch_candidates(cat)
    variants, top6 = select_variants(candidates, cat, overrides.get(entry["id"]))
    if len(variants) < 3:
        raise RuntimeError(f"Category '{cat}' ({entry['id']}) produced only {len(variants)} variants")

    compiled = {
        **entry,
        "voiceGender": deterministic_voice_gender(entry["id"], idx),
        "variants": variants,
    }
    return idx, compiled, top6


def main() -> None:
    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    overrides: dict[str, list[str]] = {}
    if OVERRIDES_PATH.exists():
        overrides = json.loads(OVERRIDES_PATH.read_text(encoding="utf-8"))

    print(f"Ranking Quick, Draw! sketches (archetype medoid, limit={CANDIDATE_LIMIT}) for {len(seed)} words...")
    results: list[dict[str, Any] | None] = [None] * len(seed)
    top6_map: dict[str, Any] = {}

    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = [
            pool.submit(process_entry, (i, entry, overrides))
            for i, entry in enumerate(seed)
        ]
        for fut in as_completed(futures):
            idx, item, top6 = fut.result()
            results[idx] = item
            top6_map[item["id"]] = {
                "en": item["en"],
                "quickdraw": item["quickdraw"],
                "candidates": top6,
            }
            print(f"  [{idx + 1}/{len(seed)}] {item['id']} ({item['quickdraw']}) -> 3 medoid variants")

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    TOP6_PATH.parent.mkdir(parents=True, exist_ok=True)
    TOP6_PATH.write_text(json.dumps(top6_map, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nWrote {len(results)} words to {OUT_PATH}")
    print(f"Wrote top-6 candidate cache to {TOP6_PATH}")


if __name__ == "__main__":
    main()
