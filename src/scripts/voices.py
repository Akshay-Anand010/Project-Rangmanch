#!/usr/bin/env python3
"""Generate Hindi neural TTS stems for Episode 1. No secrets. Voices are synthetic, not clones of public figures."""

from __future__ import annotations

import asyncio
import json
import subprocess
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "audio" / "ep01"
LINES = OUT / "lines.json"

VOICES = {
    "director": {"voice": "hi-IN-MadhurNeural", "rate": "-8%"},
    "kavita": {"voice": "hi-IN-SwaraNeural", "rate": "-12%"},
    "sameer": {"voice": "hi-IN-MadhurNeural", "rate": "+10%"},
    "aditya": {"voice": "hi-IN-MadhurNeural", "rate": "-4%"},
    "neelam": {"voice": "hi-IN-SwaraNeural", "rate": "+8%"},
}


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


async def synth_one(beat: dict) -> dict:
    cfg = VOICES[beat["speaker"]]
    dest = OUT / f"{beat['id']}.mp3"
    last_err: Exception | None = None
    for attempt in range(5):
        try:
            comm = edge_tts.Communicate(beat["text"], cfg["voice"], rate=cfg["rate"])
            await comm.save(str(dest))
            last_err = None
            break
        except Exception as err:  # noqa: BLE001 — retry transient Edge closes
            last_err = err
            await asyncio.sleep(1.5 * (attempt + 1))
    if last_err is not None:
        raise last_err
    sec = probe_sec(dest)
    print(f"{beat['id']:4} {beat['speaker']:8} {sec:6.1f}s  {dest.name}", flush=True)
    return {"id": beat["id"], "speaker": beat["speaker"], "durationSec": round(sec, 2), "src": f"/audio/ep01/{beat['id']}.mp3"}


async def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    beats = json.loads(LINES.read_text())
    durations = []
    for beat in beats:
        dest = OUT / f"{beat['id']}.mp3"
        if dest.exists() and dest.stat().st_size > 1000:
            sec = probe_sec(dest)
            print(f"{beat['id']:4} skip     {sec:6.1f}s  {dest.name}", flush=True)
            durations.append({"id": beat["id"], "speaker": beat["speaker"], "durationSec": round(sec, 2), "src": f"/audio/ep01/{beat['id']}.mp3"})
            continue
        durations.append(await synth_one(beat))
        await asyncio.sleep(0.4)
    (OUT / "durations.json").write_text(json.dumps(durations, ensure_ascii=False, indent=2) + "\n")
    total = sum(d["durationSec"] for d in durations)
    print(json.dumps({"clips": len(durations), "totalSec": round(total, 1)}, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
