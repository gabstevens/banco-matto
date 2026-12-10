#!/usr/bin/env python3
"""
Batch-generate Italian neural TTS audio (.mp3) for every vocabulary item
(request phrase + standalone word) and customer reaction phrases using edge-tts,
then normalize loudness and trim leading silence with ffmpeg.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT / "src" / "data" / "catalog.json"
INFINITIVES_PATH = ROOT / "src" / "data" / "infinitives.ts"
WORD_DETAILS_PATH = ROOT / "src" / "data" / "wordDetails.json"
WORDS_AUDIO_DIR = ROOT / "public" / "audio" / "words"
PHRASES_AUDIO_DIR = ROOT / "public" / "audio" / "phrases"
EXAMPLES_AUDIO_DIR = ROOT / "public" / "audio" / "examples"

VOICES = {
    "f": ["it-IT-ElsaNeural", "it-IT-IsabellaNeural"],
    "m": ["it-IT-DiegoNeural", "it-IT-GiuseppeMultilingualNeural"],
}

PHRASES = [
    ("grazie", "Grazie mille!"),
    ("perfetto", "Perfetto!"),
    ("bravo", "Bellissimo, grazie!"),
    ("matto", "Che meraviglia! Proprio quello!"),
    ("wrong_1", "Mamma mia, non è questo!"),
    ("wrong_2", "Aspetta, non cercavo questo!"),
    ("walkoff", "Pazienza, torno dopo!"),
]

STAGE_2_PLURAL_IDS = [
    "pizza", "mela", "gatto", "cane", "ombrello", "chiave", "libro", "fragola",
    "banana", "chitarra", "torta", "gelato", "biscotto", "carota", "fungo", "pera",
    "patata", "panino", "ciambella", "tazza", "macchina", "cappello", "scarpa", "fiore",
]

STAGE_3_PAIRS = [
    # Temperature: caldo
    ("caffe", "caldo"), ("pizza", "caldo"), ("pane", "caldo"), ("torta", "caldo"), ("panino", "caldo"), ("tazza", "caldo"),
    # Temperature: freddo
    ("gelato", "freddo"), ("vino", "freddo"), ("pizza", "freddo"), ("caffe", "freddo"), ("torta", "freddo"),
    # Colors: rosso, blu, giallo, verde
    ("macchina", "rosso"), ("macchina", "blu"), ("macchina", "giallo"), ("macchina", "verde"),
    ("ombrello", "rosso"), ("ombrello", "blu"), ("ombrello", "giallo"), ("ombrello", "verde"),
    ("mela", "rosso"), ("mela", "verde"),
    ("cappello", "rosso"), ("cappello", "blu"), ("cappello", "giallo"),
    ("scarpa", "rosso"), ("scarpa", "blu"),
    ("fiore", "rosso"), ("fiore", "giallo"),
    ("libro", "rosso"), ("libro", "blu"),
    ("tazza", "rosso"), ("tazza", "blu"),
    ("casa", "rosso"), ("casa", "giallo"),
    ("bicicletta", "rosso"), ("bicicletta", "blu"), ("bicicletta", "verde"),
    # Colors: nero, bianco
    ("gatto", "nero"), ("cappello", "nero"), ("scarpa", "nero"), ("giacca", "nero"), ("cane", "nero"),
    ("tazza", "bianco"), ("casa", "bianco"), ("coniglio", "bianco"), ("nuvola", "bianco"), ("gatto", "bianco"),
    # Size: grande, piccolo
    ("pizza", "grande"), ("casa", "grande"), ("albero", "grande"), ("gatto", "grande"), ("torta", "grande"),
    ("rana", "piccolo"), ("uccello", "piccolo"), ("cane", "piccolo"), ("fiore", "piccolo"), ("tazza", "piccolo"),
    # Condition: rotto, sporco, nuovo, vecchio
    ("ombrello", "rotto"), ("orologio", "rotto"), ("sedia", "rotto"), ("tazza", "rotto"), ("telefono", "rotto"),
    ("scarpa", "sporco"), ("macchina", "sporco"), ("calzino", "sporco"), ("giacca", "sporco"), ("tavolo", "sporco"),
    ("macchina", "nuovo"), ("scarpa", "nuovo"), ("telefono", "nuovo"), ("bicicletta", "nuovo"), ("zaino", "nuovo"),
    ("libro", "vecchio"), ("casa", "vecchio"), ("orologio", "vecchio"), ("cappello", "vecchio"), ("chitarra", "vecchio"),
]

STAGE_3_PLURAL_ADJ_ORDERS = [
    ("caffe", 2, "caldo"),
    ("mela", 2, "rosso"),
    ("mela", 3, "verde"),
    ("gelato", 2, "freddo"),
    ("scarpa", 2, "sporco"),
    ("libro", 2, "vecchio"),
    ("gatto", 2, "nero"),
    ("fiore", 3, "giallo"),
    ("tazza", 2, "bianco"),
    ("pizza", 2, "caldo"),
]

ADJ_FORMS = {
    "rosso": ("rosso", "rossa", "rossi", "rosse"),
    "blu": ("blu", "blu", "blu", "blu"),
    "verde": ("verde", "verde", "verdi", "verdi"),
    "giallo": ("giallo", "gialla", "gialli", "gialle"),
    "nero": ("nero", "nera", "neri", "nere"),
    "bianco": ("bianco", "bianca", "bianchi", "bianche"),
    "grande": ("grande", "grande", "grandi", "grandi"),
    "piccolo": ("piccolo", "piccola", "piccoli", "piccole"),
    "caldo": ("caldo", "calda", "caldi", "calde"),
    "freddo": ("freddo", "fredda", "freddi", "fredde"),
    "rotto": ("rotto", "rotta", "rotti", "rotte"),
    "sporco": ("sporco", "sporca", "sporchi", "sporche"),
    "nuovo": ("nuovo", "nuova", "nuovi", "nuove"),
    "vecchio": ("vecchio", "vecchia", "vecchi", "vecchie"),
}

CONCURRENCY = 8


def load_infinitives() -> list[dict]:
    if not INFINITIVES_PATH.exists():
        return []
    text = INFINITIVES_PATH.read_text(encoding="utf-8")
    blocks = re.split(r"\n  \{\n", text)
    items: list[dict] = []
    for blk in blocks[1:]:
        id_m = re.search(r"id:\s*'([^']+)'", blk)
        it_m = re.search(r"it:\s*'([^']+)'", blk)
        vg_m = re.search(r"voiceGender:\s*'([mf])'", blk)
        mf_m = re.search(r"modalFrames:\s*\[([^\]]+)\]", blk)
        if not (id_m and it_m and vg_m and mf_m):
            continue
        frames = re.findall(r"'([^']+)'", mf_m.group(1))
        items.append(
            {
                "id": id_m.group(1),
                "it": it_m.group(1),
                "voiceGender": vg_m.group(1),
                "modalFrames": frames,
            }
        )
    return items


def pick_voice(gender: str, seed_key: str) -> str:
    pool = VOICES[gender]
    idx = hashlib.md5(seed_key.encode()).digest()[0] % len(pool)
    return pool[idx]


def normalize_mp3(src_path: Path, dest_path: Path) -> None:
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_out = dest_path.with_suffix(".tmp.mp3")
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-i",
        str(src_path),
        "-af",
        "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,loudnorm=I=-16:TP=-1.5:LRA=11",
        "-ac",
        "1",
        "-ar",
        "24000",
        "-b:a",
        "56k",
        str(tmp_out),
    ]
    subprocess.run(cmd, check=True)
    shutil.move(str(tmp_out), str(dest_path))


def make_slow_mp3(src_req_path: Path, dest_slow_path: Path) -> None:
    if dest_slow_path.exists() and dest_slow_path.stat().st_size > 1000:
        return
    dest_slow_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_out = dest_slow_path.with_suffix(".tmp.mp3")
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-i",
        str(src_req_path),
        "-af",
        "atempo=0.72",
        "-ac",
        "1",
        "-ar",
        "24000",
        "-b:a",
        "56k",
        str(tmp_out),
    ]
    subprocess.run(cmd, check=True)
    shutil.move(str(tmp_out), str(dest_slow_path))


async def synth_one(
    sem: asyncio.Semaphore,
    text: str,
    voice: str,
    dest_path: Path,
    rate: str = "-4%",
) -> None:
    if dest_path.exists() and dest_path.stat().st_size > 1000:
        return

    async with sem:
        last_err: Exception | None = None
        for attempt in range(3):
            try:
                with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tf:
                    raw_path = Path(tf.name)
                try:
                    comm = edge_tts.Communicate(text=text, voice=voice, rate=rate)
                    await comm.save(str(raw_path))
                    await asyncio.to_thread(normalize_mp3, raw_path, dest_path)
                finally:
                    raw_path.unlink(missing_ok=True)
                return
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                await asyncio.sleep(1.2 * (attempt + 1))
        raise RuntimeError(f"Failed TTS for '{text}' ({dest_path.name}): {last_err}")


async def main_async() -> None:
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    infinitives = load_infinitives()
    WORDS_AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    PHRASES_AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    EXAMPLES_AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    sem = asyncio.Semaphore(CONCURRENCY)
    jobs: list[tuple[str, str, Path]] = []
    slow_pairs: list[tuple[Path, Path]] = []

    for item in catalog:
        # Dictionary solo word uses word's default voiceGender
        word_voice = pick_voice(item.get("voiceGender", "f"), item["id"])
        word_path = WORDS_AUDIO_DIR / f"{item['id']}_word.mp3"
        word_text = f"{item['articleDef']}{item['it']}"
        jobs.append((word_text, word_voice, word_path))
        slow_pairs.append((word_path, WORDS_AUDIO_DIR / f"{item['id']}_word_slow.mp3"))

        # Customer request clips are generated in BOTH female and male voices
        req_text = item["requestCarrier"]
        for gender in ("f", "m"):
            voice = pick_voice(gender, item["id"])
            req_path = WORDS_AUDIO_DIR / f"{item['id']}_req_{gender}.mp3"
            jobs.append((req_text, voice, req_path))
            slow_pairs.append((req_path, WORDS_AUDIO_DIR / f"{item['id']}_slow_{gender}.mp3"))

    for inf in infinitives:
        word_voice = pick_voice(inf["voiceGender"], inf["id"])
        word_path = WORDS_AUDIO_DIR / f"{inf['id']}_word.mp3"
        jobs.append((inf["it"], word_voice, word_path))
        slow_pairs.append((word_path, WORDS_AUDIO_DIR / f"{inf['id']}_word_slow.mp3"))

        for frame_idx, frame_text in enumerate(inf["modalFrames"]):
            for gender in ("f", "m"):
                voice = pick_voice(gender, inf["id"])
                if frame_idx == 0:
                    req_path = WORDS_AUDIO_DIR / f"{inf['id']}_req_{gender}.mp3"
                    slow_path = WORDS_AUDIO_DIR / f"{inf['id']}_slow_{gender}.mp3"
                else:
                    req_path = WORDS_AUDIO_DIR / f"{inf['id']}_m{frame_idx}_req_{gender}.mp3"
                    slow_path = WORDS_AUDIO_DIR / f"{inf['id']}_m{frame_idx}_slow_{gender}.mp3"
                jobs.append((frame_text, voice, req_path))
                slow_pairs.append((req_path, slow_path))

    by_id = {item["id"]: item for item in catalog}

    for wid in STAGE_2_PLURAL_IDS:
        item = by_id[wid]
        if item.get("uncountable") or wid == "occhiali":
            continue
        for gender in ("f", "m"):
            voice = pick_voice(gender, wid)
            for qty, num_word in ((2, "due"), (3, "tre"), (4, "quattro")):
                pl_req = WORDS_AUDIO_DIR / f"{wid}_pl{qty}_{gender}.mp3"
                jobs.append((f"Vorrei {num_word} {item['pluralIt']}!", voice, pl_req))
                slow_pairs.append((pl_req, WORDS_AUDIO_DIR / f"{wid}_pl{qty}_slow_{gender}.mp3"))

    for wid, adj_id in STAGE_3_PAIRS:
        item = by_id[wid]
        adj_word = ADJ_FORMS[adj_id][1 if item["gender"] == "f" else 0]
        for gender in ("f", "m"):
            voice = pick_voice(gender, wid)
            adj_req = WORDS_AUDIO_DIR / f"{wid}_adj_{adj_id}_{gender}.mp3"
            jobs.append((f"Vorrei {item['articleIndef']}{item['it']} {adj_word}!", voice, adj_req))
            slow_pairs.append((adj_req, WORDS_AUDIO_DIR / f"{wid}_adj_{adj_id}_slow_{gender}.mp3"))

    for wid, qty, adj_id in STAGE_3_PLURAL_ADJ_ORDERS:
        item = by_id[wid]
        if item.get("uncountable") or wid == "occhiali":
            continue
        adj_word = ADJ_FORMS[adj_id][3 if item["gender"] == "f" else 2]
        num_word = {2: "due", 3: "tre", 4: "quattro"}[qty]
        for gender in ("f", "m"):
            voice = pick_voice(gender, wid)
            pl_adj_req = WORDS_AUDIO_DIR / f"{wid}_pl{qty}_adj_{adj_id}_{gender}.mp3"
            jobs.append((f"Vorrei {num_word} {item['pluralIt']} {adj_word}!", voice, pl_adj_req))
            slow_pairs.append((pl_adj_req, WORDS_AUDIO_DIR / f"{wid}_pl{qty}_adj_{adj_id}_slow_{gender}.mp3"))

    for adj_id, (ms, fs, _mp, _fp) in ADJ_FORMS.items():
        voice = VOICES["f"][0]
        spoken = f"{ms}, {fs}" if ms != fs else ms
        adj_word_path = WORDS_AUDIO_DIR / f"adj_{adj_id}_word.mp3"
        jobs.append((spoken, voice, adj_word_path))
        slow_pairs.append((adj_word_path, WORDS_AUDIO_DIR / f"adj_{adj_id}_word_slow.mp3"))

    if WORD_DETAILS_PATH.exists():
        word_details = json.loads(WORD_DETAILS_PATH.read_text(encoding="utf-8"))
        for entry_id, detail in word_details.items():
            base_id = entry_id[4:] if entry_id.startswith("adj:") else entry_id
            word_item = by_id.get(base_id)
            voice = (
                pick_voice(word_item.get("voiceGender", "f"), base_id)
                if word_item
                else VOICES["f"][0]
            )
            for idx_ex, ex in enumerate(detail.get("exampleSentences", [])):
                clip_rel = ex.get("audioClip")
                if not clip_rel:
                    continue
                clip_path = ROOT / "public" / clip_rel.lstrip("/")
                # Prefer deterministic alternate voice on ex1 for lively variety
                ex_voice = (
                    VOICES["m" if idx_ex % 2 == 1 and not word_item else word_item.get("voiceGender", "f") if word_item else "f"][0]
                    if idx_ex > 0
                    else voice
                )
                jobs.append((ex["it"], ex_voice, clip_path))

    for key, text in PHRASES:
        for gender in ("f", "m"):
            voice = VOICES[gender][0]
            jobs.append((text, voice, PHRASES_AUDIO_DIR / f"{key}_{gender}.mp3"))

    print(f"Generating/verifying {len(jobs)} Italian audio clips...")
    done = 0

    async def runner(text: str, voice: str, dest: Path) -> None:
        nonlocal done
        await synth_one(sem, text, voice, dest)
        done += 1
        if done % 20 == 0 or done == len(jobs):
            print(f"  Progress: {done}/{len(jobs)} clips ready")

    await asyncio.gather(*(runner(t, v, p) for t, v, p in jobs))

    # Generate pitch-preserved 0.72x slow clips for the "Come?" bell
    slow_tasks = [
        asyncio.to_thread(make_slow_mp3, src_p, dst_p)
        for src_p, dst_p in slow_pairs
    ]
    await asyncio.gather(*slow_tasks)

    expected_word_files = {p for _, _, p in jobs if p.parent == WORDS_AUDIO_DIR} | {
        dst_p for _, dst_p in slow_pairs if dst_p.parent == WORDS_AUDIO_DIR
    }
    removed = 0
    for existing in WORDS_AUDIO_DIR.glob("*.mp3"):
        if existing not in expected_word_files:
            existing.unlink()
            removed += 1

    print(
        f"All {len(jobs)} TTS clips + {len(slow_pairs)} slow 0.72x clips ready "
        f"(cleaned {removed} stale ungendered clips)."
    )


if __name__ == "__main__":
    asyncio.run(main_async())
