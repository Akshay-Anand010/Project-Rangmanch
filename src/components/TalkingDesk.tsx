"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SpeakerId } from "@/lib/types";

const NAMES: Record<SpeakerId, string> = {
  kavita: "कविता",
  sameer: "समीर",
  aditya: "आदित्य",
  neelam: "नीलम",
  director: "एंकर",
};

type Seat = {
  id: SpeakerId;
  x: number;
  look0: number;
};

const SEATS: Seat[] = [
  { id: "kavita", x: 155, look0: 12 },
  { id: "sameer", x: 405, look0: 7 },
  { id: "director", x: 655, look0: 0 },
  { id: "aditya", x: 905, look0: -7 },
  { id: "neelam", x: 1155, look0: -12 },
];

export type TalkClip = { id: SpeakerId; beatId: string; time: number };

export function TalkingDesk({
  live,
  talking,
  playing,
}: {
  live: SpeakerId[];
  talking: TalkClip[];
  playing: boolean;
}) {
  const focus = live[live.length - 1] ?? live[0] ?? "director";
  const focusX = SEATS.find((s) => s.id === focus)?.x ?? 655;
  const talkMap = useMemo(() => {
    const m: Partial<Record<SpeakerId, TalkClip>> = {};
    for (const t of talking) m[t.id] = t;
    return m;
  }, [talking]);

  return (
    <svg viewBox="0 0 1400 780" className="absolute inset-0 h-full w-full" role="img" aria-label="न्यूज़ रूम में चार काल्पनिक विशेषज्ञ एक डेस्क पर बात कर रहे हैं">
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
          <stop offset="0" stopColor="#fde68a" stopOpacity="0.38" />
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
      {SEATS.map((seat) => {
        const on = live.includes(seat.id);
        const look = seat.look0 + (focusX - seat.x) / 42;
        return (
          <g key={seat.id} transform={`translate(${seat.x} 0)`}>
            {on && <ellipse cx="70" cy="360" rx="110" ry="160" fill="url(#spot)" />}
            <SeatHuman seat={seat} speaking={on} look={look} clip={talkMap[seat.id]} playing={playing} />
          </g>
        );
      })}
      <path d="M40 560 C 200 500, 1200 500, 1360 560 L 1360 780 L 40 780 Z" fill="url(#desk)" />
      <path d="M80 548 C 240 498, 1160 498, 1320 548 L 1288 572 C 1140 532, 260 532, 112 572 Z" fill="#8b5a32" />
      {SEATS.map((seat) => (
        <text
          key={`name-${seat.id}`}
          x={seat.x + 70}
          y={590}
          textAnchor="middle"
          fill="#f4efe6"
          fontSize="16"
          fontFamily="Noto Sans Devanagari, sans-serif"
        >
          {NAMES[seat.id]}
        </text>
      ))}
      <text x="700" y="638" textAnchor="middle" fill="#e8c38a" fontSize="22" fontFamily="ui-sans-serif, system-ui" letterSpacing="6">
        रंगमंच
      </text>
    </svg>
  );
}

function SeatHuman({
  seat,
  speaking,
  look,
  clip,
  playing,
}: {
  seat: Seat;
  speaking: boolean;
  look: number;
  clip?: TalkClip;
  playing: boolean;
}) {
  const idleRef = useRef<HTMLVideoElement>(null);
  const talkRef = useRef<HTMLVideoElement>(null);
  const talkSrc = clip ? `/avatars/talk/${clip.beatId}.mp4` : undefined;
  const [talkOk, setTalkOk] = useState(true);
  const useTalk = Boolean(speaking && talkOk && talkSrc);

  useEffect(() => {
    setTalkOk(true);
  }, [talkSrc]);

  useEffect(() => {
    const idle = idleRef.current;
    if (!idle) return;
    idle.muted = true;
    idle.defaultMuted = true;
    idle.loop = true;
    idle.playsInline = true;
    if (useTalk) idle.pause();
    else void idle.play().catch(() => undefined);
  }, [useTalk]);

  useEffect(() => {
    const talk = talkRef.current;
    if (!talk) return;
    talk.muted = true;
    talk.defaultMuted = true;
    if (useTalk && playing) {
      void talk.play().catch(() => undefined);
    } else {
      talk.pause();
    }
  }, [useTalk, playing, talkSrc]);

  useEffect(() => {
    const talk = talkRef.current;
    if (!talk || !useTalk || !clip) return;
    if (Number.isFinite(talk.duration) && Math.abs(talk.currentTime - clip.time) > 0.4) {
      try {
        talk.currentTime = Math.min(clip.time, Math.max(0, talk.duration - 0.05));
      } catch {
        /* seek before metadata */
      }
    }
  }, [clip, useTalk]);

  return (
    <g>
      <foreignObject x="-28" y="148" width="196" height="420">
        <div
          className={`talk-seat ${speaking ? "talk-seat-on" : ""}`}
          style={{ transform: `rotateY(${look}deg)` }}
        >
          <video
            ref={idleRef}
            data-testid={`idle-${seat.id}`}
            src={`/avatars/idle/${seat.id}.mp4`}
            poster={`/avatars/${seat.id}.jpg`}
            muted
            loop
            playsInline
            autoPlay
            className={useTalk ? "hidden" : "opacity-100"}
          />
          <video
            ref={talkRef}
            data-testid={`talk-${seat.id}`}
            src={useTalk ? talkSrc : undefined}
            muted
            playsInline
            onError={() => setTalkOk(false)}
            className={useTalk ? "opacity-100" : "opacity-0"}
          />
        </div>
      </foreignObject>
      {speaking && (
        <text x="70" y="162" textAnchor="middle" fill="#86efac" fontSize="16">
          ●
        </text>
      )}
    </g>
  );
}
