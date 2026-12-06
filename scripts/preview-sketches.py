#!/usr/bin/env python3
"""Generate an HTML contact sheet to visually inspect all AutoDraw SVG variants."""

import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT / "src" / "data" / "catalog.json"
OUT_HTML = ROOT / "scripts" / "preview-sketches.html"


def main() -> None:
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    cards = []
    for item in catalog:
        vb = html.escape(item.get("viewBox", "0 0 1920 1920"))
        sw = item.get("strokeWidth", 60)
        svgs = []
        for variant in item["variants"]:
            paths = "".join(
                f'<path d="{html.escape(d)}" fill="none" stroke="#2C1E16" stroke-width="{sw}" '
                f'stroke-linecap="round" stroke-linejoin="round" />'
                for d in variant
            )
            svgs.append(f'<svg viewBox="{vb}" class="slip">{paths}</svg>')
        cards.append(
            f"""
            <div class="card {'matto' if item['matto'] else ''}">
              <div class="meta">
                <strong>{html.escape(item['articleDef'] + item['it'])}</strong>
                <span>{html.escape(item['en'])}</span>
              </div>
              <div class="row">{''.join(svgs)}</div>
            </div>
            """
        )

    doc = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Banco Matto — AutoDraw Stencil Sheet ({len(catalog)} words)</title>
  <style>
    body {{ font-family: system-ui, sans-serif; background: #faf2e4; color: #2c1e16; padding: 20px; }}
    h1 {{ margin-bottom: 16px; }}
    .grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; }}
    .card {{ background: #fffaf0; border: 1.5px solid #d9c7af; border-radius: 14px; padding: 12px; }}
    .card.matto {{ border-color: #c45d3e; background: #fff5ef; }}
    .meta {{ display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 8px; gap: 8px; }}
    .meta span {{ color: #7a6254; }}
    .row {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }}
    .slip {{ width: 100%; aspect-ratio: 1; background: #FAF3E3; border: 1px solid #eadcc9; border-radius: 10px; }}
  </style>
</head>
<body>
  <h1>Banco Matto AutoDraw Stencils ({len(catalog)} words × 3 variants)</h1>
  <div class="grid">{''.join(cards)}</div>
</body>
</html>
"""
    OUT_HTML.write_text(doc, encoding="utf-8")
    print(f"Wrote contact sheet to {OUT_HTML}")


if __name__ == "__main__":
    main()
