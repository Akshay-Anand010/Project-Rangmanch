#!/usr/bin/env python3
"""Bake Episode 1: overlapping Hindi stems + lip-synced newsroom film.

The live desk already overlaps in the browser. This bake must too — concat
stems made /watch a still photo with a news-read. Audio is adelay+amix.
Video is camera cuts (wide / CU / split) over Wav2Lip talk clips.
"""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "audio" / "ep01"
DUR = json.loads((OUT / "durations.json").read_text())
LINES = json.loads((OUT / "lines.json").read_text())
EPISODE = json.loads((ROOT / "public" / "episode-1.json").read_text())
STILL = ROOT / "public" / "newsroom-still.png"
FILM = ROOT / "public" / "episode-1-full.mp4"
MIX = OUT / "mix.m4a"


def ff(*args: str) -> None:
    subprocess.check_call(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args])


def layout() -> list[dict]:
    """Wall-clock placement with barge-in overlap."""
    by_id = {row["id"]: row for row in DUR}
    beats = {b["id"]: b for b in EPISODE["beats"]}
    t = 0.0
    placed: list[dict] = []
    for i, line in enumerate(LINES):
        dur = float(by_id[line["id"]]["durationSec"])
        start = t
        if i and line.get("interrupt") and line.get("overlapSec"):
            start = max(0.0, t - float(line["overlapSec"]))
        beat = beats.get(line["id"], {})
        cite = ""
        if beat.get("citations"):
            cite = beat["citations"][0].get("onScreen") or ""
        placed.append(
            {
                "id": line["id"],
                "speaker": line["speaker"],
                "start": start,
                "dur": dur,
                "interrupt": bool(line.get("interrupt")),
                "caption": beat.get("caption") or beat.get("lowerThird") or "",
                "lowerThird": beat.get("lowerThird") or "",
                "cite": cite,
            }
        )
        t = start + dur
    return placed


def mix_audio(dest: Path) -> float:
    placed = layout()
    end = max(p["start"] + p["dur"] for p in placed)
    script = dest.with_suffix(".filter.txt")
    lines = []
    for i, p in enumerate(placed):
        delay = int(round(p["start"] * 1000))
        lines.append(
            f"[{i}:a]aformat=sample_fmts=fltp:sample_rates=24000:channel_layouts=mono,"
            f"adelay={delay}|{delay},asetpts=PTS-STARTPTS[a{i}];"
        )
    mix_in = "".join(f"[a{i}]" for i in range(len(placed)))
    lines.append(
        f"{mix_in}amix=inputs={len(placed)}:duration=longest:dropout_transition=0:normalize=0,"
        "highpass=f=70,acompressor=threshold=-18dB:ratio=1.6:attack=8:release=80:makeup=1,"
        "loudnorm=I=-16:TP=-1.5:LRA=11[aout]"
    )
    script.write_text("".join(lines) + "\n")
    cmd: list[str] = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
    for p in placed:
        cmd += ["-i", str((OUT / f"{p['id']}.mp3").resolve())]
    cmd += ["-filter_complex_script", str(script), "-map", "[aout]", "-c:a", "aac", "-b:a", "160k", str(dest)]
    subprocess.check_call(cmd)
    script.unlink(missing_ok=True)
    return end


def mux_still(still: Path, audio: Path, dest: Path, seconds: float) -> None:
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
    placed = layout()
    end = mix_audio(MIX)
    print(json.dumps({"mixSec": round(end, 1), "clips": len(placed), "mix": str(MIX)}, ensure_ascii=False))
    import talking_heads as th

    th.ensure_models()
    th.composite_episode(placed, MIX, FILM, still_out=STILL)
    print(json.dumps({"film": str(FILM), "bytes": FILM.stat().st_size, "still": str(STILL)}))
