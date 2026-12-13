#!/usr/bin/env python3
"""Mix Episode 1 stems with overlap, then mux a still + AAC for /watch."""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "audio" / "ep01"
DUR = json.loads((OUT / "durations.json").read_text())
LINES = json.loads((OUT / "lines.json").read_text())
STILL = ROOT / "public" / "newsroom-still.png"
FILM = ROOT / "public" / "episode-1-full.mp4"
MIX = OUT / "mix.m4a"


def ff(*args: str) -> None:
    subprocess.check_call(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args])


def layout() -> list[tuple[str, float, float]]:
    """(id, start, duration) accounting for interrupt overlap."""
    by_id = {row["id"]: row for row in DUR}
    t = 0.0
    placed: list[tuple[str, float, float]] = []
    for i, line in enumerate(LINES):
        dur = float(by_id[line["id"]]["durationSec"])
        start = t
        if i and line.get("interrupt") and line.get("overlapSec"):
            start = max(0.0, t - float(line["overlapSec"]))
        placed.append((line["id"], start, dur))
        t = start + dur
    return placed


def mix_audio(dest: Path) -> float:
    """Concat stems in rundown order. Overlap lives on the live desk, not the bake."""
    lst = dest.with_suffix(".concat.txt")
    lst.write_text("".join(f"file '{(OUT / f'{row['id']}.mp3').resolve()}'\n" for row in LINES))
    ff("-f", "concat", "-safe", "0", "-i", str(lst), "-c:a", "aac", "-b:a", "96k", str(dest))
    lst.unlink(missing_ok=True)
    placed = layout()
    return sum(d for _i, _s, d in placed)


def mux(still: Path, audio: Path, dest: Path, seconds: float) -> None:
    ff(
        "-loop",
        "1",
        "-i",
        str(still),
        "-i",
        str(audio),
        "-c:v",
        "libx264",
        "-tune",
        "stillimage",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-shortest",
        "-t",
        f"{seconds:.2f}",
        str(dest),
    )


if __name__ == "__main__":
    end = mix_audio(MIX)
    print(json.dumps({"mixSec": round(end, 1), "mix": str(MIX)}))
    if STILL.exists():
        mux(STILL, MIX, FILM, end)
        print(json.dumps({"film": str(FILM)}))
