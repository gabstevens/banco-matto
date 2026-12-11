#!/usr/bin/env python3
"""
Batch-generate Italian neural TTS audio (.mp3) for Story Vignettes (comics.ts)
using edge-tts, normalizing loudness and trimming leading silence with ffmpeg,
plus generating 0.72x pitch-preserved slow versions for learner playback.
"""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
COMICS_AUDIO_DIR = ROOT / "public" / "audio" / "comics"
CACHE_DIR = ROOT / "scripts" / ".cache"
MANIFEST_PATH = CACHE_DIR / "comics-tts-manifest.json"

CHARACTER_VOICES: dict[str, tuple[str, str, str]] = {
    "narrator": ("it-IT-GiuseppeMultilingualNeural", "-6%", "-2Hz"),
    "nonna-rosa": ("it-IT-IsabellaNeural", "-5%", "-3Hz"),
    "la-sindaca-bernardi": ("it-IT-ElsaNeural", "+4%", "+1Hz"),
    "la-professoressa-conti": ("it-IT-IsabellaNeural", "-2%", "+0Hz"),
    "marco-il-postino": ("it-IT-DiegoNeural", "+1%", "+2Hz"),
    "beppe-e-pippo": ("it-IT-GiuseppeMultilingualNeural", "+2%", "+3Hz"),
    "capitana-tonia": ("it-IT-ElsaNeural", "+3%", "+3Hz"),
    "elena-la-viaggiatrice": ("it-IT-IsabellaNeural", "-3%", "-1Hz"),
    "chef-lorenza": ("it-IT-ElsaNeural", "+2%", "+1Hz"),
    "zia-marta": ("it-IT-IsabellaNeural", "+3%", "+2Hz"),
    "capitan-salvo": ("it-IT-GiuseppeMultilingualNeural", "-5%", "-5Hz"),
    "sofia-e-luca": ("it-IT-ElsaNeural", "+0%", "+2Hz"),
}

CONCURRENCY = 6


def find_bun() -> str:
    bun = shutil.which("bun")
    if bun:
        return bun
    fallback = Path.home() / ".bun" / "bin" / "bun"
    if fallback.exists():
        return str(fallback)
    raise RuntimeError("Could not locate 'bun' executable to load src/data/comics.ts")


def load_comic_beats() -> list[dict]:
    bun_bin = find_bun()
    res = subprocess.run(
        [
            bun_bin,
            "-e",
            "import { COMIC_BEATS } from './src/data/comics.ts'; console.log(JSON.stringify(COMIC_BEATS));",
        ],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(res.stdout)


def content_digest(text: str, voice: str, rate: str, pitch: str) -> str:
    payload = f"{text}|{voice}|{rate}|{pitch}".encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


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


def make_slow_mp3(src_path: Path, dest_slow_path: Path) -> None:
    dest_slow_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_out = dest_slow_path.with_suffix(".tmp.mp3")
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-i",
        str(src_path),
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
    rate: str,
    pitch: str,
    dest_path: Path,
) -> None:
    async with sem:
        last_err: Exception | None = None
        for attempt in range(3):
            try:
                with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tf:
                    raw_path = Path(tf.name)
                try:
                    comm = edge_tts.Communicate(
                        text=text, voice=voice, rate=rate, pitch=pitch
                    )
                    await comm.save(str(raw_path))
                    await asyncio.to_thread(normalize_mp3, raw_path, dest_path)
                finally:
                    raw_path.unlink(missing_ok=True)
                return
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                await asyncio.sleep(1.2 * (attempt + 1))
        raise RuntimeError(
            f"Failed TTS for '{text}' ({dest_path.name}): {last_err}"
        )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Generate Italian neural TTS clips for Banco Matto story vignettes."
    )
    parser.add_argument(
        "--chapters",
        nargs="+",
        type=int,
        default=[1, 2],
        help="Chapter numbers to generate audio for (default: 1 2).",
    )
    parser.add_argument(
        "--all",
        action="store_true",
        help="Generate audio for all chapters (1-8).",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Regenerate clips even if manifest digest and file already match.",
    )
    return parser.parse_args()


async def main_async() -> None:
    args = parse_args()
    beats = load_comic_beats()
    target_chapters = (
        sorted({b["chapterId"] for b in beats}) if args.all else sorted(set(args.chapters))
    )
    selected_beats = [b for b in beats if b["chapterId"] in target_chapters]

    COMICS_AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    manifest: dict[str, str] = {}
    if MANIFEST_PATH.exists():
        try:
            manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            manifest = {}

    jobs: list[tuple[str, str, str, str, Path, Path, str]] = []
    expected_filenames: set[str] = set()

    for beat in selected_beats:
        beat_id = beat["id"]
        for panel in beat["panels"]:
            panel_id = panel["id"]

            if panel.get("narratorIt"):
                voice, rate, pitch = CHARACTER_VOICES["narrator"]
                norm_name = f"{beat_id}_{panel_id}_narrator.mp3"
                slow_name = f"{beat_id}_{panel_id}_narrator_slow.mp3"
                expected_filenames.add(norm_name)
                expected_filenames.add(slow_name)
                digest = content_digest(panel["narratorIt"], voice, rate, pitch)
                jobs.append(
                    (
                        panel["narratorIt"],
                        voice,
                        rate,
                        pitch,
                        COMICS_AUDIO_DIR / norm_name,
                        COMICS_AUDIO_DIR / slow_name,
                        digest,
                    )
                )

            speaker_voice = CHARACTER_VOICES.get(
                panel["speakerId"], CHARACTER_VOICES["nonna-rosa"]
            )
            voice, rate, pitch = speaker_voice
            norm_name = f"{beat_id}_{panel_id}_line.mp3"
            slow_name = f"{beat_id}_{panel_id}_line_slow.mp3"
            expected_filenames.add(norm_name)
            expected_filenames.add(slow_name)
            digest = content_digest(panel["italianLine"], voice, rate, pitch)
            jobs.append(
                (
                    panel["italianLine"],
                    voice,
                    rate,
                    pitch,
                    COMICS_AUDIO_DIR / norm_name,
                    COMICS_AUDIO_DIR / slow_name,
                    digest,
                )
            )

    sem = asyncio.Semaphore(CONCURRENCY)
    to_synth: list[tuple[str, str, str, str, Path, Path, str]] = []
    slow_only: list[tuple[Path, Path, str]] = []
    skipped = 0

    for item in jobs:
        text, voice, rate, pitch, norm_path, slow_path, digest = item
        norm_ok = (
            not args.force
            and norm_path.exists()
            and norm_path.stat().st_size > 1000
            and manifest.get(norm_path.name) == digest
        )
        slow_ok = (
            not args.force
            and slow_path.exists()
            and slow_path.stat().st_size > 1000
            and manifest.get(slow_path.name) == digest
        )
        if norm_ok and slow_ok:
            skipped += 1
        elif norm_ok:
            slow_only.append((norm_path, slow_path, digest))
        else:
            to_synth.append(item)

    print(
        f"Chapters {target_chapters}: {len(jobs)} normal+slow pairs "
        f"({len(to_synth)} to synthesize, {len(slow_only)} slow-only, {skipped} cached)."
    )

    done = 0

    async def synth_runner(
        text: str,
        voice: str,
        rate: str,
        pitch: str,
        norm_path: Path,
        slow_path: Path,
        digest: str,
    ) -> None:
        nonlocal done
        await synth_one(sem, text, voice, rate, pitch, norm_path)
        await asyncio.to_thread(make_slow_mp3, norm_path, slow_path)
        manifest[norm_path.name] = digest
        manifest[slow_path.name] = digest
        done += 1
        if done % 10 == 0 or done == len(to_synth):
            print(f"  Synthesized {done}/{len(to_synth)} pairs")

    if to_synth:
        await asyncio.gather(*(synth_runner(*j) for j in to_synth))

    if slow_only:
        await asyncio.gather(
            *(asyncio.to_thread(make_slow_mp3, src, dst) for src, dst, _ in slow_only)
        )
        for _, dst, digest in slow_only:
            manifest[dst.name] = digest

    # Remove orphaned files belonging to target chapters
    target_prefixes = tuple(f"comic-{ch}-" for ch in target_chapters)
    target_beat_prefixes = tuple(f"{b['id']}_" for b in selected_beats)
    removed = 0
    for existing in COMICS_AUDIO_DIR.glob("*.mp3"):
        belongs_to_target = existing.name.startswith(
            target_prefixes
        ) or existing.name.startswith(target_beat_prefixes)
        if belongs_to_target and existing.name not in expected_filenames:
            existing.unlink()
            manifest.pop(existing.name, None)
            removed += 1

    MANIFEST_PATH.write_text(
        json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    print(
        f"Finished: {len(expected_filenames)} clips active for chapters {target_chapters} "
        f"(removed {removed} orphaned clips)."
    )


if __name__ == "__main__":
    os.chdir(ROOT)
    asyncio.run(main_async())
