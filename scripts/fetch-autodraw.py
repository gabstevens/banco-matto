#!/usr/bin/env python3
"""
Fetch artist-drawn vector SVG stencils from Google's AutoDraw dataset
(`https://www.autodraw.com/assets/stencils.json`), prioritize the cohesive
`selman` collection, normalize all drawable primitives (`path`, `circle`,
`ellipse`, `line`, `rect`, `polyline`, `polygon`) into `#2C1E16` espresso-ink
SVG paths, write standalone `.svg` files into `public/stencils/`, and compile
`src/data/catalog.json` + `public/catalog.json`.
"""

from __future__ import annotations

import hashlib
import json
import re
import time
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import requests

ROOT = Path(__file__).resolve().parent.parent
SEED_PATH = ROOT / "scripts" / "vocab-seed.json"
CACHE_DIR = ROOT / "scripts" / ".cache" / "autodraw"
SVGS_CACHE_DIR = CACHE_DIR / "svgs"
STENCILS_OUT_DIR = ROOT / "public" / "stencils"
OUT_SRC_PATH = ROOT / "src" / "data" / "catalog.json"
OUT_PUB_PATH = ROOT / "public" / "catalog.json"

STENCILS_JSON_URL = "https://www.autodraw.com/assets/stencils.json"
PREFERRED_COLLECTIONS = ["selman", "Melia Tandiono", "Julia Melograna", "HAWRAF"]


def fetch_stencils_manifest() -> dict[str, list[dict[str, str]]]:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_file = CACHE_DIR / "stencils.json"
    if cache_file.exists():
        return json.loads(cache_file.read_text(encoding="utf-8"))

    resp = requests.get(STENCILS_JSON_URL, timeout=30)
    resp.raise_for_status()
    data = resp.json()
    cache_file.write_text(json.dumps(data), encoding="utf-8")
    return data


def fetch_svg_text(url: str) -> str:
    SVGS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = hashlib.md5(url.encode()).hexdigest() + ".svg"
    cache_file = SVGS_CACHE_DIR / safe_name
    if cache_file.exists():
        return cache_file.read_text(encoding="utf-8")

    for attempt in range(3):
        try:
            resp = requests.get(url, timeout=(10, 20))
            resp.raise_for_status()
            txt = resp.text
            cache_file.write_text(txt, encoding="utf-8")
            return txt
        except Exception:  # noqa: BLE001
            if attempt == 2:
                raise
            time.sleep(0.8 * (attempt + 1))
    raise RuntimeError(f"Failed to download {url}")


def parse_css_styles(root: ET.Element) -> dict[str, dict[str, str]]:
    """Parse `<style>` class rules inside an AutoDraw SVG."""
    styles: dict[str, dict[str, str]] = {}
    for el in root.iter():
        if el.tag.split("}")[-1] == "style" and el.text:
            # Handle grouped rules like `.st1,.st2{fill:none;stroke:#000...}`
            for match in re.finditer(r"([^{}]+)\{([^}]+)\}", el.text):
                selectors, body = match.group(1), match.group(2)
                props: dict[str, str] = {}
                for decl in body.split(";"):
                    if ":" in decl:
                        k, v = decl.split(":", 1)
                        props[k.strip().lower()] = v.strip()
                for sel in selectors.split(","):
                    sel_clean = sel.strip()
                    if sel_clean.startswith("."):
                        cls_name = sel_clean[1:]
                        styles.setdefault(cls_name, {}).update(props)
    return styles


def element_has_stroke(el: ET.Element, styles: dict[str, dict[str, str]]) -> bool:
    """Determine whether an SVG element represents an ink stroke vs. a fill-only backdrop."""
    # Inline attributes or style attribute
    inline_style = el.attrib.get("style", "")
    cls_attr = el.attrib.get("class", "")
    resolved: dict[str, str] = {}
    for cls in cls_attr.split():
        resolved.update(styles.get(cls, {}))
    for decl in inline_style.split(";"):
        if ":" in decl:
            k, v = decl.split(":", 1)
            resolved[k.strip().lower()] = v.strip()
    if "stroke" in el.attrib:
        resolved["stroke"] = el.attrib["stroke"]
    if "fill" in el.attrib:
        resolved["fill"] = el.attrib["fill"]

    stroke = resolved.get("stroke", "").lower()
    if stroke and stroke != "none":
        return True
    # Also allow tiny dark-filled eye dots if fill is dark (#000 / #231f20)
    fill = resolved.get("fill", "").lower()
    if fill in ("#000", "#000000", "#231f20", "#1d1d1b", "black"):
        return True
    return False


def primitive_to_path_d(el: ET.Element) -> str | None:
    """Convert any basic SVG geometry element into a clean SVG path `d` string."""
    tag = el.tag.split("}")[-1]
    if tag == "path":
        d = el.attrib.get("d", "").strip()
        return d if d else None
    if tag == "line":
        x1 = float(el.attrib.get("x1", 0))
        y1 = float(el.attrib.get("y1", 0))
        x2 = float(el.attrib.get("x2", 0))
        y2 = float(el.attrib.get("y2", 0))
        return f"M{x1:g} {y1:g}L{x2:g} {y2:g}"
    if tag == "circle":
        cx = float(el.attrib.get("cx", 0))
        cy = float(el.attrib.get("cy", 0))
        r = float(el.attrib.get("r", 0))
        if r <= 0:
            return None
        return (
            f"M{cx - r:g} {cy:g}"
            f"A{r:g} {r:g} 0 1 0 {cx + r:g} {cy:g}"
            f"A{r:g} {r:g} 0 1 0 {cx - r:g} {cy:g}Z"
        )
    if tag == "ellipse":
        cx = float(el.attrib.get("cx", 0))
        cy = float(el.attrib.get("cy", 0))
        rx = float(el.attrib.get("rx", 0))
        ry = float(el.attrib.get("ry", 0))
        if rx <= 0 or ry <= 0:
            return None
        return (
            f"M{cx - rx:g} {cy:g}"
            f"A{rx:g} {ry:g} 0 1 0 {cx + rx:g} {cy:g}"
            f"A{rx:g} {ry:g} 0 1 0 {cx - rx:g} {cy:g}Z"
        )
    if tag == "rect":
        x = float(el.attrib.get("x", 0))
        y = float(el.attrib.get("y", 0))
        w = float(el.attrib.get("width", 0))
        h = float(el.attrib.get("height", 0))
        if w <= 0 or h <= 0:
            return None
        return f"M{x:g} {y:g}H{x + w:g}V{y + h:g}H{x:g}Z"
    if tag in ("polyline", "polygon"):
        raw = el.attrib.get("points", "").strip()
        nums = [float(n) for n in re.findall(r"-?\d+(?:\.\d+)?", raw)]
        if len(nums) < 4:
            return None
        parts = [f"M{nums[0]:g} {nums[1]:g}"]
        for i in range(2, len(nums) - 1, 2):
            parts.append(f"L{nums[i]:g} {nums[i + 1]:g}")
        if tag == "polygon":
            parts.append("Z")
        return "".join(parts)
    return None


def extract_svg_paths(svg_text: str) -> tuple[str, float, list[str]]:
    """Return `(viewBox, strokeWidth, paths)` normalized for crisp `#2C1E16` ink."""
    root = ET.fromstring(svg_text)
    view_box = root.attrib.get("viewBox", "0 0 1920 1920").strip()
    vb_parts = [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", view_box)]
    vb_w = vb_parts[2] if len(vb_parts) >= 4 else 1920.0
    stroke_width = round(max(2.4, vb_w * 0.031), 1)

    styles = parse_css_styles(root)
    primitives = {"path", "circle", "ellipse", "line", "rect", "polyline", "polygon"}

    # Prefer explicit `STROKES` element/group when present
    strokes_root: ET.Element | None = None
    for el in root.iter():
        if el.attrib.get("id") == "STROKES":
            strokes_root = el
            break

    paths: list[str] = []
    if strokes_root is not None:
        if strokes_root.tag.split("}")[-1] in primitives:
            d = primitive_to_path_d(strokes_root)
            if d:
                paths.append(d)
        else:
            for child in strokes_root.iter():
                if child.tag.split("}")[-1] in primitives:
                    d = primitive_to_path_d(child)
                    if d:
                        paths.append(d)

    if not paths:
        for el in root.iter():
            if el.tag.split("}")[-1] in primitives and element_has_stroke(el, styles):
                d = primitive_to_path_d(el)
                if d:
                    paths.append(d)

    # Final fallback: pick all non-white-backdrop paths if collection used filled outlines
    if not paths:
        for el in root.iter():
            if el.tag.split("}")[-1] in primitives:
                d = primitive_to_path_d(el)
                if d and el.attrib.get("class") != "st0":
                    paths.append(d)

    return view_box, stroke_width, paths


def write_standalone_svg(
    out_path: Path, view_box: str, stroke_width: float, paths: list[str]
) -> None:
    path_els = "\n  ".join(
        f'<path d="{d}" fill="none" stroke="#2C1E16" stroke-width="{stroke_width}" '
        f'stroke-linecap="round" stroke-linejoin="round" />'
        for d in paths
    )
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_box}">\n'
        f"  {path_els}\n"
        f"</svg>\n"
    )
    out_path.write_text(svg, encoding="utf-8")


def pick_autodraw_urls(
    entry: dict[str, Any], manifest: dict[str, list[dict[str, str]]]
) -> list[str]:
    """Select up to 8 distinct stencil URLs: `selman` variants first (0..2), then other artists."""
    search_keys: list[str] = []
    for k in [entry["en"], entry["quickdraw"], *entry.get("synonyms", [])]:
        k_low = k.strip().lower()
        if k_low and k_low not in search_keys:
            search_keys.append(k_low)

    primary_keys: list[str] = []
    for k in [entry["en"], entry["quickdraw"]]:
        k_low = k.strip().lower()
        if k_low and k_low not in primary_keys:
            primary_keys.append(k_low)

    picked_urls: list[str] = []
    seen_urls: set[str] = set()

    # Pass 1: keep cohesive `selman` variants first (indices 0..2 for gameplay slips)
    for key in search_keys:
        for item in manifest.get(key, []):
            if item.get("collection") == "selman" and item["src"] not in seen_urls:
                picked_urls.append(item["src"])
                seen_urls.add(item["src"])
                if len(picked_urls) >= 3:
                    break
        if picked_urls:
            break

    # Pass 2: gather additional artist variants on the primary word key(s) up to 8 total
    for key in primary_keys:
        items = manifest.get(key, [])
        if not items:
            continue
        for coll in PREFERRED_COLLECTIONS:
            for item in items:
                if item.get("collection") == coll and item["src"] not in seen_urls:
                    picked_urls.append(item["src"])
                    seen_urls.add(item["src"])
                    if len(picked_urls) >= 8:
                        return picked_urls
        for item in items:
            if item["src"] not in seen_urls:
                picked_urls.append(item["src"])
                seen_urls.add(item["src"])
                if len(picked_urls) >= 8:
                    return picked_urls

    # Pass 3: if still < 3 (e.g. primary key was sparse), fall back to synonym keys
    if len(picked_urls) < 3:
        for key in search_keys:
            for item in manifest.get(key, []):
                if item["src"] not in seen_urls:
                    picked_urls.append(item["src"])
                    seen_urls.add(item["src"])
                    if len(picked_urls) >= 8:
                        return picked_urls

    return picked_urls


def deterministic_voice_gender(word_id: str, idx: int) -> str:
    digest = hashlib.md5(f"{word_id}:{idx}".encode()).digest()[0]
    return "f" if (digest % 2 == 0) else "m"


def process_entry(
    idx: int, entry: dict[str, Any], manifest: dict[str, list[dict[str, str]]]
) -> tuple[int, dict[str, Any]]:
    urls = pick_autodraw_urls(entry, manifest)
    if not urls:
        raise RuntimeError(f"No AutoDraw stencils found for {entry['id']} ({entry['en']})")

    variants: list[list[str]] = []
    variant_vbs: list[str] = []
    variant_sws: list[float] = []
    stencil_paths: list[str] = []

    for url in urls[:8]:
        svg_text = fetch_svg_text(url)
        vb, sw, paths = extract_svg_paths(svg_text)
        if not paths:
            continue
        variants.append(paths)
        variant_vbs.append(vb)
        variant_sws.append(sw)
        rel_name = f"{entry['id']}_{len(stencil_paths)}.svg"
        write_standalone_svg(STENCILS_OUT_DIR / rel_name, vb, sw, paths)
        stencil_paths.append(f"/stencils/{rel_name}")

    while len(variants) < 3:
        variants.append(variants[0])
        variant_vbs.append(variant_vbs[0])
        variant_sws.append(variant_sws[0])

    compiled = {
        **entry,
        "voiceGender": deterministic_voice_gender(entry["id"], idx),
        "viewBox": variant_vbs[0],
        "strokeWidth": variant_sws[0],
        "variantViewBoxes": variant_vbs,
        "variantStrokeWidths": variant_sws,
        "stencils": stencil_paths,
        "variants": variants,
    }
    return idx, compiled


def main() -> None:
    STENCILS_OUT_DIR.mkdir(parents=True, exist_ok=True)
    for stale_svg in STENCILS_OUT_DIR.glob("*.svg"):
        stale_svg.unlink()
    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    manifest = fetch_stencils_manifest()
    print(f"Fetching Google AutoDraw artist stencils for {len(seed)} words...")

    results: list[dict[str, Any] | None] = [None] * len(seed)
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = [
            pool.submit(process_entry, i, entry, manifest)
            for i, entry in enumerate(seed)
        ]
        for fut in as_completed(futures):
            idx, item = fut.result()
            results[idx] = item
            print(
                f"  [{idx + 1}/{len(seed)}] {item['id']} ({item['en']}) -> "
                f"{len(item['variants'])} AutoDraw variants ({len(item['variants'][0])} paths)"
            )

    OUT_SRC_PATH.parent.mkdir(parents=True, exist_ok=True)
    serialized = json.dumps(results, ensure_ascii=False, indent=2)
    OUT_SRC_PATH.write_text(serialized, encoding="utf-8")
    OUT_PUB_PATH.write_text(serialized, encoding="utf-8")
    print(f"\nWrote {len(results)} AutoDraw words to {OUT_SRC_PATH} and {OUT_PUB_PATH}")


if __name__ == "__main__":
    main()
