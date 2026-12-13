#!/usr/bin/env python3
"""Lip-sync original fictional panelists with a published Wav2Lip-class ONNX model.

Speech stays the UP-belt Hindi stems already on main (Azure neural, phrase-paced).
This script does not impersonate living politicians. Portraits are original.

Models (published, downloaded on first run):
  - instant-high/wav2lip-onnx-256  (Kedreamix/Linly-Talker 256 checkpoint)
  - OpenCV YuNet face detector     (landmarks for blink)

Whisper-vaani is ASR/STT, not a talking-head model; it is not used here.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

import cv2
import librosa
import numpy as np
import onnxruntime as ort
from scipy import signal
from tqdm import tqdm

ROOT = Path(__file__).resolve().parents[2]
AVATAR = ROOT / "public" / "avatars"
AUDIO = ROOT / "public" / "audio" / "ep01"
TALK = AVATAR / "talk"
IDLE = AVATAR / "idle"
YUNET = ROOT / "tools" / "models" / "face_detection_yunet_2023mar.onnx"
CACHE = Path.home() / ".cache" / "rangmanch"
WAV2LIP_URL = "https://github.com/instant-high/wav2lip-onnx-256/releases/download/v1.0.0/wav2lip_256.onnx"
YUNET_URL = "https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx"

FPS = 12.5
IMG_SIZE = 256
MEL_STEP = 16
SR = 16000
SEATS = ["kavita", "sameer", "director", "aditya", "neelam"]
NAMES = {
    "kavita": "कविता",
    "sameer": "समीर",
    "director": "एंकर",
    "aditya": "आदित्य",
    "neelam": "नीलम",
}
# Look bias in degrees (positive = rotate toward stage right / viewer's right).
LOOK0 = {"kavita": 10, "sameer": 6, "director": 0, "aditya": -6, "neelam": -10}

# Wav2Lip mel hparams (original repo).
N_FFT, HOP, WIN = 800, 200, 800
N_MELS, FMIN, FMAX = 80, 55, 7600
PREEMPH, MIN_DB, REF_DB, MAX_ABS = 0.97, -100, 20, 4.0

_MEL_BASIS = None
_W2L = None
_YUNET = None


def ensure_models() -> Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    onnx = CACHE / "wav2lip_256.onnx"
    if not onnx.exists() or onnx.stat().st_size < 1_000_000:
        tmp = Path("/tmp/wav2lip/checkpoints/wav2lip_256.onnx")
        if tmp.exists() and tmp.stat().st_size > 1_000_000:
            onnx.write_bytes(tmp.read_bytes())
        else:
            print("Downloading wav2lip_256.onnx …", flush=True)
            urllib.request.urlretrieve(WAV2LIP_URL, onnx)
    if not YUNET.exists():
        YUNET.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(YUNET_URL, YUNET)
    return onnx


def w2l_session() -> ort.InferenceSession:
    global _W2L
    if _W2L is None:
        so = ort.SessionOptions()
        so.intra_op_num_threads = max(1, os.cpu_count() or 4)
        so.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        _W2L = ort.InferenceSession(str(ensure_models()), sess_options=so, providers=["CPUExecutionProvider"])
    return _W2L


def yunet_detect(bgr: np.ndarray) -> np.ndarray:
    """Largest YuNet face: x,y,w,h + 5 landmarks + score."""
    global _YUNET
    h, w = bgr.shape[:2]
    if _YUNET is None:
        _YUNET = cv2.FaceDetectorYN.create(str(YUNET), "", (w, h), 0.55, 0.3, 5000)
    _YUNET.setInputSize((w, h))
    _, faces = _YUNET.detect(bgr)
    if faces is None or len(faces) == 0:
        raise RuntimeError("no face")
    areas = faces[:, 2] * faces[:, 3]
    return faces[int(np.argmax(areas))]


def melspectrogram(wav: np.ndarray) -> np.ndarray:
    global _MEL_BASIS
    emp = signal.lfilter([1, -PREEMPH], [1], wav)
    spec = np.abs(librosa.stft(y=emp, n_fft=N_FFT, hop_length=HOP, win_length=WIN))
    if _MEL_BASIS is None:
        _MEL_BASIS = librosa.filters.mel(sr=SR, n_fft=N_FFT, n_mels=N_MELS, fmin=FMIN, fmax=FMAX)
    mel = np.dot(_MEL_BASIS, spec)
    min_level = np.exp(MIN_DB / 20 * np.log(10))
    db = 20 * np.log10(np.maximum(min_level, mel)) - REF_DB
    return np.clip((2 * MAX_ABS) * ((db - MIN_DB) / (-MIN_DB)) - MAX_ABS, -MAX_ABS, MAX_ABS)


def load_wav(path: Path, max_sec: float | None = None) -> np.ndarray:
    wav, _ = librosa.load(str(path), sr=SR, duration=max_sec)
    if np.max(np.abs(wav)) < 1e-4:
        wav = wav + 1e-4 * np.random.randn(*wav.shape)
    return wav.astype(np.float32)


def face_crop(bgr: np.ndarray, face: np.ndarray) -> tuple[np.ndarray, tuple[int, int, int, int]]:
    h, w = bgr.shape[:2]
    x, y, fw, fh = face[:4]
    pad_y2 = int(fh * 0.18)
    pad_x = int(fw * 0.08)
    x1 = max(0, int(x - pad_x))
    y1 = max(0, int(y - int(fh * 0.08)))
    x2 = min(w, int(x + fw + pad_x))
    y2 = min(h, int(y + fh + pad_y2))
    return bgr[y1:y2, x1:x2], (y1, y2, x1, x2)


def blink_lid(frame: np.ndarray, face: np.ndarray, amount: float) -> None:
    """Soft lid, idle only. Never paint over talk frames — Wav2Lip already moves the face."""
    if amount <= 0.25:
        return
    eyes = [(face[4], face[5]), (face[6], face[7])]
    fw = float(face[2])
    rx = max(5, int(fw * 0.055))
    ry = max(2, int(fw * 0.012 + amount * fw * 0.018))
    nx, ny = int(face[8]), int(face[9])
    patch = frame[max(0, ny - 6) : ny + 6, max(0, nx - 6) : nx + 6]
    color = tuple(int(c) for c in np.median(patch.reshape(-1, 3), axis=0)) if patch.size else (90, 80, 70)
    overlay = frame.copy()
    for ex, ey in eyes:
        cv2.ellipse(overlay, (int(ex), int(ey) + 1), (rx, ry), 0, 0, 360, color, -1)
    cv2.addWeighted(overlay, 0.55 * amount, frame, 1.0 - 0.55 * amount, 0, frame)


def blink_amount(t: float, seed: float) -> float:
    period = 3.1 + (seed % 1.7)
    phase = (t + seed * 0.37) % period
    if phase < 0.07:
        return phase / 0.07
    if phase < 0.14:
        return 1.0 - (phase - 0.07) / 0.07
    # rare double blink
    if 0.22 < phase < 0.30:
        p = phase - 0.22
        return p / 0.04 if p < 0.04 else 1.0 - (p - 0.04) / 0.04
    return 0.0


def warp_live(frame: np.ndarray, t: float, speaking: bool, look_deg: float, seed: float) -> np.ndarray:
    h, w = frame.shape[:2]
    breathe = 1.0 + 0.006 * math.sin(t * 2.1 + seed)
    nod = (0.9 * math.sin(t * 6.2 + seed) if speaking else 0.45 * math.sin(t * 1.4 + seed))
    sway = 0.55 * math.sin(t * 0.9 + seed * 2) + look_deg * 0.08
    lean = 1.1 if speaking else 0.0
    M = cv2.getRotationMatrix2D((w / 2, h * 0.42), sway + nod * 0.15, breathe)
    M[0, 2] += lean * (1 if look_deg >= 0 else -1) * 0.4
    M[1, 2] += nod * 0.35
    out = cv2.warpAffine(frame, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return out


def mux(video: Path, audio: Path | None, dest: Path, fps: float = FPS, crf: int = 20) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-y", "-i", str(video)]
    if audio:
        cmd += ["-i", str(audio), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", str(crf), "-preset", "fast", "-c:a", "aac", "-b:a", "160k", "-shortest"]
    else:
        cmd += ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", str(max(crf, 22)), "-preset", "fast", "-an"]
    cmd += ["-r", str(fps), "-movflags", "+faststart", str(dest)]
    subprocess.check_call(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def wav2lip_frames(portrait: np.ndarray, wav: np.ndarray, fps: float = FPS) -> list[np.ndarray]:
    face = yunet_detect(portrait)
    crop, (y1, y2, x1, x2) = face_crop(portrait, face)
    mel = melspectrogram(wav)
    chunks = []
    step = 80.0 / fps
    i = 0
    while True:
        start = int(i * step)
        if start + MEL_STEP > mel.shape[1]:
            chunks.append(mel[:, mel.shape[1] - MEL_STEP :])
            break
        chunks.append(mel[:, start : start + MEL_STEP])
        i += 1
    session = w2l_session()
    face_r = cv2.resize(crop, (IMG_SIZE, IMG_SIZE))
    frames: list[np.ndarray] = []
    for chunk in tqdm(chunks, desc="wav2lip", leave=False):
        img = face_r.copy()
        masked = img.copy()
        masked[IMG_SIZE // 2 :] = 0
        stacked = np.concatenate([masked, img], axis=2).astype(np.float32) / 255.0
        video = stacked.transpose(2, 0, 1)[None, ...]
        mel_in = chunk.astype(np.float32)[None, None, ...]
        pred = session.run(None, {"mel_spectrogram": mel_in, "video_frames": video})[0][0]
        pred = (pred.transpose(1, 2, 0) * 255.0).clip(0, 255).astype(np.uint8)
        pred = cv2.resize(pred, (x2 - x1, y2 - y1))
        canvas = portrait.copy()
        roi = canvas[y1:y2, x1:x2]
        hh, ww = pred.shape[:2]
        mask = np.zeros((hh, ww), np.float32)
        cv2.ellipse(mask, (ww // 2, int(hh * 0.68)), (int(ww * 0.36), int(hh * 0.28)), 0, 0, 360, 1.0, -1)
        mask = cv2.GaussianBlur(mask, (51, 51), 0)
        # Match mouth lighting to the still so the paste is not a grey patch.
        ref = roi[int(hh * 0.55) : int(hh * 0.9), int(ww * 0.25) : int(ww * 0.75)]
        if ref.size:
            scale = (np.median(ref.reshape(-1, 3), axis=0) + 1) / (np.median(pred[int(hh * 0.55) : int(hh * 0.9), int(ww * 0.25) : int(ww * 0.75)].reshape(-1, 3), axis=0) + 1)
            pred = np.clip(pred.astype(np.float32) * scale, 0, 255).astype(np.uint8)
        m = mask[..., None]
        blended = pred.astype(np.float32) * m + roi.astype(np.float32) * (1.0 - m)
        canvas[y1:y2, x1:x2] = blended.clip(0, 255).astype(np.uint8)
        frames.append(canvas)
    return frames


def write_avi(frames: list[np.ndarray], path: Path, fps: float = FPS) -> None:
    h, w = frames[0].shape[:2]
    path.parent.mkdir(parents=True, exist_ok=True)
    wr = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*"MJPG"), fps, (w, h))
    for f in frames:
        wr.write(f)
    wr.release()


def load_portrait(speaker: str) -> np.ndarray:
    portrait = cv2.imread(str(AVATAR / f"{speaker}.jpg"))
    if portrait is None:
        raise SystemExit(f"missing portrait {speaker}")
    h, w = portrait.shape[:2]
    if h > 640:
        scale = 640 / h
        portrait = cv2.resize(portrait, (int(w * scale), 640))
    return portrait


def make_idle(speaker: str) -> Path:
    dest = IDLE / f"{speaker}.mp4"
    if dest.exists() and dest.stat().st_size > 10_000:
        return dest
    portrait = load_portrait(speaker)
    face = yunet_detect(portrait)
    seed = float(SEATS.index(speaker))
    n = int(FPS * 4)
    frames = []
    for i in range(n):
        t = i / FPS
        fr = portrait.copy()
        blink_lid(fr, face, blink_amount(t, seed))
        fr = warp_live(fr, t, False, LOOK0[speaker], seed)
        frames.append(fr)
    tmp = Path("/tmp") / f"idle-{speaker}.avi"
    write_avi(frames, tmp)
    mux(tmp, None, dest)
    tmp.unlink(missing_ok=True)
    return dest


def make_talk(beat_id: str, speaker: str, audio: Path, max_sec: float | None = None) -> Path:
    dest = TALK / f"{beat_id}.mp4"
    if dest.exists() and dest.stat().st_size > 20_000 and max_sec is None:
        return dest
    portrait = load_portrait(speaker)
    wav = load_wav(audio, max_sec=max_sec)
    raw = wav2lip_frames(portrait, wav)
    seed = float(SEATS.index(speaker))
    frames = []
    for i, base in enumerate(raw):
        t = i / FPS
        frames.append(warp_live(base, t, True, LOOK0[speaker], seed))
    tmp = Path("/tmp") / f"talk-{beat_id}.avi"
    write_avi(frames, tmp)
    wav_path = Path("/tmp") / f"talk-{beat_id}.wav"
    import soundfile as sf

    sf.write(wav_path, wav, SR)
    mux(tmp, wav_path, dest)
    tmp.unlink(missing_ok=True)
    wav_path.unlink(missing_ok=True)
    return dest


FONT = "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf"


def _text(img: np.ndarray, text: str, xy: tuple[int, int], size: int, fill: tuple[int, int, int], center: bool = False) -> np.ndarray:
    from PIL import Image, ImageDraw, ImageFont

    pil = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    draw = ImageDraw.Draw(pil)
    font = ImageFont.truetype(FONT, size)
    x, y = xy
    if center:
        box = draw.textbbox((0, 0), text, font=font)
        x -= (box[2] - box[0]) // 2
    draw.text((x, y), text, font=font, fill=fill)
    return cv2.cvtColor(np.array(pil), cv2.COLOR_RGB2BGR)


def draw_desk_bg(w: int = 1280, h: int = 720) -> np.ndarray:
    img = np.zeros((h, w, 3), dtype=np.uint8)
    img[:] = (13, 12, 8)
    cv2.rectangle(img, (70, 28), (w - 70, 150), (32, 20, 10), -1)
    cv2.rectangle(img, (78, 36), (w - 78, 142), (51, 32, 16), -1)
    img = _text(img, "आज का सवाल", (w // 2, 44), 18, (80, 190, 251), center=True)
    img = _text(img, "क्या 2027 का नक्शा चेहरे का है, या बूथ मशीन का?", (w // 2, 78), 26, (230, 240, 255), center=True)
    return img


def soft_spot(frame: np.ndarray, cx: int, cy: int, rx: int = 130, ry: int = 170) -> np.ndarray:
    yy, xx = np.ogrid[: frame.shape[0], : frame.shape[1]]
    mask = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
    alpha = np.clip(1.0 - mask, 0, 1).astype(np.float32) * 0.28
    glow = frame.astype(np.float32)
    glow[:, :, 0] += 40 * alpha
    glow[:, :, 1] += 90 * alpha
    glow[:, :, 2] += 140 * alpha
    return np.clip(glow, 0, 255).astype(np.uint8)


def resize_cover(img: np.ndarray, tw: int, th: int) -> np.ndarray:
    h, w = img.shape[:2]
    scale = max(tw / w, th / h)
    r = cv2.resize(img, (int(w * scale), int(h * scale)))
    y = max(0, (r.shape[0] - th) // 2)
    x = max(0, (r.shape[1] - tw) // 2)
    return r[y : y + th, x : x + tw]


def read_video_frame(cap: cv2.VideoCapture, idx: int) -> np.ndarray | None:
    cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
    ok, fr = cap.read()
    return fr if ok else None


def composite_proof(director_talk: Path, neelam_talk: Path, dest: Path) -> None:
    """20s desk: director speaks, Neelam overlaps, others listen with blink/head turns."""
    w, h = 1280, 720
    bg = draw_desk_bg(w, h)
    seat_w, seat_h = 236, 300
    xs = [36, 276, 522, 768, 1008]
    y0 = 168
    idle_caps = {s: cv2.VideoCapture(str(IDLE / f"{s}.mp4")) for s in SEATS}
    dir_cap = cv2.VideoCapture(str(director_talk))
    nee_cap = cv2.VideoCapture(str(neelam_talk))
    idle_n = {s: int(idle_caps[s].get(cv2.CAP_PROP_FRAME_COUNT) or 50) for s in SEATS}
    dir_n = int(dir_cap.get(cv2.CAP_PROP_FRAME_COUNT) or 1)
    nee_n = int(nee_cap.get(cv2.CAP_PROP_FRAME_COUNT) or 1)

    total = int(FPS * 20)
    overlap_start = int(FPS * 9.4)
    dir_end = int(FPS * 12.0)
    tmp = Path("/tmp/proof-desk.avi")
    wr = cv2.VideoWriter(str(tmp), cv2.VideoWriter_fourcc(*"MJPG"), FPS, (w, h))
    for i in range(total):
        t = i / FPS
        frame = bg.copy()
        live = []
        if i < dir_end:
            live.append("director")
        if i >= overlap_start:
            live.append("neelam")
        focus = "neelam" if "neelam" in live and i >= overlap_start + 8 else ("director" if "director" in live else "director")
        focus_i = SEATS.index(focus)
        for si, seat in enumerate(SEATS):
            speaking = seat in live
            if seat == "director" and speaking:
                src = read_video_frame(dir_cap, min(i, dir_n - 1))
            elif seat == "neelam" and speaking:
                src = read_video_frame(nee_cap, min(max(0, i - overlap_start), nee_n - 1))
            else:
                src = read_video_frame(idle_caps[seat], i % idle_n[seat])
            if src is None:
                src = cv2.imread(str(AVATAR / f"{seat}.jpg"))
            look = LOOK0[seat] + (focus_i - si) * 4.5
            covered = resize_cover(src, seat_w, seat_h)
            # Talk clips already have head motion; idle gets a light look-at warp.
            if not speaking:
                covered = warp_live(covered, t, False, look, float(si))
            src = covered
            x, y = xs[si], y0
            if speaking:
                frame = soft_spot(frame, x + seat_w // 2, y + 90)
            roi = frame[y : y + seat_h, x : x + seat_w]
            if roi.shape[:2] == src.shape[:2]:
                frame[y : y + seat_h, x : x + seat_w] = src
            if speaking:
                cv2.circle(frame, (x + seat_w // 2, y + 14), 5, (90, 220, 130), -1)
        pts = np.array([[0, 520], [1280, 500], [1280, 720], [0, 720]], np.int32)
        cv2.fillConvexPoly(frame, pts, (42, 32, 22))
        cv2.fillConvexPoly(frame, np.array([[40, 512], [1240, 494], [1220, 528], [60, 546]], np.int32), (88, 70, 42))
        for si, seat in enumerate(SEATS):
            frame = _text(frame, NAMES[seat], (xs[si] + seat_w // 2, y0 + seat_h + 8), 22, (244, 239, 230), center=True)
        frame = _text(frame, "रंगमंच", (w // 2, 575), 26, (168, 195, 232), center=True)
        cv2.rectangle(frame, (18, 12), (78, 36), (28, 28, 185), -1)
        cv2.putText(frame, "LIVE", (24, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 1, cv2.LINE_AA)
        wr.write(frame)
    wr.release()
    for c in idle_caps.values():
        c.release()
    dir_cap.release()
    nee_cap.release()

    mix = Path("/tmp/proof-mix.wav")
    subprocess.check_call(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(AUDIO / "c1.mp3"),
            "-i",
            str(AUDIO / "c2.mp3"),
            "-filter_complex",
            "[0:a]atrim=0:12,asetpts=PTS-STARTPTS[a0];"
            "[1:a]atrim=0:11,adelay=9400|9400,asetpts=PTS-STARTPTS[a1];"
            "[a0][a1]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0,loudnorm=I=-16:LRA=11:TP=-1.5[aout]",
            "-map",
            "[aout]",
            str(mix),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    mux(tmp, mix, dest, crf=17)
    tmp.unlink(missing_ok=True)
    mix.unlink(missing_ok=True)


def write_manifest(beats: list[dict]) -> None:
    talk = {p.stem: f"/avatars/talk/{p.name}" for p in sorted(TALK.glob("*.mp4"))}
    idle = {p.stem: f"/avatars/idle/{p.name}" for p in sorted(IDLE.glob("*.mp4"))}
    (AVATAR / "manifest.json").write_text(
        json.dumps({"talk": talk, "idle": idle, "beats": beats, "model": "wav2lip-onnx-256"}, indent=2)
        + "\n"
    )


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--beats", default="c1,c2", help="comma ids, or all")
    p.add_argument("--max-sec", type=float, default=0.0, help="trim each stem (0 = full)")
    p.add_argument("--idle-only", action="store_true")
    p.add_argument("--proof", action="store_true")
    p.add_argument("--proof-only", action="store_true")
    p.add_argument("--proof-out", default="")
    args = p.parse_args()

    ensure_models()
    TALK.mkdir(parents=True, exist_ok=True)
    IDLE.mkdir(parents=True, exist_ok=True)
    durs = json.loads((AUDIO / "durations.json").read_text())
    by_id = {d["id"]: d for d in durs}

    print("idle loops", flush=True)
    for s in SEATS:
        make_idle(s)
        print(" ", s, "idle", flush=True)
    if args.idle_only:
        write_manifest([])
        return

    if args.proof_only:
        out = Path(args.proof_out) if args.proof_out else AVATAR / "episode-1-talking-humans.mp4"
        composite_proof(TALK / "c1.mp4", TALK / "c2.mp4", out)
        print("wrote", out, "bytes", out.stat().st_size, flush=True)
        return

    ids = list(by_id) if args.beats == "all" else [x.strip() for x in args.beats.split(",") if x.strip()]
    max_sec = args.max_sec or None
    made = []
    for bid in ids:
        meta = by_id[bid]
        print(f"talk {bid} {meta['speaker']} {meta['durationSec']}s", flush=True)
        make_talk(bid, meta["speaker"], AUDIO / f"{bid}.mp3", max_sec=max_sec)
        made.append(meta)
    write_manifest(made)

    if args.proof:
        out = Path(args.proof_out) if args.proof_out else AVATAR / "episode-1-talking-humans.mp4"
        # Proof uses trimmed director/neelam clips if full ones are long.
        d = TALK / "c1.mp4"
        n = TALK / "c2.mp4"
        if not d.exists() or not n.exists():
            raise SystemExit("need c1 and c2 talk clips for proof")
        print("compositing proof", out, flush=True)
        composite_proof(d, n, out)
        print("wrote", out, "bytes", out.stat().st_size, flush=True)


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as err:
        print(err, file=sys.stderr)
        sys.exit(err.returncode)
