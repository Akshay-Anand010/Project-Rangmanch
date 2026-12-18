#!/usr/bin/env python3
"""Episode 1 Hindi stems — conversational UP-belt, not broadcast TTS.

Edge custom SSML is rejected by the service, so this script *implements the
same controls* phrase by phrase: <break> as silence, <prosody> as rate/pitch
jitter, breath as a short inhale, human pace as slow neural + formant shift.

Voices are synthetic. Not clones of public figures. No Yogi/Shah impersonation.
"""

from __future__ import annotations

import asyncio
import json
import os
import random
import re
import subprocess
import tempfile
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "audio" / "ep01"
LINES = OUT / "lines.json"
CACHE = Path(tempfile.gettempdir()) / "rangmanch-voice-cache"
FORCE = os.environ.get("FORCE_VOICES", "0").lower() in {"1", "true", "yes"}

# Distinct Hindi neural seats. Formant is a small asetrate shift so five
# people do not collapse into two newscasters. Belt is documentation for
# the written line; the model catalog has no Purvanchal/Awadh/Braj SKU.
VOICES = {
    "director": {  # Lucknow desk · Awadh — live host, not a news-read
        "voice": "hi-IN-MadhurNeural",
        "rate": -4,
        "pitch": -3,
        "formant": 0.97,
        "belt": "awadh",
    },
    "kavita": {  # Awadh / household Hindi, still in the room
        "voice": "hi-IN-SwaraNeural",
        "rate": -10,
        "pitch": -2,
        "formant": 0.98,
        "belt": "awadh",
    },
    "sameer": {  # clipped Lucknow copy desk, jumps in
        "voice": "hi-IN-MadhurNeural",
        "rate": 0,
        "pitch": 6,
        "formant": 1.035,
        "belt": "awadh",
    },
    "aditya": {  # measured Braj / west, still conversational
        "voice": "hi-IN-MadhurNeural",
        "rate": -8,
        "pitch": -1,
        "formant": 0.945,
        "belt": "braj",
    },
    "neelam": {  # Purvanchal energy, not parody
        "voice": "hi-IN-SwaraNeural",
        "rate": 2,
        "pitch": 7,
        "formant": 1.045,
        "belt": "purvanchal",
    },
}

PHRASE_SPLIT = re.compile(r"(?<=[।?!…])\s+")


def probe_sec(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    )
    return float(out.strip())


def run_ffmpeg(args: list[str]) -> None:
    subprocess.check_call(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args])


def make_silence(dest: Path, ms: int) -> None:
    run_ffmpeg(["-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", f"{ms / 1000:.3f}", str(dest)])


def make_breath(dest: Path, seed: int) -> None:
    rng = random.Random(seed)
    dur = rng.uniform(0.11, 0.19)
    vol = rng.uniform(-28.0, -22.5)
    hp = rng.randint(650, 900)
    lp = rng.randint(2600, 3400)
    run_ffmpeg(
        [
            "-f",
            "lavfi",
            "-i",
            f"anoisesrc=duration={dur:.3f}:color=pink:sample_rate=24000,highpass=f={hp},lowpass=f={lp},volume={vol:.1f}dB",
            "-t",
            f"{dur:.3f}",
            str(dest),
        ]
    )


def split_phrases(text: str) -> list[str]:
    text = text.replace("...", "…")
    raw = [p.strip() for p in PHRASE_SPLIT.split(text) if p.strip()]
    merged: list[str] = []
    for part in raw or [text.strip()]:
        words = part.split()
        # Keep desk punches. Only glue a 1–2 word tag ("209।", "403।") onto the last clause.
        if merged and len(words) <= 2 and not part.endswith(("?", "!")):
            merged[-1] = f"{merged[-1]} {part}"
        else:
            merged.append(part)
    phrases: list[str] = []
    for part in merged:
        words = part.split()
        if len(words) <= 18:
            phrases.append(part)
            continue
        buf: list[str] = []
        for chunk in re.split(r"(?<=[,;])\s+", part):
            trial = (" ".join(buf + [chunk])).strip()
            if buf and len(trial.split()) > 16:
                phrases.append(" ".join(buf).strip())
                buf = [chunk]
            else:
                buf.append(chunk)
        if buf:
            phrases.append(" ".join(buf).strip())
    return [p for p in phrases if p]


def rate_str(pct: int) -> str:
    return f"{pct:+d}%".replace("+", "+") if pct != 0 else "+0%"


def pitch_str(hz: int) -> str:
    return f"{hz:+d}Hz"


async def synth_phrase(text: str, voice: str, rate: int, pitch: int, dest: Path) -> None:
    last_err: Exception | None = None
    for attempt in range(6):
        try:
            comm = edge_tts.Communicate(text, voice, rate=rate_str(rate), pitch=pitch_str(pitch))
            await comm.save(str(dest))
            if dest.stat().st_size > 800:
                last_err = None
                break
            last_err = RuntimeError("tiny audio")
        except Exception as err:  # noqa: BLE001 — retry transient Edge closes
            last_err = err
            await asyncio.sleep(1.2 * (attempt + 1))
    if last_err is not None:
        raise last_err


def humanize(src: Path, dest: Path, formant: float, live: float = 1.0) -> None:
    # Pitch/timbre without changing tempo, then a mild compressor so it sits
    # in a room instead of a news-read chain. `live` is extra atempo (panel energy).
    f = max(0.92, min(1.08, formant))
    atempo = (1.0 / f) * max(1.0, min(1.18, live))
    # atempo only accepts 0.5–2.0
    filt = (
        f"asetrate=24000*{f:.4f},aresample=24000,atempo={atempo:.4f},"
        "highpass=f=80,lowpass=f=8500,"
        "acompressor=threshold=-18dB:ratio=1.8:attack=8:release=70:makeup=1.2,"
        "aecho=0.65:0.7:28:0.08,"
        "loudnorm=I=-16:TP=-1.5:LRA=11"
    )
    run_ffmpeg(["-i", str(src), "-af", filt, str(dest)])


def concat_wavs(parts: list[Path], dest: Path) -> None:
    lst = dest.with_suffix(".concat.txt")
    lines = []
    for p in parts:
        lines.append(f"file '{p}'")
    lst.write_text("\n".join(lines) + "\n")
    run_ffmpeg(["-f", "concat", "-safe", "0", "-i", str(lst), "-ar", "24000", "-ac", "1", str(dest)])
    lst.unlink(missing_ok=True)


async def synth_beat(beat: dict, tmp: Path) -> dict:
    speaker = beat["speaker"]
    cfg = VOICES[speaker]
    dest = OUT / f"{beat['id']}.mp3"
    phrases = split_phrases(beat["text"])
    rng = random.Random(f"{beat['id']}:{speaker}")
    interrupt = bool(beat.get("interrupt"))
    parts: list[Path] = []

    for i, phrase in enumerate(phrases):
        rate = cfg["rate"] + rng.randint(-2, 4)
        if interrupt and i == 0:
            rate += 10  # first overlap phrase barges in
        pitch = cfg["pitch"] + rng.randint(-1, 3)
        raw_mp3 = tmp / f"{beat['id']}_p{i}.mp3"
        raw = tmp / f"{beat['id']}_p{i}.wav"
        await synth_phrase(phrase, cfg["voice"], rate, pitch, raw_mp3)
        run_ffmpeg(
            [
                "-i",
                str(raw_mp3),
                "-ar",
                "24000",
                "-ac",
                "1",
                "-af",
                "silenceremove=start_periods=1:start_duration=0.05:start_threshold=-50dB,"
                "areverse,silenceremove=start_periods=1:start_duration=0.05:start_threshold=-50dB,areverse",
                str(raw),
            ]
        )
        parts.append(raw)

        last = i == len(phrases) - 1
        if last:
            continue
        # Live desk: tiny air, not a news-read pause.
        heavy = phrase.endswith(("।", "?", "!", "…"))
        gap_ms = rng.randint(90, 160) if heavy else rng.randint(40, 80)
        if interrupt and i == 0:
            gap_ms = rng.randint(20, 45)
        sil = tmp / f"{beat['id']}_s{i}.wav"
        make_silence(sil, gap_ms)
        parts.append(sil)
        if i % 6 == 2:
            br = tmp / f"{beat['id']}_b{i}.wav"
            make_breath(br, rng.randint(0, 10_000))
            parts.append(br)
        await asyncio.sleep(0.08)

    glued = tmp / f"{beat['id']}_glue.wav"
    concat_wavs(parts, glued)
    live = 1.02 if interrupt else 1.0
    humanize(glued, dest, float(cfg["formant"]), live=live)
    sec = probe_sec(dest)
    print(f"{beat['id']:4} {speaker:8} {cfg['belt']:11} {sec:6.1f}s  {len(phrases)}phr  {dest.name}", flush=True)
    return {
        "id": beat["id"],
        "speaker": beat["speaker"],
        "durationSec": round(sec, 2),
        "src": f"/audio/ep01/{beat['id']}.mp3",
        "phrases": len(phrases),
        "belt": cfg["belt"],
        "voice": cfg["voice"],
    }


async def main() -> None:
    import argparse

    p = argparse.ArgumentParser()
    p.add_argument("--ids", default="", help="comma beat ids to resynth (implies force on those)")
    args = p.parse_args()
    want = {x.strip() for x in args.ids.split(",") if x.strip()}

    OUT.mkdir(parents=True, exist_ok=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    beats = json.loads(LINES.read_text())
    durations = []
    with tempfile.TemporaryDirectory(prefix="rangmanch-tts-") as td:
        tmp = Path(td)
        for beat in beats:
            dest = OUT / f"{beat['id']}.mp3"
            force_this = FORCE or (bool(want) and beat["id"] in want)
            if not force_this and dest.exists() and dest.stat().st_size > 1000:
                sec = probe_sec(dest)
                print(f"{beat['id']:4} skip     {sec:6.1f}s  {dest.name}", flush=True)
                durations.append(
                    {
                        "id": beat["id"],
                        "speaker": beat["speaker"],
                        "durationSec": round(sec, 2),
                        "src": f"/audio/ep01/{beat['id']}.mp3",
                    }
                )
                continue
            if want and beat["id"] not in want:
                if dest.exists() and dest.stat().st_size > 1000:
                    sec = probe_sec(dest)
                    durations.append(
                        {
                            "id": beat["id"],
                            "speaker": beat["speaker"],
                            "durationSec": round(sec, 2),
                            "src": f"/audio/ep01/{beat['id']}.mp3",
                        }
                    )
                continue
            durations.append(await synth_beat(beat, tmp))
            await asyncio.sleep(0.12)
    (OUT / "durations.json").write_text(json.dumps(durations, ensure_ascii=False, indent=2) + "\n")
    total = sum(d["durationSec"] for d in durations)
    print(json.dumps({"clips": len(durations), "totalSec": round(total, 1), "force": FORCE, "ids": sorted(want)}, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
