#!/usr/bin/env python3
"""
Fetch 1-2 curated real-world reference photos per catalog noun via Wikipedia
& Wikimedia Commons open APIs, compress to <= 320px WebP thumbnails in
`public/photos/`, and save `scripts/.cache/photos-manifest.json`.
"""

from __future__ import annotations

import html
import io
import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

import requests
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SEED_PATH = ROOT / "scripts" / "vocab-seed.json"
CACHE_DIR = ROOT / "scripts" / ".cache"
PHOTOS_MANIFEST_PATH = CACHE_DIR / "photos-manifest.json"
PHOTOS_OUT_DIR = ROOT / "public" / "photos"

USER_AGENT = "BancoMatto/1.0 (https://github.com/banco-matto; educational Italian PWA)"
WIKI_API = "https://en.wikipedia.org/w/api.php"
COMMONS_API = "https://commons.wikimedia.org/w/api.php"

WIKI_TITLE_OVERRIDES: dict[str, str] = {
    "pizza": "Pizza",
    "mela": "Apple",
    "pane": "Bread",
    "gatto": "Cat",
    "cane": "Dog",
    "caffe": "Espresso",
    "ombrello": "Umbrella",
    "chiave": "Key_(lock)",
    "libro": "Book",
    "fragola": "Strawberry",
    "banana": "Banana",
    "chitarra": "Acoustic_guitar",
    "torta": "Cake",
    "gelato": "Gelato",
    "biscotto": "Cookie",
    "carota": "Carrot",
    "fungo": "Mushroom",
    "uva": "Grape",
    "pera": "Pear",
    "ananas": "Pineapple",
    "cipolla": "Onion",
    "patata": "Potato",
    "panino": "Sandwich",
    "ciambella": "Doughnut",
    "anguria": "Watermelon",
    "vino": "Wine",
    "pesce": "Goldfish",
    "tazza": "Mug",
    "macchina": "Car",
    "treno": "Train",
    "bicicletta": "Bicycle",
    "aereo": "Airplane",
    "casa": "House",
    "sedia": "Chair",
    "tavolo": "Table_(furniture)",
    "letto": "Bed",
    "divano": "Couch",
    "orologio": "Clock",
    "cappello": "Hat",
    "scarpa": "Shoe",
    "occhiali": "Glasses",
    "zaino": "Backpack",
    "candela": "Candle",
    "valigia": "Suitcase",
    "telefono": "Smartphone",
    "cucchiaio": "Spoon",
    "forchetta": "Fork",
    "matita": "Pencil",
    "giacca": "Jacket",
    "calzino": "Sock",
    "porta": "Door",
    "cuscino": "Pillow",
    "fiore": "Flower",
    "albero": "Tree",
    "sole": "Sun",
    "luna": "Moon",
    "stella": "Star",
    "nuvola": "Cloud",
    "uccello": "Bird",
    "coniglio": "Rabbit",
    "farfalla": "Butterfly",
    "rana": "Frog",
    "gufo": "Owl",
    "cavallo": "Horse",
    "pinguino": "Penguin",
    "astronave": "Spacecraft",
    "polpo": "Octopus",
    "pipistrello": "Bat",
    "lumaca": "Snail",
    "riccio": "Hedgehog",
    "fenicottero": "Flamingo",
    "sirena": "The_Little_Mermaid_(statue)",
    "drago": "Chinese_dragon",
    "corona": "Crown_(headwear)",
    "castello": "Castle",
    "balena": "Whale",
}

BAD_NAME_RE = re.compile(
    r"(logo|icon|diagram|map|flag|coat_of_arms|locator|chart|disambig|"
    r"signature|symbol|collage|commons-logo|ambox|question_book|"
    r"\.svg$|\.pdf$|\.djvu$|\.ogv$|\.webm$)",
    re.IGNORECASE,
)


def make_session() -> requests.Session:
    sess = requests.Session()
    sess.headers.update({"User-Agent": USER_AGENT})
    return sess


def api_get(
    sess: requests.Session, url: str, params: dict[str, Any]
) -> dict[str, Any] | None:
    for attempt in range(3):
        try:
            resp = sess.get(url, params=params, timeout=15)
            if resp.status_code in (429, 503):
                time.sleep(1.5 * (attempt + 1))
                continue
            resp.raise_for_status()
            return resp.json()
        except Exception:  # noqa: BLE001
            time.sleep(0.8 * (attempt + 1))
    return None


def strip_html(raw: str) -> str:
    txt = re.sub(r"<[^>]+>", " ", html.unescape(raw or ""))
    return re.sub(r"\s+", " ", txt).strip()


def format_attribution(extmeta: dict[str, Any] | None) -> str:
    if not extmeta:
        return "Wikimedia Commons"
    lic = strip_html(extmeta.get("LicenseShortName", {}).get("value", ""))
    artist = strip_html(extmeta.get("Artist", {}).get("value", ""))
    if artist and len(artist) > 42:
        artist = artist[:39].rstrip() + "…"
    parts = [p for p in (artist, lic) if p]
    return " · ".join(parts) if parts else "Wikimedia Commons"


def fetch_wikipedia_lead(
    sess: requests.Session, title: str
) -> list[tuple[str, str, str]]:
    """Return list of `(thumb_url, file_key, attribution)` from Wikipedia pageimage."""
    data = api_get(
        sess,
        WIKI_API,
        {
            "action": "query",
            "format": "json",
            "titles": title,
            "redirects": 1,
            "prop": "pageimages|imageinfo",
            "piprop": "thumbnail|name",
            "pithumbsize": 400,
        },
    )
    if not data:
        return []
    pages = data.get("query", {}).get("pages", {})
    out: list[tuple[str, str, str]] = []
    for page in pages.values():
        thumb = page.get("thumbnail", {}).get("source")
        fname = page.get("pageimage", "")
        if not thumb or BAD_NAME_RE.search(fname) or BAD_NAME_RE.search(thumb.split("?")[0]):
            continue
        attr = "Wikipedia / Wikimedia Commons"
        if fname:
            meta = api_get(
                sess,
                COMMONS_API,
                {
                    "action": "query",
                    "format": "json",
                    "titles": f"File:{fname}",
                    "prop": "imageinfo",
                    "iiprop": "extmetadata",
                },
            )
            if meta:
                mpages = meta.get("query", {}).get("pages", {})
                for mp in mpages.values():
                    ii = mp.get("imageinfo", [{}])
                    if ii:
                        attr = format_attribution(ii[0].get("extmetadata"))
        out.append((thumb, fname or thumb, attr))
    return out


def fetch_commons_photos(
    sess: requests.Session, query_text: str, limit: int = 2
) -> list[tuple[str, str, str]]:
    """Search Wikimedia Commons bitmap images for concrete real-world photos."""
    data = api_get(
        sess,
        COMMONS_API,
        {
            "action": "query",
            "format": "json",
            "generator": "search",
            "gsrnamespace": 6,
            "gsrsearch": f"filetype:bitmap {query_text}",
            "gsrlimit": 6,
            "prop": "imageinfo",
            "iiprop": "thumburl|url|mime|extmetadata",
            "iiurlwidth": 360,
        },
    )
    if not data:
        return []
    pages = data.get("query", {}).get("pages", {})
    results: list[tuple[str, str, str]] = []
    for page in sorted(pages.values(), key=lambda p: p.get("index", 999)):
        title = page.get("title", "")
        if BAD_NAME_RE.search(title):
            continue
        ii_list = page.get("imageinfo", [])
        if not ii_list:
            continue
        ii = ii_list[0]
        mime = ii.get("mime", "")
        if mime not in ("image/jpeg", "image/png", "image/webp"):
            continue
        url = ii.get("thumburl") or ii.get("url")
        if not url or BAD_NAME_RE.search(url.split("?")[0]):
            continue
        attr = format_attribution(ii.get("extmetadata"))
        results.append((url, title, attr))
        if len(results) >= limit:
            break
    return results


def download_and_compress_webp(
    sess: requests.Session, image_url: str, dest_path: Path
) -> bool:
    for attempt in range(3):
        try:
            resp = sess.get(image_url, timeout=20)
            if resp.status_code in (429, 503):
                time.sleep(1.5 * (attempt + 1))
                continue
            resp.raise_for_status()
            img = Image.open(io.BytesIO(resp.content))
            img = ImageOps.exif_transpose(img)
            if img.mode in ("RGBA", "LA", "P"):
                rgba = img.convert("RGBA")
                bg = Image.new("RGB", rgba.size, (250, 243, 227))
                bg.paste(rgba, mask=rgba.split()[3])
                img = bg
            elif img.mode != "RGB":
                img = img.convert("RGB")

            max_w = 320
            if img.width > max_w:
                new_h = max(1, round(img.height * (max_w / img.width)))
                img = img.resize((max_w, new_h), Image.Resampling.LANCZOS)

            dest_path.parent.mkdir(parents=True, exist_ok=True)
            img.save(dest_path, format="WEBP", quality=78, method=6)
            return dest_path.exists() and dest_path.stat().st_size > 200
        except Exception:  # noqa: BLE001
            time.sleep(0.8 * (attempt + 1))
    return False


def process_word(
    idx: int, entry: dict[str, Any], force_refresh: bool
) -> tuple[str, list[dict[str, str]]]:
    wid = entry["id"]
    sess = make_session()

    wiki_title = WIKI_TITLE_OVERRIDES.get(wid, entry["en"].replace(" ", "_").title())
    candidates = fetch_wikipedia_lead(sess, wiki_title)
    time.sleep(0.12)

    seen_keys = {c[1].lower() for c in candidates}
    if len(candidates) < 2:
        commons = fetch_commons_photos(sess, entry["en"], limit=4)
        for url, key, attr in commons:
            if key.lower() not in seen_keys and all(url != c[0] for c in candidates):
                candidates.append((url, key, attr))
                seen_keys.add(key.lower())
            if len(candidates) >= 2:
                break

    saved: list[dict[str, str]] = []
    for url, _key, attr in candidates[:3]:
        out_name = f"{wid}_{len(saved)}.webp"
        out_path = PHOTOS_OUT_DIR / out_name
        if not force_refresh and out_path.exists() and out_path.stat().st_size > 200:
            saved.append({"url": f"/photos/{out_name}", "attribution": attr})
        elif download_and_compress_webp(sess, url, out_path):
            saved.append({"url": f"/photos/{out_name}", "attribution": attr})
        if len(saved) >= 2:
            break

    print(f"  [{idx + 1}/76] {wid} ({entry['en']}) -> {len(saved)} photos")
    return wid, saved


def main() -> None:
    force_refresh = "--refresh" in sys.argv[1:]
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    PHOTOS_OUT_DIR.mkdir(parents=True, exist_ok=True)

    existing_manifest: dict[str, list[dict[str, str]]] = {}
    if not force_refresh and PHOTOS_MANIFEST_PATH.exists():
        existing_manifest = json.loads(PHOTOS_MANIFEST_PATH.read_text(encoding="utf-8"))

    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    to_fetch: list[tuple[int, dict[str, Any]]] = []

    for i, entry in enumerate(seed):
        wid = entry["id"]
        cached = existing_manifest.get(wid)
        if (
            not force_refresh
            and cached
            and len(cached) >= 1
            and all((ROOT / "public" / item["url"].lstrip("/")).exists() for item in cached)
        ):
            continue
        to_fetch.append((i, entry))

    manifest = dict(existing_manifest)
    if to_fetch:
        print(f"Fetching curated Wikimedia real-world photos for {len(to_fetch)} words...")
        with ThreadPoolExecutor(max_workers=4) as pool:
            futs = [
                pool.submit(process_word, i, entry, force_refresh)
                for i, entry in to_fetch
            ]
            for fut in as_completed(futs):
                wid, photos = fut.result()
                manifest[wid] = photos
    else:
        print("All 76 words already have cached real-world photos.")

    PHOTOS_MANIFEST_PATH.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    total_photos = sum(len(v) for v in manifest.values())
    missing = [w["id"] for w in seed if not manifest.get(w["id"])]
    print(f"\nSaved {total_photos} compressed WebP photos ({len(missing)} missing: {missing}).")


if __name__ == "__main__":
    main()
