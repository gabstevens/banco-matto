#!/usr/bin/env python3
"""
Render all 76 words × top-6 candidate sketches into 4 PNG audit sheets
(`/tmp/sketch_audit_1.png` .. `/tmp/sketch_audit_4.png`) with green borders
for the 3 currently selected variants and key_id labels for fast overrides.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SEED_PATH = ROOT / "scripts" / "vocab-seed.json"
TOP6_PATH = ROOT / "scripts" / ".cache" / "top6.json"


def sample_svg_path(d: str) -> list[tuple[float, float]]:
    tokens = re.findall(r"[MQL]|-?\d+(?:\.\d+)?", d)
    pts: list[tuple[float, float]] = []
    i = 0
    cmd = None
    cur = (0.0, 0.0)
    while i < len(tokens):
        if tokens[i] in ("M", "Q", "L"):
            cmd = tokens[i]
            i += 1
        if cmd == "M":
            cur = (float(tokens[i]), float(tokens[i + 1]))
            i += 2
            pts.append(cur)
        elif cmd == "L":
            cur = (float(tokens[i]), float(tokens[i + 1]))
            i += 2
            pts.append(cur)
        elif cmd == "Q":
            cx, cy = float(tokens[i]), float(tokens[i + 1])
            ex, ey = float(tokens[i + 2]), float(tokens[i + 3])
            i += 4
            sx, sy = cur
            for t in (0.25, 0.5, 0.75, 1.0):
                u = 1.0 - t
                x = u * u * sx + 2.0 * u * t * cx + t * t * ex
                y = u * u * sy + 2.0 * u * t * cy + t * t * ey
                pts.append((x, y))
            cur = (ex, ey)
    return pts


def main() -> None:
    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    top6 = json.loads(TOP6_PATH.read_text(encoding="utf-8"))

    per_sheet = 19
    for sheet_idx in range(4):
        chunk = seed[sheet_idx * per_sheet : (sheet_idx + 1) * per_sheet]
        row_h = 104
        w = 600
        h = len(chunk) * row_h + 12
        img = Image.new("RGB", (w, h), (250, 242, 228))
        draw = ImageDraw.Draw(img)

        for r, entry in enumerate(chunk):
            wid = entry["id"]
            info = top6[wid]
            oy = r * row_h + 6
            draw.rectangle([6, oy, w - 6, oy + row_h - 6], fill=(255, 250, 240), outline=(218, 200, 176))
            draw.text((12, oy + 4), f"{wid} ({entry['en']} / {entry['quickdraw']})", fill=(44, 29, 22))

            for ci, cand in enumerate(info["candidates"][:6]):
                bx = 12 + ci * 96
                by = oy + 20
                bw = 74
                outline = (58, 138, 62) if cand.get("selected") else (210, 194, 174)
                width = 2 if cand.get("selected") else 1
                draw.rectangle([bx, by, bx + bw, by + bw], fill=(255, 253, 247), outline=outline, width=width)
                for d in cand["paths"]:
                    pts = sample_svg_path(d)
                    scaled = [(bx + p[0] * (bw / 100.0), by + p[1] * (bw / 100.0)) for p in pts]
                    if len(scaled) >= 2:
                        draw.line(scaled, fill=(44, 29, 22), width=2, joint="curve")
                kid = cand["key_id"][-6:]
                draw.text((bx + 2, by + bw + 1), f"{ci}:{kid}", fill=(95, 72, 58))

        out_path = f"/tmp/sketch_audit_{sheet_idx + 1}.png"
        img.save(out_path)
        print(f"Saved {out_path}")


if __name__ == "__main__":
    main()
