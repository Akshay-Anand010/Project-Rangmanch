"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Rundown, SpeakerId } from "@/lib/types";
import { formatClock } from "@/lib/director";

const NAMES: Record<SpeakerId, string> = {
  kavita: "कविता",
  sameer: "समीर",
  aditya: "आदित्य",
  neelam: "नीलम",
  director: "एंकर",
};

const FULL: Record<SpeakerId, string> = {
  kavita: "डॉ. कविता बनर्जी",
  sameer: "समीर खन्ना",
  aditya: "डॉ. आदित्य शर्मा",
  neelam: "नीलम वर्मा",
  director: "रंगमंच एंकर",
};

type Seat = {
  id: SpeakerId;
  x: number;
  hair: string;
  skin: string;
  cloth: string;
  chair: string;
};

const SEATS: Seat[] = [
  { id: "kavita", x: 155, hair: "#2a1510", skin: "#d4a574", cloth: "#7f1d1d", chair: "#3f1d1d" },
  { id: "sameer", x: 405, hair: "#1a1a1a", skin: "#c68642", cloth: "#1e3a5f", chair: "#152536" },
  { id: "director", x: 655, hair: "#3d2b1f", skin: "#e0b089", cloth: "#164e63", chair: "#0f2f3a" },
  { id: "aditya", x: 905, hair: "#24180f", skin: "#c68642", cloth: "#3f4a28", chair: "#2a321c" },
  { id: "neelam", x: 1155, hair: "#4a2c14", skin: "#d4a574", cloth: "#92400e", chair: "#4a2808" },
];

export function Newsroom({ rundown }: { rundown: Rundown }) {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [live, setLive] = useState<SpeakerId[]>([]);
  const [muted, setMuted] = useState(false);
  const aRef = useRef<HTMLAudioElement | null>(null);
  const bRef = useRef<HTMLAudioElement | null>(null);
  const overlapArmed = useRef(false);
  const skipReload = useRef(false);
  const idxRef = useRef(0);
  const playingRef = useRef(false);

  const beat = rundown.beats[idx];
  idxRef.current = idx;
  playingRef.current = playing;

  const starts = useMemo(() => {
    const s: number[] = [];
    let t = 0;
    for (const b of rundown.beats) {
      s.push(t);
      t += b.durationSec;
    }
    return s;
  }, [rundown.beats]);

  useEffect(() => {
    aRef.current = new Audio();
    bRef.current = new Audio();
    aRef.current.preload = "auto";
    bRef.current.preload = "auto";
    return () => {
      aRef.current?.pause();
      bRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    if (aRef.current) aRef.current.muted = muted;
    if (bRef.current) bRef.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    if (!playing) {
      aRef.current?.pause();
      bRef.current?.pause();
      return;
    }
    const current = rundown.beats[idx];
    const audio = aRef.current;
    if (!audio || !current.audioSrc) return;

    const alreadyPlaying = skipReload.current;
    skipReload.current = false;
    overlapArmed.current = false;
    if (!alreadyPlaying) {
      audio.src = current.audioSrc;
      audio.currentTime = 0;
      setLive([current.speaker]);
      void audio.play().catch(() => setPlaying(false));
    } else {
      setLive((prev) => (prev.includes(current.speaker) ? prev.filter((s) => s === current.speaker) : [current.speaker]));
    }

    const onTime = () => {
      const nxt = rundown.beats[idxRef.current + 1];
      if (!nxt?.interrupt || !nxt.overlapSec || overlapArmed.current) return;
      const remain = (audio.duration || current.durationSec) - audio.currentTime;
      if (remain <= nxt.overlapSec + 0.05) {
        overlapArmed.current = true;
        const other = bRef.current;
        if (other && nxt.audioSrc) {
          other.src = nxt.audioSrc;
          other.currentTime = 0;
          setLive([current.speaker, nxt.speaker]);
          void other.play().catch(() => undefined);
        }
      }
    };
    const onEnded = () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("ended", onEnded);
      if (!playingRef.current) return;
      const i = idxRef.current;
      if (i >= rundown.beats.length - 1) {
        setPlaying(false);
        setLive([]);
        return;
      }
      const nxt = rundown.beats[i + 1];
      if (overlapArmed.current && nxt?.interrupt) {
        aRef.current?.pause();
        const swap = aRef.current;
        aRef.current = bRef.current;
        bRef.current = swap;
        overlapArmed.current = false;
        skipReload.current = true;
        setIdx(i + 1);
        return;
      }
      setIdx(i + 1);
    };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("ended", onEnded);
    };
  }, [playing, idx, rundown.beats]);

  const t = starts[idx] ?? 0;
  const cite = beat.citations[0];

  function startShow() {
    setStarted(true);
    setPlaying(true);
  }

  return (
    <div className="relative h-full min-h-[620px] w-full overflow-hidden bg-[#07080d] text-[#f4efe6] font-devanagari select-none">
      <div className="absolute inset-0 newsroom-bg" />
      <div className="absolute left-3 top-3 z-20 flex items-center gap-2 font-sans-ui text-[11px] tracking-widest">
        <span className="bg-[#b91c1c] text-white px-2 py-0.5 rounded-sm font-bold">LIVE</span>
        <span className="opacity-80 hidden sm:inline">रंगमंच · कड़ी 01</span>
        <span className="opacity-60">{formatClock(t)} / {formatClock(rundown.durationSec)}</span>
      </div>

      <div className="absolute left-1/2 top-[4.5%] z-10 w-[min(92%,920px)] -translate-x-1/2">
        <div className="led-wall px-4 py-2 text-center">
          <div className="font-sans-ui text-[10px] tracking-[0.2em] text-[#fbbf24] uppercase">आज का सवाल</div>
          <div className="text-[clamp(0.95rem,2.2vw,1.45rem)] leading-snug font-semibold">{rundown.question}</div>
        </div>
      </div>

      <svg viewBox="0 0 1400 780" className="absolute inset-0 h-full w-full" role="img" aria-label="न्यूज़ रूम में चार काल्पनिक विशेषज्ञ एक डेस्क पर बैठे हैं">
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#141821" />
            <stop offset="1" stopColor="#0b0d12" />
          </linearGradient>
          <linearGradient id="desk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6b4a2b" />
            <stop offset="0.4" stopColor="#4a321c" />
            <stop offset="1" stopColor="#2a1b10" />
          </linearGradient>
          <radialGradient id="spot" cx="50%" cy="30%" r="50%">
            <stop offset="0" stopColor="#fde68a" stopOpacity="0.35" />
            <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1400" height="780" fill="url(#wall)" />
        <rect x="80" y="28" width="1240" height="168" rx="10" fill="#0a1220" stroke="#1e3a5f" strokeWidth="4" />
        <rect x="96" y="42" width="1208" height="140" rx="6" fill="#102033" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <circle key={i} cx={180 + i * 175} cy="22" r="7" fill="#fbbf24" opacity="0.85" />
        ))}
        <g opacity="0.45">
          <rect x="40" y="210" width="70" height="46" rx="4" fill="#1f2937" />
          <circle cx="75" cy="280" r="18" fill="#111827" />
          <rect x="1290" y="210" width="70" height="46" rx="4" fill="#1f2937" />
          <circle cx="1325" cy="280" r="18" fill="#111827" />
        </g>
        <ellipse cx="700" cy="760" rx="620" ry="40" fill="#000" opacity="0.45" />
        <path d="M40 560 C 200 500, 1200 500, 1360 560 L 1360 780 L 40 780 Z" fill="url(#desk)" />
        <path d="M80 548 C 240 498, 1160 498, 1320 548 L 1288 572 C 1140 532, 260 532, 112 572 Z" fill="#8b5a32" />
        <text x="700" y="628" textAnchor="middle" fill="#e8c38a" fontSize="22" fontFamily="ui-sans-serif, system-ui" letterSpacing="6">
          रंगमंच
        </text>
        {SEATS.map((seat) => {
          const on = live.includes(seat.id);
          return (
            <g key={seat.id} transform={`translate(${seat.x} 0)`}>
              {on && <ellipse cx="70" cy="360" rx="110" ry="160" fill="url(#spot)" />}
              <SeatedCartoon seat={seat} speaking={on} />
            </g>
          );
        })}
      </svg>

      <div className="absolute bottom-0 inset-x-0 z-30 bg-gradient-to-t from-black via-black/90 to-transparent px-4 pb-3 pt-6">
        <div className="max-w-5xl mx-auto">
          {beat.lowerThird && (
            <div className="inline-block bg-[#9c4221] text-white font-sans-ui text-[11px] px-2 py-0.5 mb-1">
              {beat.lowerThird}
            </div>
          )}
          <p className="text-[clamp(1.05rem,2.4vw,1.55rem)] leading-snug font-medium">
            {beat.caption ?? beat.text}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 font-sans-ui text-[12px] text-[#d6d3d1]">
            <span className={beat.kind === "opinion" ? "text-[#fbbf24]" : ""}>
              {FULL[beat.speaker]}
              {beat.kind === "opinion" ? " · राय" : beat.interrupt ? " · टोक" : ""}
            </span>
            {cite && <span className="opacity-80 truncate max-w-[min(100%,42rem)]">स्रोत: {cite.onScreen}</span>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {!started ? (
              <button type="button" className="px-5 py-2 rounded-md bg-[#fbbf24] text-black font-semibold" onClick={startShow}>
                चलाएँ — हिंदी में सुनो
              </button>
            ) : (
              <button
                type="button"
                className="px-5 py-2 rounded-md bg-[#fbbf24] text-black font-semibold"
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? "रोको" : "चलो"}
              </button>
            )}
            <button type="button" className="px-3 py-2 rounded-md border border-white/30" onClick={() => setMuted((m) => !m)}>
              {muted ? "आवाज़ चालू" : "मूक"}
            </button>
            <span className="self-center opacity-70">
              {NAMES[beat.speaker]} बोल रहे हैं · {idx + 1}/{rundown.beats.length}
            </span>
          </div>
        </div>
      </div>

      {!started && (
        <button
          type="button"
          onClick={startShow}
          className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/45 backdrop-blur-[1px]"
        >
          <span className="text-4xl sm:text-5xl font-semibold">चलाएँ</span>
          <span className="mt-3 max-w-md text-center text-sm sm:text-base opacity-90 px-4">
            न्यूज़ रूम। चार काल्पनिक विशेषज्ञ एक डेस्क पर। बोलचाल की हिंदी। कोई जीवित नेता नहीं।
          </span>
        </button>
      )}
    </div>
  );
}

function SeatedCartoon({ seat, speaking }: { seat: Seat; speaking: boolean }) {
  const mouth = speaking ? 11 : 3;
  const isWoman = seat.id === "kavita" || seat.id === "neelam";
  return (
    <g className={speaking ? "origin-center animate-pulse" : undefined} style={{ transformBox: "fill-box" }}>
      <rect x="28" y="390" width="84" height="130" rx="10" fill={seat.chair} />
      <ellipse cx="70" cy="500" rx="58" ry="22" fill={seat.cloth} />
      <rect x="32" y="400" width="76" height="110" rx="18" fill={seat.cloth} />
      <rect x="18" y="470" width="36" height="18" rx="8" fill={seat.skin} />
      <rect x="86" y="470" width="36" height="18" rx="8" fill={seat.skin} />
      <circle cx="70" cy="348" r="42" fill={seat.skin} />
      {isWoman ? (
        <path d="M28 348 C 28 300, 112 300, 112 348 L 108 390 Q 70 410 32 390 Z" fill={seat.hair} />
      ) : (
        <path d="M32 330 C 40 300, 100 300, 108 330 L 110 348 Q 70 338 30 348 Z" fill={seat.hair} />
      )}
      {seat.id === "aditya" && <path d="M48 368 Q 70 382 92 368 Q 70 390 48 368" fill="#3f2a1a" />}
      {seat.id === "sameer" && (
        <g stroke="#111" strokeWidth="2" fill="none">
          <circle cx="56" cy="348" r="9" />
          <circle cx="84" cy="348" r="9" />
          <path d="M65 348 H75" />
        </g>
      )}
      {seat.id === "kavita" && (
        <g stroke="#111" strokeWidth="1.6" fill="none">
          <circle cx="56" cy="348" r="8" />
          <circle cx="84" cy="348" r="8" />
          <path d="M64 348 H76" />
        </g>
      )}
      <ellipse cx="56" cy="346" rx="4" ry="5" fill="#1a1310" />
      <ellipse cx="84" cy="346" rx="4" ry="5" fill="#1a1310" />
      <ellipse cx="70" cy="372" rx="10" ry={mouth} fill="#4a1c1c" />
                  {speaking && (
        <text x="70" y="318" textAnchor="middle" fill="#fbbf24" fontSize="18">
          ●
        </text>
      )}
      <text x="70" y="548" textAnchor="middle" fill="#f4efe6" fontSize="13" fontFamily="Noto Sans Devanagari, sans-serif">
        {NAMES[seat.id]}
      </text>
    </g>
  );
}
